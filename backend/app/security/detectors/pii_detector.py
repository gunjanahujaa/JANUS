from typing import Dict, Any, List
from app.security.rules.sensitive_data import analyze_sensitive_data
from app.models.threat import ThreatDetail

class PIIDetector:
    """Model 3: Sensitive Data / PII / NLP Detector."""
    
    def analyze(self, prompt: str) -> Dict[str, Any]:
        threats, sanitized_prompt, found_entities = analyze_sensitive_data(prompt)
        
        # Calculate PII score based on highest severity entity found
        score = 0.0
        if threats:
            severities = [t.severity for t in threats]
            if "CRITICAL" in severities:
                score = 90.0
            elif "HIGH" in severities:
                score = 70.0
            elif "MEDIUM" in severities:
                score = 45.0
            else:
                score = 20.0
                
        return {
            "score": score,
            "threats": threats,
            "sanitized_prompt": sanitized_prompt,
            "entities": found_entities
        }

pii_detector = PIIDetector()
