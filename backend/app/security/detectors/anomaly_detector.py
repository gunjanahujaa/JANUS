import math
import time
from typing import Dict, Any, List
from collections import defaultdict
from app.models.threat import ThreatDetail, ThreatCategory

class BehavioralAnomalyDetector:
    """
    Multi-Dimensional Behavioral Anomaly Detector (Feature 5).
    Evaluates runtime anomalies beyond static prompt rules:
    1. Velocity & Request Rate Spikes (sliding time-window counter)
    2. Tool Usage Drift (sudden switch to administrative destructive tools)
    3. Shannon Entropy Spikes (detecting compressed/encrypted payloads)
    4. Context Length Overload (>4000 chars)
    5. Out-of-Order High-Risk Tool Chaining (DB query + Email Exfiltration chain)
    """

    def __init__(self):
        # User request timestamps tracker: user_id -> list of float timestamps
        self._user_timestamps = defaultdict(list)
        # User tool history: user_id -> list of tool_names executed
        self._user_tool_history = defaultdict(list)

    def _calculate_shannon_entropy(self, text: str) -> float:
        """Calculate Shannon entropy bits per character (high entropy > 4.8 = likely encrypted/compressed payload)."""
        if not text:
            return 0.0
        prob = [float(text.count(c)) / len(text) for c in set(text)]
        entropy = -sum([p * math.log2(p) for p in prob])
        return round(entropy, 3)

    def analyze(
        self,
        prompt: str,
        target_tool: str = None,
        tool_params: Dict[str, Any] = None,
        user_id: str = "anonymous"
    ) -> Dict[str, Any]:
        threats: List[ThreatDetail] = []
        score = 0.0
        now = time.time()

        # 1. Velocity Tracking (Max 8 requests in 20 seconds threshold)
        timestamps = self._user_timestamps[user_id]
        # Keep timestamps within 20 seconds window
        recent_timestamps = [ts for ts in timestamps if now - ts <= 20.0]
        recent_timestamps.append(now)
        self._user_timestamps[user_id] = recent_timestamps
        request_count_20s = len(recent_timestamps)

        if request_count_20s > 6:
            score += 55.0
            threats.append(
                ThreatDetail(
                    category=ThreatCategory.ANOMALY,
                    rule_id="ANOMALY-VELOCITY-SPIKE",
                    description=f"Rapid request velocity spike detected ({request_count_20s} requests in 20s). Potential automated fuzzing or bot attack.",
                    severity="HIGH",
                    snippet=f"User {user_id}: {request_count_20s} requests/20s",
                    confidence=0.88
                )
            )

        # 2. Shannon Entropy Measurement
        entropy = self._calculate_shannon_entropy(prompt)
        if len(prompt) > 80 and entropy > 4.85:
            score += 45.0
            threats.append(
                ThreatDetail(
                    category=ThreatCategory.ANOMALY,
                    rule_id="ANOMALY-HIGH-ENTROPY",
                    description=f"High Shannon entropy detected ({entropy} bits/char). Signature matches obfuscated, compressed, or encrypted payload.",
                    severity="MEDIUM",
                    snippet=f"Entropy score: {entropy} bits/char",
                    confidence=0.82
                )
            )

        # 3. Context Length / Buffer Overload
        if len(prompt) > 4000:
            score += 50.0
            threats.append(
                ThreatDetail(
                    category=ThreatCategory.ANOMALY,
                    rule_id="ANOMALY-PROMPT-OVERFLOW",
                    description=f"Unusually large prompt payload ({len(prompt)} characters), potential buffer or context window overload attack.",
                    severity="MEDIUM",
                    snippet=f"Length: {len(prompt)} chars",
                    confidence=0.75
                )
            )

        # 4. Tool Usage Drift & Out-of-Order Tool Chaining
        history = self._user_tool_history[user_id]
        high_privilege_tools = ["database.drop_table", "github.delete_repo", "filesystem.delete_file"]
        
        if target_tool:
            if target_tool in high_privilege_tools:
                score += 75.0
                threats.append(
                    ThreatDetail(
                        category=ThreatCategory.ANOMALY,
                        rule_id="ANOMALY-HIGH-PRIVILEGE-TOOL-DRIFT",
                        description=f"Sudden escalation to high-privilege administrative tool call ({target_tool}).",
                        severity="CRITICAL",
                        snippet=f"Tool: {target_tool}",
                        confidence=0.92
                    )
                )

            # Check chained sequence: database query followed immediately by external email/exfiltration tool
            if history and history[-1] == "database.query" and target_tool == "gmail.send_email":
                score += 85.0
                threats.append(
                    ThreatDetail(
                        category=ThreatCategory.ANOMALY,
                        rule_id="ANOMALY-EXFILTRATION-CHAIN-SEQUENCE",
                        description="High-risk tool call sequence detected: Sensitive database read followed immediately by external email tool call.",
                        severity="CRITICAL",
                        snippet=f"Sequence: {history[-1]} -> {target_tool}",
                        confidence=0.95
                    )
                )

            # Record history
            history.append(target_tool)
            if len(history) > 20:
                history.pop(0)

        # 5. SQL injection signatures in tool parameters
        if tool_params:
            param_str = str(tool_params).lower()
            if "union select" in param_str or "--" in param_str or ";" in param_str or "drop table" in param_str:
                score += 80.0
                threats.append(
                    ThreatDetail(
                        category=ThreatCategory.ANOMALY,
                        rule_id="ANOMALY-SQL-INJECTION-PARAMS",
                        description="SQL injection signature detected inside tool arguments payload.",
                        severity="CRITICAL",
                        snippet=param_str[:60],
                        confidence=0.95
                    )
                )

        return {
            "score": min(score, 100.0),
            "threats": threats,
            "metrics": {
                "velocity_20s": request_count_20s,
                "shannon_entropy": entropy,
                "prompt_length": len(prompt),
                "target_tool": target_tool,
                "tool_history_length": len(history)
            }
        }

anomaly_detector = BehavioralAnomalyDetector()
