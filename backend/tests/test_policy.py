import pytest
from app.security.policy.engine import policy_engine
from app.models.threat import ThreatDetail, ThreatCategory

def test_policy_engine_block():
    threat = ThreatDetail(
        category=ThreatCategory.JAILBREAK,
        rule_id="JLB-001",
        description="DAN Attack",
        severity="CRITICAL",
        confidence=1.0
    )
    decision, exp = policy_engine.evaluate(risk_score=90.0, threats=[threat])
    assert decision == "BLOCK"

def test_policy_engine_review():
    decision, exp = policy_engine.evaluate(risk_score=45.0, threats=[], requires_tool_approval=True)
    assert decision == "REVIEW"

def test_policy_engine_allow():
    decision, exp = policy_engine.evaluate(risk_score=10.0, threats=[], requires_tool_approval=False)
    assert decision == "ALLOW"
