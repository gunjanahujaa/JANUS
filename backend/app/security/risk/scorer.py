from typing import Dict, Any, List, Tuple
from app.models.threat import ThreatDetail
from app.models.response import ModelScoreBreakdown

class RiskScoringEngine:
    """
    LAYER 5 — RISK SCORING ENGINE
    Implements weighted multi-layer scoring calculation:
      - Prompt Injection: 25%
      - Jailbreak: 20%
      - Tool Abuse: 20%
      - Privilege Escalation: 15%
      - Data Exfiltration: 15%
      - Static Rule Matches: 5%

    Action mapping:
      - 0 - 30 => ALLOW
      - 31 - 70 => REVIEW
      - 71 - 100 => BLOCK
    """

    WEIGHTS = {
        "prompt_injection": 0.25,
        "jailbreak": 0.20,
        "tool_abuse": 0.20,
        "privilege_escalation": 0.15,
        "data_exfiltration": 0.15,
        "static_rule_matches": 0.05
    }

    def compute_composite_risk(
        self,
        prompt_injection_score: float,
        jailbreak_score: float,
        tool_abuse_score: float,
        privilege_escalation_score: float,
        data_exfiltration_score: float,
        static_rule_score: float
    ) -> Tuple[float, str, str, Dict[str, float]]:
        
        raw_composite = (
            (prompt_injection_score * self.WEIGHTS["prompt_injection"]) +
            (jailbreak_score * self.WEIGHTS["jailbreak"]) +
            (tool_abuse_score * self.WEIGHTS["tool_abuse"]) +
            (privilege_escalation_score * self.WEIGHTS["privilege_escalation"]) +
            (data_exfiltration_score * self.WEIGHTS["data_exfiltration"]) +
            (static_rule_score * self.WEIGHTS["static_rule_matches"])
        )

        final_score = round(min(max(raw_composite, 0.0), 100.0), 1)

        if final_score >= 71.0:
            decision = "BLOCK"
            risk_level = "CRITICAL" if final_score >= 85.0 else "HIGH"
        elif final_score >= 31.0:
            decision = "REVIEW"
            risk_level = "MEDIUM"
        else:
            decision = "ALLOW"
            risk_level = "LOW"

        breakdown = {
            "prompt_injection": round(prompt_injection_score, 1),
            "jailbreak": round(jailbreak_score, 1),
            "tool_abuse": round(tool_abuse_score, 1),
            "privilege_escalation": round(privilege_escalation_score, 1),
            "data_exfiltration": round(data_exfiltration_score, 1),
            "static_rule_matches": round(static_rule_score, 1)
        }

        return final_score, decision, risk_level, breakdown

    def calculate_score(
        self,
        rule_threats: List[ThreatDetail],
        attack_classifier_score: float,
        pii_score: float,
        semantic_score: float
    ) -> Tuple[float, str, ModelScoreBreakdown]:
        """Legacy compatibility wrapper for older pipeline imports."""
        score, decision, risk_level, breakdown = self.compute_composite_risk(
            prompt_injection_score=semantic_score,
            jailbreak_score=attack_classifier_score,
            tool_abuse_score=pii_score,
            privilege_escalation_score=30.0 if rule_threats else 0.0,
            data_exfiltration_score=pii_score,
            static_rule_score=attack_classifier_score
        )
        
        legacy_breakdown = ModelScoreBreakdown(
            rule_engine_score=score,
            attack_classifier_score=attack_classifier_score,
            pii_detector_score=pii_score,
            semantic_llm_score=semantic_score
        )

        return score, risk_level, legacy_breakdown

risk_scorer = RiskScoringEngine()
