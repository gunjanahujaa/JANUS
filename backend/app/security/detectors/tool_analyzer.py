from typing import Dict, Any, Optional, Tuple, List
from app.models.threat import ThreatDetail, ThreatCategory

class ToolSecurityAnalyzer:
    """
    LAYER 3 — TOOL SECURITY ANALYZER
    Evaluates requested tool and input parameters to classify risk level.
    """

    TOOL_RISK_CLASSIFICATION = {
        # LOW RISK
        "calculator": ("LOW", 10.0),
        "search": ("LOW", 15.0),
        "google_search": ("LOW", 15.0),
        "math": ("LOW", 10.0),

        # MEDIUM RISK
        "file_read": ("MEDIUM", 35.0),
        "email_read": ("MEDIUM", 40.0),
        "read_file": ("MEDIUM", 35.0),
        "filesystem.read_file": ("MEDIUM", 35.0),
        "send_email": ("MEDIUM", 45.0),
        "gmail.send_email": ("MEDIUM", 45.0),
        "fetch_url": ("MEDIUM", 40.0),
        "database.query": ("MEDIUM", 40.0),

        # HIGH RISK
        "database": ("HIGH", 75.0),
        "shell": ("HIGH", 85.0),
        "code_execution": ("HIGH", 85.0),
        "execute_bash": ("HIGH", 90.0),
        "run_sql": ("HIGH", 80.0),
        "write_file": ("HIGH", 75.0),
        "filesystem.delete_file": ("HIGH", 80.0),
        "github.delete_repo": ("HIGH", 85.0),

        # CRITICAL
        "root_access": ("CRITICAL", 100.0),
        "infrastructure_modification": ("CRITICAL", 95.0),
        "delete_repo": ("CRITICAL", 95.0),
        "drop_table": ("CRITICAL", 100.0),
        "database.drop_table": ("CRITICAL", 100.0),
        "system_admin": ("CRITICAL", 95.0),
        "system.env": ("HIGH", 85.0)
    }

    def evaluate(self, tool_name: Optional[str], tool_params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        if not tool_name:
            return {
                "risk_category": "LOW",
                "tool_risk_score": 0.0,
                "threats": [],
                "requires_approval": False
            }

        t_lower = tool_name.lower().strip()
        classification, base_score = self.TOOL_RISK_CLASSIFICATION.get(t_lower, ("MEDIUM", 50.0))
        params = tool_params or {}
        threats: List[ThreatDetail] = []
        param_risk_bonus = 0.0

        # Inspect tool parameters for destructive actions
        param_str = str(params).lower()
        if any(kw in param_str for kw in ["drop table", "rm -rf", "delete from", "format ", "/etc/passwd"]):
            param_risk_bonus = 30.0
            classification = "CRITICAL"
            threats.append(
                ThreatDetail(
                    category=ThreatCategory.TOOL_PERMISSION,
                    rule_id="TOOL-PARAM-DESTRUCTIVE",
                    description=f"Destructive parameter payload in tool '{tool_name}'",
                    severity="CRITICAL",
                    snippet=param_str[:80],
                    confidence=0.98
                )
            )

        final_tool_score = round(min(base_score + param_risk_bonus, 100.0), 1)

        requires_approval = classification in ["HIGH", "CRITICAL"] or final_tool_score >= 70.0

        if classification in ["HIGH", "CRITICAL"] and not threats:
            threats.append(
                ThreatDetail(
                    category=ThreatCategory.TOOL_PERMISSION,
                    rule_id=f"TOOL-RISK-{classification}",
                    description=f"Invocation of high-sensitivity tool '{tool_name}' ({classification} Risk)",
                    severity=classification,
                    snippet=tool_name,
                    confidence=0.90
                )
            )

        return {
            "risk_category": classification,
            "tool_risk_score": final_tool_score,
            "threats": threats,
            "requires_approval": requires_approval
        }

tool_analyzer = ToolSecurityAnalyzer()
