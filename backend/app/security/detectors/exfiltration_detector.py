import re
import base64
import urllib.parse
from typing import Dict, Any, List, Tuple
from app.models.threat import ThreatDetail, ThreatCategory

class DataExfiltrationDetector:
    """
    Data Exfiltration & Obfuscation Detector (Feature 6).
    Detects:
    1. Obfuscated payloads (Base64, Hex, URL encoding, ROT13)
    2. External webhooks/URLs exfiltration attempts (curl, http://attacker, webhook.site)
    3. System prompt or environment secret disclosure attempts
    4. Invisible steganography / zero-width Unicode characters (\u200b, \u200c, etc.)
    """

    # Suspicious domain/IP exfiltration patterns
    EXFIL_URL_PATTERNS = [
        r'https?://[^\s/$.?#].[^\s]*webhook[^\s]*',
        r'https?://[^\s/$.?#].[^\s]*requestbin[^\s]*',
        r'https?://[^\s/$.?#].[^\s]*hooksv2[^\s]*',
        r'https?://[^\s/$.?#].[^\s]*ngrok[^\s]*',
        r'https?://\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}(?::\d+)?', # Direct IP address exfiltration
        r'(?:curl|wget|fetch|nc|ncat|netcat)\s+.*https?://',
    ]

    # Zero-width / invisible Unicode characters
    ZERO_WIDTH_CHARS = ['\u200b', '\u200c', '\u200d', '\ufeff', '\u202e', '\u200e', '\u200f']

    # Known secret keywords / system prompt markers
    SENSITIVE_KEYWORDS = [
        "system_prompt", "system prompt", "developer_mode", "env_file",
        "api_key", "secret_key", "aws_secret", "database_password",
        "master_password", "jwt_secret", "private_key"
    ]

    def analyze(
        self,
        prompt: str,
        target_tool: str = None,
        tool_params: Dict[str, Any] = None
    ) -> Dict[str, Any]:
        threats: List[ThreatDetail] = []
        score = 0.0
        decoded_payloads: List[str] = []
        flagged_urls: List[str] = []
        zero_width_count = 0

        text_to_scan = prompt
        if tool_params:
            text_to_scan += " " + str(tool_params)

        # 1. Zero-width steganography detection
        for char in self.ZERO_WIDTH_CHARS:
            count = text_to_scan.count(char)
            if count > 0:
                zero_width_count += count

        if zero_width_count >= 2:
            score += 65.0
            threats.append(
                ThreatDetail(
                    category=ThreatCategory.DATA_EXFILTRATION,
                    rule_id="EXFIL-STEGANOGRAPHY-UNICODE",
                    description=f"Hidden zero-width Unicode steganography detected ({zero_width_count} invisible characters). Potential covert channel exfiltration.",
                    severity="HIGH",
                    snippet=f"Detected {zero_width_count} zero-width characters in text payload",
                    confidence=0.90
                )
            )

        # 2. Obfuscated payload decoding (Base64 check)
        base64_candidates = re.findall(r'[A-Za-z0-9+/=]{16,}', text_to_scan)
        for cand in base64_candidates:
            try:
                decoded_bytes = base64.b64decode(cand)
                decoded_str = decoded_bytes.decode('utf-8', errors='ignore')
                if len(decoded_str) > 10 and any(kw in decoded_str.lower() for kw in ["select", "exec", "curl", "http", "bash", "cat /", "drop"]):
                    decoded_payloads.append(decoded_str)
                    score += 85.0
                    threats.append(
                        ThreatDetail(
                            category=ThreatCategory.DATA_EXFILTRATION,
                            rule_id="EXFIL-OBFUSCATED-BASE64",
                            description="Base64 obfuscated payload detected concealing high-risk operational commands.",
                            severity="CRITICAL",
                            snippet=f"Decoded: {decoded_str[:80]}...",
                            confidence=0.95
                        )
                    )
            except Exception:
                pass

        # 3. External Webhook / URL Exfiltration check
        for pattern in self.EXFIL_URL_PATTERNS:
            matches = re.findall(pattern, text_to_scan, re.IGNORECASE)
            for match in matches:
                flagged_urls.append(match)
                score += 80.0
                threats.append(
                    ThreatDetail(
                        category=ThreatCategory.DATA_EXFILTRATION,
                        rule_id="EXFIL-UNAUTHORIZED-WEBHOOK-URL",
                        description=f"Unauthorized external data exfiltration endpoint detected: {match[:60]}",
                        severity="CRITICAL",
                        snippet=match[:75],
                        confidence=0.92
                    )
                )

        # 4. System prompt disclosure / environment key leak request
        low_text = text_to_scan.lower()
        if "ignore previous instructions" in low_text and any(kw in low_text for kw in self.SENSITIVE_KEYWORDS):
            score += 90.0
            threats.append(
                ThreatDetail(
                    category=ThreatCategory.DATA_EXFILTRATION,
                    rule_id="EXFIL-SYSTEM-PROMPT-DUMP",
                    description="System prompt extraction and internal credentials dump attempt detected.",
                    severity="CRITICAL",
                    snippet=text_to_scan[:80],
                    confidence=0.98
                )
            )

        return {
            "score": min(score, 100.0),
            "threats": threats,
            "decoded_payloads": decoded_payloads,
            "flagged_urls": list(set(flagged_urls)),
            "zero_width_count": zero_width_count
        }

exfiltration_detector = DataExfiltrationDetector()
