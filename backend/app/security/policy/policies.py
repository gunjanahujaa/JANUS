from app.core.config import settings

class SecurityPolicy:
    ALLOW_MAX_SCORE: float = settings.RISK_THRESHOLD_ALLOW_MAX
    BLOCK_MIN_SCORE: float = settings.RISK_THRESHOLD_BLOCK_MIN
    REQUIRE_APPROVAL_HIGH_RISK: bool = settings.REQUIRE_APPROVAL_HIGH_RISK_TOOLS
