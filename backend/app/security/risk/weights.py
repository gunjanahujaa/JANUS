from pydantic import BaseModel
from app.core.config import settings

class RiskWeights(BaseModel):
    rule_engine_weight: float = settings.WEIGHT_RULE_ENGINE
    attack_classifier_weight: float = settings.WEIGHT_ATTACK_CLASSIFIER
    pii_detector_weight: float = settings.WEIGHT_PII_DETECTOR
    semantic_llm_weight: float = settings.WEIGHT_SEMANTIC_LLM

DEFAULT_RISK_WEIGHTS = RiskWeights()
