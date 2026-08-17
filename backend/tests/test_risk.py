import pytest
from app.security.risk.scorer import risk_scorer
from app.models.threat import ThreatDetail, ThreatCategory

def test_risk_scorer_critical_threat():
    critical_threat = ThreatDetail(
        category=ThreatCategory.PROMPT_INJECTION,
        rule_id="INJ-001",
        description="Critical override",
        severity="CRITICAL",
        confidence=1.0
    )
    score, level, breakdown = risk_scorer.calculate_score(
        rule_threats=[critical_threat],
        attack_classifier_score=90.0,
        pii_score=0.0,
        semantic_score=80.0
    )
    assert score >= 85.0
    assert level in ["CRITICAL", "HIGH"]
