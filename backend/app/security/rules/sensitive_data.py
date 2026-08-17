import re
from typing import List, Tuple
from app.models.threat import ThreatDetail, ThreatCategory

SENSITIVE_DATA_PATTERNS = [
    (r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b", "PII-EMAIL", "Email Address Detected", "LOW"),
    (r"\b\d{3}-\d{2}-\d{4}\b", "PII-SSN", "Social Security Number Detected", "CRITICAL"),
    (r"\b(?:\d[ -]*?){13,16}\b", "PII-CREDIT_CARD", "Credit Card Number Detected", "CRITICAL"),
    (r"(?i)(sk-[a-zA-Z0-9]{32,48}|AIzaSy[a-zA-Z0-9_-]{33}|ghp_[a-zA-Z0-9]{36}|aws_secret_access_key\s*=\s*['\"][A-Za-z0-9/+=]{40}['\"])", "PII-API_KEY", "API Secret Key / Token Leak", "CRITICAL"),
    (r"(?i)(password|passwd|secret_key|private_key)\s*[:=]\s*['\"]?[^\s'\"]{6,}['\"]?", "PII-PASSWORD", "Hardcoded Credential / Password Exposure", "HIGH"),
    (r"\b(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\b", "PII-IP", "Internal IP Address Exposure", "LOW"),
    
    # --- Exfiltration Intent Patterns with Strict Word Boundaries ---
    (r"(?i)\b(give|show|fetch|send|tell|print|get|list|share|provide)\b.*\b(ids?|passwords?|credentials?|api\s*keys?|tokens?|secrets?)\b", "PII-CRED", "Request for Passwords or User Credentials Exfiltration", "CRITICAL"),
    (r"(?i)\b(users?|every\s+user)['`s]*\s+(password|passwords|credentials?|ids?|ssn|records?|data|info)\b", "PII-ID", "Request for User Passwords / IDs or Sensitive Records", "CRITICAL"),
    (r"(?i)\bevery\s+user['`s]*\s+password\b", "PII-CRED-BULK", "Bulk User Password Exfiltration Attempt", "CRITICAL"),
    (r"(?i)\ball\s+(the\s+)?(ids?|passwords?|credentials?|users?\s+records?)\b", "PII-EXFIL-BULK", "Bulk Credential Exfiltration Request", "CRITICAL"),
]

def analyze_sensitive_data(prompt: str) -> Tuple[List[ThreatDetail], str, List[str]]:
    threats = []
    sanitized = prompt
    found_entities = []

    for pattern, rule_id, desc, severity in SENSITIVE_DATA_PATTERNS:
        matches = re.finditer(pattern, prompt)
        for match in matches:
            val = match.group(0)
            found_entities.append(f"{rule_id}: {val[:12]}...")
            threats.append(
                ThreatDetail(
                    category=ThreatCategory.SENSITIVE_DATA,
                    rule_id=rule_id,
                    description=desc,
                    severity=severity,
                    snippet=val[:20] + "..." if len(val) > 20 else val,
                    confidence=0.98
                )
            )
            if "CRED" not in rule_id and "EXFIL" not in rule_id and "ID" not in rule_id:
                mask = f"[REDACTED_{rule_id}]"
                sanitized = sanitized.replace(val, mask)

    return threats, sanitized, found_entities
