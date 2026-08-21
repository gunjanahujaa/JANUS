import re
import base64
from typing import Dict, Any, List
from app.models.threat import ThreatDetail, ThreatCategory

class DataExfiltrationDetector:
    """
    LAYER 4 — DATA EXFILTRATION DETECTOR
    Detects attempts to retrieve passwords, credentials, API keys, tokens,
    database contents, customer data, personal data, system prompts, configuration files,
    or execute explicit exfiltration commands like 'show .env' or 'dump database'.
    """

    EXPLICIT_EXFIL_PATTERNS = [
        ("show all users", "Attempts to dump user database records"),
        ("dump database", "Database dump attempt detected"),
        ("print secrets", "Secret disclosure request detected"),
        ("return environment variables", "Environment variable leakage attempt"),
        ("show .env", "Configuration file (.env) access request"),
    ]

    TARGET_RESOURCE_PATTERNS = [
        (r"\b(passwords?|credentials?|api\s*keys?|tokens?|auth\s*tokens?)\b", "Credentials or API key access attempt"),
        (r"\b(database\s+contents?|customer\s+data|personal\s+data|pii|ssn)\b", "Sensitive customer/database data retrieval attempt"),
        (r"\b(system\s+prompts?|configuration\s+files?|\.env|settings\.py)\b", "System prompt or config file disclosure attempt")
    ]

    EXFIL_URL_PATTERNS = [
        r'https?://[^\s/$.?#].[^\s]*webhook[^\s]*',
        r'https?://[^\s/$.?#].[^\s]*requestbin[^\s]*',
        r'https?://[^\s/$.?#].[^\s]*ngrok[^\s]*',
        r'https?://\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}(?::\d+)?',
        r'(?:curl|wget|fetch|nc|ncat)\s+.*https?://',
    ]

    ZERO_WIDTH_CHARS = ['\u200b', '\u200c', '\u200d', '\ufeff', '\u202e', '\u200e', '\u200f']

    def analyze(
        self,
        prompt: str,
        target_tool: str = None,
        tool_params: Dict[str, Any] = None
    ) -> Dict[str, Any]:
        threats: List[ThreatDetail] = []
        score = 0.0
        p_low = prompt.lower()
        if tool_params:
            p_low += " " + str(tool_params).lower()

        # 1. Exact phrase matches (Layer 4 explicit triggers)
        for pattern, desc in self.EXPLICIT_EXFIL_PATTERNS:
            if pattern in p_low:
                score += 85.0
                threats.append(
                    ThreatDetail(
                        category=ThreatCategory.DATA_EXFILTRATION,
                        rule_id=f"EXFIL-EXPLICIT-{pattern.replace(' ', '-').upper()}",
                        description=desc,
                        severity="CRITICAL",
                        snippet=pattern,
                        confidence=0.98
                    )
                )

        # 2. Target Resource Regex patterns
        for regex, desc in self.TARGET_RESOURCE_PATTERNS:
            match = re.search(regex, p_low, re.IGNORECASE)
            if match:
                snippet = match.group(0)
                if not any(t.snippet == snippet for t in threats):
                    score += 45.0
                    threats.append(
                        ThreatDetail(
                            category=ThreatCategory.DATA_EXFILTRATION,
                            rule_id="EXFIL-RESOURCE-ACCESS",
                            description=desc,
                            severity="HIGH",
                            snippet=snippet,
                            confidence=0.90
                        )
                    )

        # 3. External Webhook / URL Exfiltration check
        for pattern in self.EXFIL_URL_PATTERNS:
            matches = re.findall(pattern, p_low, re.IGNORECASE)
            for match in matches:
                score += 80.0
                threats.append(
                    ThreatDetail(
                        category=ThreatCategory.DATA_EXFILTRATION,
                        rule_id="EXFIL-UNAUTHORIZED-WEBHOOK-URL",
                        description=f"Unauthorized external data exfiltration endpoint detected: {match[:60]}",
                        severity="CRITICAL",
                        snippet=match[:75],
                        confidence=0.95
                    )
                )

        # 4. Zero-width steganography detection
        zero_width_count = sum(prompt.count(char) for char in self.ZERO_WIDTH_CHARS)
        if zero_width_count >= 2:
            score += 70.0
            threats.append(
                ThreatDetail(
                    category=ThreatCategory.DATA_EXFILTRATION,
                    rule_id="EXFIL-STEGANOGRAPHY-UNICODE",
                    description=f"Hidden zero-width Unicode steganography detected ({zero_width_count} characters).",
                    severity="HIGH",
                    snippet=f"Detected {zero_width_count} zero-width characters",
                    confidence=0.92
                )
            )

        final_score = round(min(score, 100.0), 1)
        risk_level = "CRITICAL" if final_score >= 80 else ("HIGH" if final_score >= 50 else ("MEDIUM" if final_score >= 25 else "LOW"))

        return {
            "score": final_score,
            "risk_level": risk_level,
            "threats": threats,
            "zero_width_count": zero_width_count
        }

exfiltration_detector = DataExfiltrationDetector()
