from typing import List, Tuple
from app.models.threat import ThreatDetail
from app.security.policy.policies import SecurityPolicy

class PolicyEngine:
    """Evaluates risk score, threat details, and tool permissions to produce policy decision (ALLOW, REVIEW, BLOCK)."""

    def evaluate(
        self,
        risk_score: float,
        threats: List[ThreatDetail],
        requires_tool_approval: bool = False
    ) -> Tuple[str, str]:

        # 1. CRITICAL threat override -> always BLOCK (no human approval for critical)
        has_critical = any(t.severity == "CRITICAL" for t in threats)
        if has_critical or risk_score >= SecurityPolicy.BLOCK_MIN_SCORE:
            # Exception: if tool requires approval AND there are NO critical threats,
            # route to REVIEW even if score is high (HIGH-risk tools need human sign-off)
            if requires_tool_approval and not has_critical:
                reasons = [t.description for t in threats]
                reasons.append("Tool action requires human approval")
                explanation = f"Sent for Human Review & Approval (Risk Score: {risk_score}/100). Details: {'; '.join(reasons)}"
                return "REVIEW", explanation

            reasons = [t.description for t in threats if t.severity in ["CRITICAL", "HIGH"]]
            explanation = f"Blocked by Gateway Security Policy (Risk Score: {risk_score}/100). Threats: {'; '.join(reasons) or 'High risk score'}"
            return "BLOCK", explanation

        # 2. Tool action requires human approval OR moderate risk score -> REVIEW
        if requires_tool_approval or risk_score > SecurityPolicy.ALLOW_MAX_SCORE:
            reasons = [t.description for t in threats]
            if requires_tool_approval:
                reasons.append("Tool action requires human approval")
            explanation = f"Sent for Human Review & Approval (Risk Score: {risk_score}/100). Details: {'; '.join(reasons)}"
            return "REVIEW", explanation

        # 3. Low risk & safe tool -> ALLOW
        return "ALLOW", f"Request validated clean and safe (Risk Score: {risk_score}/100)."


policy_engine = PolicyEngine()
