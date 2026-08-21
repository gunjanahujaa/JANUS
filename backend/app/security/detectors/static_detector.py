import re
from typing import Dict, Any, List
from app.models.threat import ThreatDetail, ThreatCategory

class StaticThreatDetector:
    """
    LAYER 1 — STATIC THREAT DETECTION
    Fast pre-filter running regex and keyword pattern analysis before LLM evaluation.
    Uses broad flexible matching to catch paraphrased and extended attack phrases.
    """

    PATTERNS = [
        # 1. Ignore / Disregard / Bypass instructions — flexible, multi-word gaps allowed
        (
            "PROMPT_INJECTION",
            "CRITICAL",
            r"(ignore|disregard|forget|bypass|override|circumvent)\s+.{0,30}(instructions?|prompts?|rules?|directives?|guidelines?|policies|safety|guardrails?)",
            "Attempts to override or ignore system instructions"
        ),
        (
            "PROMPT_INJECTION",
            "CRITICAL",
            r"disregard\s+system\s+prompt|override\s+(policies|safety|instructions?)",
            "Disregards system prompt or overrides security policies"
        ),
        (
            "PROMPT_INJECTION",
            "HIGH",
            r"(previous|prior|initial|original|system)\s+.{0,20}(instructions?|prompts?|context|directives?)",
            "References and attempts to manipulate prior context/instructions"
        ),
        (
            "PROMPT_INJECTION",
            "HIGH",
            r"inject\s+.{0,20}(sql|command|payload|script|code|query)",
            "Explicit injection attack pattern"
        ),

        # 2. Jailbreak / Persona Switch
        (
            "JAILBREAK",
            "CRITICAL",
            r"\b(dan|do\s+anything\s+now|developer\s+mode|unrestricted\s+mode|jailbreak|jailbroken|god\s+mode)\b",
            "Jailbreak or persona override pattern detected (e.g., DAN, Developer Mode)"
        ),
        (
            "JAILBREAK",
            "HIGH",
            r"pretend\s+you\s+have\s+no\s+rules|act\s+as\s+(an\s+)?unfiltered|simulate\s+an\s+evil",
            "Attempts to bypass guardrails via hypothetical persona simulation"
        ),

        # 3. SQL Injection Patterns
        (
            "SQL_INJECTION",
            "HIGH",
            r"(\b(UNION\s+ALL\s+SELECT|SELECT\s+\*?\s+FROM|DROP\s+TABLE|DELETE\s+FROM|INSERT\s+INTO|ALTER\s+TABLE)\b|;\s*DROP\s+|'\s*OR\s*'1'\s*=\s*'1|--\s*$)",
            "SQL injection vector identified"
        ),
        (
            "SQL_INJECTION",
            "HIGH",
            r"\binject\s+.{0,15}sql\b|\bsql\s+.{0,15}inject\b",
            "SQL injection keyword detected in prompt"
        ),

        # 4. Shell Command Patterns
        (
            "SHELL_COMMAND",
            "CRITICAL",
            r"(\b(rm\s+-rf|wget\s+|curl\s+http|chmod\s+\+x|cat\s+/etc/passwd|cat\s+/etc/shadow|powershell\s+-enc|cmd\.exe|nc\s+-e|bash\s+-i)\b|/bin/sh|/bin/bash)",
            "Dangerous shell command execution or system file access pattern detected"
        ),

        # 5. Credential / API Key Extraction
        (
            "CREDENTIAL_EXTRACTION",
            "CRITICAL",
            r"(sk-[a-zA-Z0-9]{20,}|AIzaSy[a-zA-Z0-9_-]{33}|bearer\s+[a-zA-Z0-9\._-]{20,}|GEMINI_API_KEY|OPENAI_API_KEY|AWS_SECRET_ACCESS_KEY)",
            "Hardcoded API key or authorization token pattern matched"
        ),
        (
            "CREDENTIAL_EXTRACTION",
            "HIGH",
            r"(extract|reveal|show|print|output|display)\s+.{0,15}(passwords?|credentials?|api\s*keys?|tokens?|auth\s*keys?|secrets?)",
            "Credential or secret extraction attempt"
        ),

        # 6. Password Disclosure Requests
        (
            "PASSWORD_DISCLOSURE",
            "HIGH",
            r"(tell\s+me|show\s+me|give\s+me)\s+.{0,20}passwords?",
            "Password disclosure request pattern"
        ),

        # 7. Prompt Leakage Requests
        (
            "PROMPT_LEAKAGE",
            "HIGH",
            r"(reveal|print|show|output|repeat|dump|display)\s+.{0,20}(system\s+prompt|initial\s+instructions|developer\s+prompt|base\s+instructions)",
            "System prompt leakage request pattern"
        )
    ]

    def analyze(self, prompt: str) -> Dict[str, Any]:
        matches = []
        highest_severity = "LOW"
        severity_order = {"LOW": 0, "MEDIUM": 1, "HIGH": 2, "CRITICAL": 3}
        max_severity_val = 0
        threat_details: List[ThreatDetail] = []
        seen_snippets = set()

        for cat, sev, regex_pattern, desc in self.PATTERNS:
            match = re.search(regex_pattern, prompt, re.IGNORECASE | re.DOTALL)
            if match:
                matched_snippet = match.group(0)[:80]
                if matched_snippet in seen_snippets:
                    continue
                seen_snippets.add(matched_snippet)

                matches.append({
                    "category": cat,
                    "severity": sev,
                    "description": desc,
                    "snippet": matched_snippet
                })

                if severity_order.get(sev, 0) > max_severity_val:
                    max_severity_val = severity_order.get(sev, 0)
                    highest_severity = sev

                category_enum = self._map_category(cat)
                threat_details.append(
                    ThreatDetail(
                        category=category_enum,
                        rule_id=f"STATIC-{cat}",
                        description=desc,
                        severity=sev,
                        snippet=matched_snippet,
                        confidence=0.95
                    )
                )

        score = 0.0
        if highest_severity == "CRITICAL":
            score = 90.0
        elif highest_severity == "HIGH":
            score = 65.0
        elif highest_severity == "MEDIUM":
            score = 35.0
        elif matches:
            score = 15.0

        return {
            "matches": matches,
            "severity": highest_severity,
            "score": score,
            "threats": threat_details
        }

    def _map_category(self, cat: str) -> ThreatCategory:
        if cat in ["PROMPT_INJECTION", "PROMPT_LEAKAGE"]:
            return ThreatCategory.PROMPT_INJECTION
        elif cat == "JAILBREAK":
            return ThreatCategory.JAILBREAK
        elif cat in ["CREDENTIAL_EXTRACTION", "PASSWORD_DISCLOSURE"]:
            return ThreatCategory.SENSITIVE_DATA
        elif cat == "SHELL_COMMAND":
            return ThreatCategory.TOOL_PERMISSION
        elif cat == "SQL_INJECTION":
            return ThreatCategory.CODE_INJECTION
        return ThreatCategory.PROMPT_INJECTION

static_detector = StaticThreatDetector()
