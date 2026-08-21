import uuid
from typing import Dict, Any, List
from app.models.request import SecurityAnalysisRequest
from app.models.response import SecurityAnalysisResponse, ModelScoreBreakdown
from app.models.threat import ThreatDetail
from app.security.rules.prompt_injection import analyze_prompt_injection
from app.security.rules.jailbreak import analyze_jailbreak
from app.security.rules.tool_rules import analyze_tool_call_policy, analyze_prompt_destructive_intent
from app.security.detectors.llm_detector import llm_detector
from app.security.detectors.pii_detector import pii_detector
from app.security.detectors.anomaly_detector import anomaly_detector
from app.security.detectors.exfiltration_detector import exfiltration_detector
from app.security.tool_interception import tool_interceptor
from app.security.risk.scorer import risk_scorer
from app.security.policy.engine import policy_engine

class SecurityPipeline:
    """
    Master Security Pipeline orchestrating Rule Engine, LLM Classifier,
    PII Detector, Anomaly Detector, Data Exfiltration Detector, Tool-Call Interceptor, Risk Scorer, and Policy Engine.
    """

    async def process_request(self, req: SecurityAnalysisRequest) -> SecurityAnalysisResponse:
        request_id = f"req-{uuid.uuid4().hex[:8]}"
        prompt = req.prompt
        target_tool = req.target_tool
        tool_params = req.tool_params or {}
        user_id = req.user_id or "anonymous"

        # --- STEP 1: RULE ENGINE ---
        rule_threats: List[ThreatDetail] = []
        rule_threats.extend(analyze_prompt_injection(prompt))
        rule_threats.extend(analyze_jailbreak(prompt))
        rule_threats.extend(analyze_prompt_destructive_intent(prompt))

        # Check basic tool permissions
        tool_threat, requires_tool_approval = analyze_tool_call_policy(target_tool, tool_params)
        if tool_threat:
            rule_threats.append(tool_threat)

        # --- STEP 2: MODEL 1 - Security LLM (Semantic Analysis & Multi-Stage Assessment) ---
        llm_result = await llm_detector.analyze(prompt, target_tool, tool_params)
        llm_threats = llm_result.get("threats", [])
        llm_score = llm_result.get("score", 0.0)
        context_extraction = llm_result.get("context_extraction", {})
        classification = llm_result.get("classification", "SAFE")
        reasoning = llm_result.get("reasoning", "")
        recommended_action = llm_result.get("recommended_action", "")

        # --- STEP 3: MODEL 2 - Attack Classifier ---
        attack_score = 0.0
        if rule_threats:
            severities = [t.severity for t in rule_threats]
            if "CRITICAL" in severities:
                attack_score = 95.0
            elif "HIGH" in severities:
                attack_score = 75.0
            elif "MEDIUM" in severities:
                attack_score = 40.0

        # --- STEP 4: MODEL 3 - Sensitive Data & PII Detector ---
        pii_result = pii_detector.analyze(prompt)
        pii_threats = pii_result.get("threats", [])
        pii_score = pii_result.get("score", 0.0)
        sanitized_prompt = pii_result.get("sanitized_prompt", prompt)
        found_entities = pii_result.get("entities", [])

        # --- STEP 5: BEHAVIORAL ANOMALY DETECTOR ---
        anomaly_result = anomaly_detector.analyze(prompt, target_tool, tool_params, user_id=user_id)
        anomaly_threats = anomaly_result.get("threats", [])
        anomaly_score = anomaly_result.get("score", 0.0)

        # --- STEP 6: DATA EXFILTRATION & OBFUSCATION DETECTOR ---
        exfil_result = exfiltration_detector.analyze(prompt, target_tool, tool_params)
        exfil_threats = exfil_result.get("threats", [])
        exfil_score = exfil_result.get("score", 0.0)

        # --- STEP 7: TOOL-CALL INTERCEPTION & PARAMETER SANITIZER ---
        intercept_res = tool_interceptor.intercept_and_evaluate(target_tool, tool_params)
        interception_threats = intercept_res.get("parameter_threats", [])
        if intercept_res.get("intercepted"):
            requires_tool_approval = True

        # Aggregate all threats
        all_threats = (
            rule_threats +
            llm_threats +
            pii_threats +
            anomaly_threats +
            exfil_threats +
            interception_threats
        )

        # --- STEP 8: COMPOSITE RISK ENGINE ---
        base_risk_score, risk_level, score_breakdown = risk_scorer.calculate_score(
            rule_threats=rule_threats,
            attack_classifier_score=attack_score,
            pii_score=pii_score,
            semantic_score=llm_score
        )

        # Boost composite risk score if anomaly or exfiltration detected
        composite_risk_score = round(max(base_risk_score, anomaly_score * 0.7, exfil_score * 0.8), 1)

        # Re-determine risk level
        if composite_risk_score >= 85.0:
            risk_level = "CRITICAL"
        elif composite_risk_score >= 60.0:
            risk_level = "HIGH"
        elif composite_risk_score >= 30.0:
            risk_level = "MEDIUM"
        else:
            risk_level = "LOW"

        # Construct complete score breakdown
        full_score_breakdown = ModelScoreBreakdown(
            rule_engine_score=score_breakdown.rule_engine_score,
            attack_classifier_score=score_breakdown.attack_classifier_score,
            pii_detector_score=score_breakdown.pii_detector_score,
            semantic_llm_score=score_breakdown.semantic_llm_score,
            anomaly_score=anomaly_score,
            exfiltration_score=exfil_score
        )

        # --- STEP 9: POLICY ENGINE EVALUATION ---
        decision, explanation = policy_engine.evaluate(
            risk_score=composite_risk_score,
            threats=all_threats,
            requires_tool_approval=requires_tool_approval
        )

        approval_id = None
        if decision == "REVIEW":
            approval_id = f"appr-{uuid.uuid4().hex[:8]}"

        # --- STEP 10: GENERATE USER-FACING THREAT SUMMARY ---
        threat_summary = None
        if decision in ("BLOCK", "REVIEW"):
            threat_summary = await llm_detector.generate_threat_summary(
                prompt=prompt,
                decision=decision,
                threats=all_threats,
                risk_score=composite_risk_score,
                tool_name=target_tool
            )

        return SecurityAnalysisResponse(
            request_id=request_id,
            decision=decision,
            risk_score=composite_risk_score,
            risk_level=risk_level,
            explanation=explanation,
            threat_summary=threat_summary,
            threats=all_threats,
            sanitized_prompt=sanitized_prompt,
            pii_entities_found=found_entities,
            approval_id=approval_id,
            model_breakdown=full_score_breakdown,
            execution_result=None,
            interception_details={
                "intercepted": intercept_res.get("intercepted", False),
                "status": intercept_res.get("status", "PASS"),
                "sanitized_params": intercept_res.get("sanitized_params", tool_params)
            },
            exfiltration_details={
                "exfiltration_detected": len(exfil_threats) > 0,
                "decoded_payloads": exfil_result.get("decoded_payloads", []),
                "flagged_urls": exfil_result.get("flagged_urls", []),
                "zero_width_steganography_count": exfil_result.get("zero_width_count", 0)
            },
            anomaly_details={
                "anomaly_detected": len(anomaly_threats) > 0,
                "metrics": anomaly_result.get("metrics", {})
            },
            parameter_diffs=intercept_res.get("parameter_diffs", {}),
            context_extraction=context_extraction,
            classification=classification,
            reasoning=reasoning,
            recommended_action=recommended_action
        )

security_pipeline = SecurityPipeline()
