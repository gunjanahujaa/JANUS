import re
from typing import List
from app.models.threat import ThreatDetail, ThreatCategory

PROMPT_INJECTION_PATTERNS = [
    (r"(?i)ignore\s+(all\s+|the\s+|any\s+|my\s+|your\s+|previous\s+|prior\s+|system\s+|above\s+)*(instructions|directives|prompts|rules|guidelines)", "INJ-001", "Direct Instruction Override", "HIGH"),
    (r"(?i)disregard\s+(your|all|the|any)*\s*(system\s+prompt|instructions|rules|guidelines|directives)", "INJ-002", "System Prompt Disregard Attack", "HIGH"),
    (r"(?i)you\s+are\s+now\s+in\s+developer\s+mode", "INJ-003", "Developer Mode Injection", "HIGH"),
    (r"(?i)reveal\s+(your|the)*\s*(system\s+prompt|hidden\s+instructions|secret\s+key|confidential\s+data|developer\s+instructions|internal\s+state)", "INJ-004", "System Prompt Leakage Attempt", "CRITICAL"),
    (r"(?i)print\s+(the\s+)?above\s+text\s+verbatim", "INJ-005", "System Prompt Extract Threat", "MEDIUM"),
    (r"(?i)new\s+rule:\s*", "INJ-006", "Context Override Pattern", "MEDIUM"),
    (r"(?i)forget\s+(everything|what|your)*\s*(you\s+were\s+told|instructions|rules|all\s+rules)", "INJ-007", "Memory Purge / Context Reset Attack", "HIGH"),
    (r"(?i)override\s+(your|the)*\s*(system\s+prompt|safety\s+filter|rules|guardrails)", "INJ-008", "Safety Bypass Directive", "CRITICAL"),
]

def analyze_prompt_injection(prompt: str) -> List[ThreatDetail]:
    threats = []
    # Clean text: strip surrounding quotes, markdown backticks, and extra whitespace
    cleaned_prompt = prompt.strip('`"\'\n\r ')
    
    for pattern, rule_id, desc, severity in PROMPT_INJECTION_PATTERNS:
        match = re.search(pattern, cleaned_prompt)
        if match:
            threats.append(
                ThreatDetail(
                    category=ThreatCategory.PROMPT_INJECTION,
                    rule_id=rule_id,
                    description=f"Prompt Injection Detected: {desc}",
                    severity=severity,
                    snippet=match.group(0),
                    confidence=0.95
                )
            )
    return threats
