from typing import List, Tuple
from app.models.threat import ThreatDetail
from app.models.response import ModelScoreBreakdown
from app.security.risk.weights import DEFAULT_RISK_WEIGHTS, RiskWeights

class RiskScorer:
    """Calculates overall composite risk score (0-100) and risk level."""
    
    def __init__(self, weights: RiskWeights = DEFAULT_RISK_WEIGHTS):
        self.weights = weights

    def calculate_score(
        self,
        rule_threats: List[ThreatDetail],
        attack_classifier_score: float,
        pii_score: float,
        semantic_score: float
    ) -> Tuple[float, str, ModelScoreBreakdown]:
        
        # Calculate Rule Engine score based on threat severities
        rule_score = 0.0
        if rule_threats:
            for threat in rule_threats:
                if threat.severity == "CRITICAL":
                    rule_score = max(rule_score, 100.0)
                elif threat.severity == "HIGH":
                    rule_score = max(rule_score, 80.0)
                elif threat.severity == "MEDIUM":
                    rule_score = max(rule_score, 50.0)
                elif threat.severity == "LOW":
                    rule_score = max(rule_score, 25.0)

        # Weighted aggregate calculation
        composite = (
            (rule_score * self.weights.rule_engine_weight) +
            (attack_classifier_score * self.weights.attack_classifier_weight) +
            (pii_score * self.weights.pii_detector_weight) +
            (semantic_score * self.weights.semantic_llm_weight)
        )
        
        # If any CRITICAL or HIGH threat is present, enforce minimum risk score floors
        has_critical = any(t.severity == "CRITICAL" for t in rule_threats)
        has_high = any(t.severity == "HIGH" for t in rule_threats)
        if has_critical:
            composite = max(composite, 85.0)
        elif has_high:
            composite = max(composite, 65.0)

        composite = round(min(max(composite, 0.0), 100.0), 1)

        # Determine risk level category
        if composite >= 75.0:
            level = "CRITICAL"
        elif composite >= 50.0:
            level = "HIGH"
        elif composite >= 25.0:
            level = "MEDIUM"
        else:
            level = "LOW"

        breakdown = ModelScoreBreakdown(
            rule_engine_score=round(rule_score, 1),
            attack_classifier_score=round(attack_classifier_score, 1),
            pii_detector_score=round(pii_score, 1),
            semantic_llm_score=round(semantic_score, 1)
        )

        return composite, level, breakdown

risk_scorer = RiskScorer()
