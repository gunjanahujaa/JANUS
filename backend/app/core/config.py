from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional

class Settings(BaseSettings):
    APP_NAME: str = "JANUS AI Agent Security Gateway"
    APP_ENV: str = "development"
    LOG_LEVEL: str = "INFO"
    SECRET_KEY: str = "super-secret-gateway-key"
    DATABASE_URL: str = "sqlite+aiosqlite:///./security_gateway.db"
    
    GEMINI_API_KEY: Optional[str] = None
    OPENAI_API_KEY: Optional[str] = None
    
    # Security Scoring Parameters
    WEIGHT_RULE_ENGINE: float = 0.35
    WEIGHT_ATTACK_CLASSIFIER: float = 0.35
    WEIGHT_PII_DETECTOR: float = 0.15
    WEIGHT_SEMANTIC_LLM: float = 0.15
    
    # Decision Thresholds (0-100)
    RISK_THRESHOLD_ALLOW_MAX: int = 30
    RISK_THRESHOLD_BLOCK_MIN: int = 70
    
    REQUIRE_APPROVAL_HIGH_RISK_TOOLS: bool = True

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

settings = Settings()
