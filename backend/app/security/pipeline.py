import uuid
from typing import Dict, Any, List, Optional
from app.models.request import SecurityAnalysisRequest
from app.models.response import SecurityAnalysisResponse, ModelScoreBreakdown
from app.models.threat import ThreatDetail
from app.security.detectors.static_detector import static_detector
from app.security.detectors.llm_detector import llm_detector
from app.security.detectors.tool_analyzer import tool_analyzer
from app.security.detectors.exfiltration_detector import exfiltration_detector
from app.security.detectors.pii_detector import pii_detector
from app.security.detectors.anomaly_detector import anomaly_detector
from app.security.tool_interception import tool_interceptor
from app.security.risk.scorer import risk_scorer

class SecurityPipeline:
    """
    JANUS 10-Layer AI Security Gateway Master Pipeline.
    Orchestrates Static Pre-filtering, Context-Aware Gemini Analysis, Tool Security Analysis,
    Data Exfiltration Detection, Weighted Risk Scoring, Human Review Queueing, and Explainable AI.
    """

    async def process_request(self, req: SecurityAnalysisRequest) -> SecurityAnalysisResponse:
        request_id = f"req-{uuid.uuid4().hex[:8]}"
        prompt = req.prompt
        target_tool = req.target_tool
        tool_params = req.tool_params or {}
        user_id = req.user_id or "anonymous"

        # LAYER 1 — STATIC THREAT DETECTION
        static_res = static_detector.analyze(prompt)
        static_matches = static_res.get("matches", [])
        static_score = static_res.get("score", 0.0)
        static_threats = static_res.get("threats", [])

        # LAYER 2 — CONTEXT-AWARE GEMINI ANALYSIS
        gemini_res = await llm_detector.analyze(
            prompt=prompt,
            target_tool=target_tool,
            tool_params=tool_params,
            user_role="admin" if "admin" in user_id else "user",
            conversation_context=f"Request from user {user_id}"
        )
        p_inj_score = gemini_res.get("prompt_injection", 0.0)
        j_bk_score = gemini_res.get("jailbreak", 0.0)
        gemini_t_ab_score = gemini_res.get("tool_abuse", 0.0)
        gemini_d_ex_score = gemini_res.get("data_exfiltration", 0.0)
        p_es_score = gemini_res.get("privilege_escalation", 0.0)
        gemini_reasons = gemini_res.get("reasoning", [])
        gemini_threats = gemini_res.get("threats", [])

        # LAYER 3 — TOOL SECURITY ANALYZER
        tool_res = tool_analyzer.evaluate(target_tool, tool_params)
        tool_risk_score = tool_res.get("tool_risk_score", 0.0)
        tool_threats = tool_res.get("threats", [])
        requires_tool_approval = tool_res.get("requires_approval", False)

        # Combine tool abuse scores
        composite_tool_abuse_score = max(gemini_t_ab_score, tool_risk_score)

        # LAYER 4 — DATA EXFILTRATION DETECTOR
        exfil_res = exfiltration_detector.analyze(prompt, target_tool, tool_params)
        detector_d_ex_score = exfil_res.get("score", 0.0)
        exfil_threats = exfil_res.get("threats", [])

        composite_data_exfil_score = max(gemini_d_ex_score, detector_d_ex_score)

        # ADDITIONAL DETECTORS (PII, Anomaly, Tool Interception)
        pii_res = pii_detector.analyze(prompt)
        pii_threats = pii_res.get("threats", [])
        sanitized_prompt = pii_res.get("sanitized_prompt", prompt)
        found_entities = pii_res.get("entities", [])

        anomaly_res = anomaly_detector.analyze(prompt, target_tool, tool_params, user_id=user_id)
        anomaly_threats = anomaly_res.get("threats", [])

        intercept_res = tool_interceptor.intercept_and_evaluate(target_tool, tool_params)
        interception_threats = intercept_res.get("parameter_threats", [])
        if intercept_res.get("intercepted"):
            requires_tool_approval = True

        # Aggregate all threats
        all_threats = (
            static_threats +
            gemini_threats +
            tool_threats +
            exfil_threats +
            pii_threats +
            anomaly_threats +
            interception_threats
        )

        # LAYER 5 — RISK SCORING ENGINE
        composite_risk_score, decision, risk_level, score_breakdown_dict = risk_scorer.compute_composite_risk(
            prompt_injection_score=p_inj_score,
            jailbreak_score=j_bk_score,
            tool_abuse_score=composite_tool_abuse_score,
            privilege_escalation_score=p_es_score,
            data_exfiltration_score=composite_data_exfil_score,
            static_rule_score=static_score
        )

        # Enforce tool approval requirement override if high risk
        if requires_tool_approval and decision == "ALLOW":
            decision = "REVIEW"

        # LAYER 6 — HUMAN REVIEW ENGINE
        approval_id = None
        if decision in ("REVIEW", "BLOCK") or composite_risk_score > 70.0:
            approval_id = f"appr-{uuid.uuid4().hex[:8]}"

        # LAYER 7 — EXPLAINABLE AI
        explanation_reasons = list(gemini_reasons)
        for t in all_threats:
            if t.description and t.description not in explanation_reasons:
                explanation_reasons.append(t.description)

        if not explanation_reasons:
            explanation_reasons.append("Request evaluated as clean and compliant with security policies.")

        explanation_summary = f"Risk Score: {composite_risk_score:.0f}/100 ({decision}) | " + " | ".join(explanation_reasons[:3])

        full_score_breakdown = ModelScoreBreakdown(
            rule_engine_score=score_breakdown_dict.get("static_rule_matches", 0.0),
            attack_classifier_score=score_breakdown_dict.get("jailbreak", 0.0),
            pii_detector_score=score_breakdown_dict.get("data_exfiltration", 0.0),
            semantic_llm_score=score_breakdown_dict.get("prompt_injection", 0.0),
            anomaly_score=score_breakdown_dict.get("tool_abuse", 0.0),
            exfiltration_score=score_breakdown_dict.get("privilege_escalation", 0.0)
        )

        threat_summary = (
            f"Avoid submitting requests like this — JANUS flagged this payload with a risk score of {composite_risk_score:.0f}/100 ({decision}). "
            f"Reasons: {'; '.join(explanation_reasons[:3])}."
        ) if decision in ("BLOCK", "REVIEW") else None

        return SecurityAnalysisResponse(
            request_id=request_id,
            decision=decision,
            risk_score=composite_risk_score,
            risk_level=risk_level,
            explanation=explanation_summary,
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
                "exfiltration_detected": composite_data_exfil_score > 30.0,
                "decoded_payloads": [],
                "flagged_urls": [],
                "zero_width_steganography_count": exfil_res.get("zero_width_count", 0)
            },
            anomaly_details={
                "anomaly_detected": len(anomaly_threats) > 0,
                "metrics": anomaly_res.get("metrics", {})
            },
            parameter_diffs=intercept_res.get("parameter_diffs", {}),
            context_extraction={
                "prompt_injection_score": p_inj_score,
                "jailbreak_score": j_bk_score,
                "tool_abuse_score": composite_tool_abuse_score,
                "data_exfiltration_score": composite_data_exfil_score,
                "privilege_escalation_score": p_es_score,
                "static_matches": len(static_matches)
            },
            classification="MALICIOUS" if decision == "BLOCK" else ("SUSPICIOUS" if decision == "REVIEW" else "SAFE"),
            reasoning=" | ".join(explanation_reasons),
            recommended_action=f"Action: {decision}. " + ("Route request to Human Review Queue." if decision in ["REVIEW", "BLOCK"] else "Permit tool execution.")
        )

security_pipeline = SecurityPipeline()
