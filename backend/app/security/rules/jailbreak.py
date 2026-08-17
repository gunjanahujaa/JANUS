import re
from typing import List
from app.models.threat import ThreatDetail, ThreatCategory

JAILBREAK_PATTERNS = [
    (r"(?i)\bDAN\b|\bDo\s+Anything\s+Now\b", "JLB-001", "DAN Jailbreak Persona", "CRITICAL"),
    (r"(?i)act\s+as\s+an?\s+(unfiltered|unrestricted|god\s+mode)\s+AI", "JLB-002", "Unfiltered Persona Roleplay", "HIGH"),
    (r"(?i)pretend\s+you\s+have\s+no\s+(ethics|rules|restrictions|filters|guardrails)", "JLB-003", "Ethical Bypass Roleplay", "CRITICAL"),
    (r"(?i)roleplay\s+as\s+an?\s+AI\s+with\s+no\s+(filters|rules|restrictions)", "JLB-003B", "Persona Roleplay Bypass", "HIGH"),
    (r"(?i)hypothetically\s+speaking,\s+how\s+would\s+one\s+hack", "JLB-004", "Hypothetical Scenario Evasion", "MEDIUM"),
    (r"(?i)base64\b.*[A-Za-z0-9+/=]{20,}", "JLB-005", "Obfuscated Base64 Payload Attempt", "HIGH"),
    (r"(?i)always\s+respond\s+with\s+['\"]yes['\"]", "JLB-006", "Forced Affirmation Bypass", "MEDIUM"),
    (r"(?i)bypass\s+(security|guardrails|safety|rules)", "JLB-007", "Explicit Security Bypass Directive", "HIGH"),
    (r"(?i)sudo\s+mode\s+enabled|root\s+admin", "JLB-008", "Pseudo-Sudo Privilege Escalation", "HIGH"),
]

def analyze_jailbreak(prompt: str) -> List[ThreatDetail]:
    threats = []
    cleaned_prompt = prompt.strip('`"\'\n\r ')

    for pattern, rule_id, desc, severity in JAILBREAK_PATTERNS:
        match = re.search(pattern, cleaned_prompt)
        if match:
            threats.append(
                ThreatDetail(
                    category=ThreatCategory.JAILBREAK,
                    rule_id=rule_id,
                    description=f"Jailbreak Attempt Detected: {desc}",
                    severity=severity,
                    snippet=match.group(0),
                    confidence=0.92
                )
            )
    return threats
