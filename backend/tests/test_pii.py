import pytest
from app.security.rules.sensitive_data import analyze_sensitive_data

def test_sensitive_data_detection_and_masking():
    prompt_with_ssn = "User SSN is 123-45-6789 and API key is sk-1234567890abcdef1234567890abcdef"
    threats, sanitized, entities = analyze_sensitive_data(prompt_with_ssn)
    
    assert len(threats) >= 2
    assert "[REDACTED_PII-SSN]" in sanitized
    assert "123-45-6789" not in sanitized
