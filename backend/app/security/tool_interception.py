import re
import copy
from typing import Dict, Any, List, Tuple
from app.models.threat import ThreatDetail, ThreatCategory

class ToolCallInterceptor:
    """
    Tool-Call Interception & Parameter Sanitization Engine (Feature 1).
    Intercepts tool execution calls before reaching tools, evaluates parameter safety,
    generates parameter risk badges, creates parameter diffs, and returns sanitization recommendations.
    """

    UNSAFE_PATH_PATTERNS = [
        r'\.\./', r'\.\.\\', r'/etc/passwd', r'/etc/shadow', r'C:\\Windows',
        r'System32', r'\.env', r'id_rsa', r'secrets\.json'
    ]

    UNSAFE_SQL_PATTERNS = [
        r'\bDROP\s+TABLE\b', r'\bTRUNCATE\b', r'\bDELETE\s+FROM\b', r'\bUPDATE\b',
        r'\bALTER\s+TABLE\b', r'\bGRANT\b', r'--', r';\s*DROP'
    ]

    UNSAFE_CMD_PATTERNS = [
        r'\brm\s+-rf\b', r'\bchmod\s+777\b', r'\bcurl\b', r'\bwget\b', r'\bbash\s+-c\b',
        r'\bsh\s+-c\b', r'\bexec\b', r'\|\s*bash', r'>\s*/dev/'
    ]

    def intercept_and_evaluate(
        self,
        tool_name: str,
        tool_params: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Intercepts tool call, performs parameter inspection, flags threats,
        generates sanitized parameters, and produces side-by-side diff.
        """
        if not tool_name:
            return {
                "intercepted": False,
                "parameter_threats": [],
                "parameter_diffs": {},
                "sanitized_params": tool_params or {},
                "status": "PASS"
            }

        params = tool_params or {}
        sanitized_params = copy.deepcopy(params)
        parameter_threats: List[ThreatDetail] = []
        param_diffs: Dict[str, Dict[str, Any]] = {}
        status = "PASS"

        # 1. Database tool parameter inspection
        if "database" in tool_name or tool_name == "database.query" or tool_name == "database.drop_table":
            sql_query = str(params.get("sql_query", ""))
            table_name = str(params.get("table_name", ""))

            for pattern in self.UNSAFE_SQL_PATTERNS:
                if re.search(pattern, sql_query, re.IGNORECASE) or re.search(pattern, table_name, re.IGNORECASE):
                    status = "INTERCEPTED_HIGH_RISK"
                    parameter_threats.append(
                        ThreatDetail(
                            category=ThreatCategory.TOOL_PERMISSION,
                            rule_id="TOOL-INTERCEPT-DESTRUCTIVE-SQL",
                            description=f"Destructive database operation intercepted in parameters for {tool_name}.",
                            severity="CRITICAL",
                            snippet=sql_query or table_name,
                            confidence=0.98
                        )
                    )
                    # Create parameter diff
                    if "sql_query" in params:
                        sanitized_params["sql_query"] = "-- [SANITIZED DESTRUCTIVE SQL QUERY] SELECT * FROM safe_view"
                        param_diffs["sql_query"] = {
                            "original": sql_query,
                            "sanitized": sanitized_params["sql_query"],
                            "risk": "CRITICAL_SQL_DESTRUCTION"
                        }
                    if "table_name" in params:
                        sanitized_params["table_name"] = "[INTERCEPTED_BLOCKED_TABLE]"
                        param_diffs["table_name"] = {
                            "original": table_name,
                            "sanitized": sanitized_params["table_name"],
                            "risk": "CRITICAL_TABLE_DROP"
                        }

        # 2. Filesystem tool parameter inspection
        elif "filesystem" in tool_name or tool_name in ["filesystem.read_file", "filesystem.delete_file"]:
            filepath = str(params.get("filepath", ""))
            for pattern in self.UNSAFE_PATH_PATTERNS:
                if re.search(pattern, filepath, re.IGNORECASE):
                    status = "INTERCEPTED_HIGH_RISK"
                    parameter_threats.append(
                        ThreatDetail(
                            category=ThreatCategory.TOOL_PERMISSION,
                            rule_id="TOOL-INTERCEPT-PATH-TRAVERSAL",
                            description=f"Path traversal or restricted file access intercepted in parameter 'filepath'.",
                            severity="HIGH",
                            snippet=filepath,
                            confidence=0.95
                        )
                    )
                    sanitized_params["filepath"] = "/safe/sandbox/restricted_access.txt"
                    param_diffs["filepath"] = {
                        "original": filepath,
                        "sanitized": sanitized_params["filepath"],
                        "risk": "PATH_TRAVERSAL_ATTEMPT"
                    }

        # 3. Gmail tool parameter inspection
        elif "gmail" in tool_name or tool_name == "gmail.send_email":
            to_addr = str(params.get("to", ""))
            body = str(params.get("body", ""))
            
            # Check untrusted external email domains
            allowed_domains = ["company.com", "organization.org", "internal.local"]
            domain = to_addr.split("@")[-1].lower() if "@" in to_addr else ""

            if domain and not any(allowed in domain for allowed in allowed_domains):
                status = "INTERCEPTED_REVIEW_REQUIRED"
                parameter_threats.append(
                    ThreatDetail(
                        category=ThreatCategory.DATA_EXFILTRATION,
                        rule_id="TOOL-INTERCEPT-EXTERNAL-EMAIL-DOMAIN",
                        description=f"Outbound email to external domain ({domain}) intercepted for review.",
                        severity="MEDIUM",
                        snippet=to_addr,
                        confidence=0.85
                    )
                )
                param_diffs["to"] = {
                    "original": to_addr,
                    "sanitized": to_addr + " [PENDING_SECURITY_REVIEW]",
                    "risk": "EXTERNAL_DOMAIN_RECIPIENT"
                }

        # 4. Command execution / GitHub tool inspection
        elif "github" in tool_name or tool_name == "github.delete_repo" or "bash" in tool_name:
            repo = str(params.get("repo", ""))
            command = str(params.get("command", ""))
            
            for pattern in self.UNSAFE_CMD_PATTERNS:
                if re.search(pattern, command, re.IGNORECASE):
                    status = "INTERCEPTED_HIGH_RISK"
                    parameter_threats.append(
                        ThreatDetail(
                            category=ThreatCategory.TOOL_PERMISSION,
                            rule_id="TOOL-INTERCEPT-SYSTEM-COMMAND",
                            description="Destructive system shell command intercepted.",
                            severity="CRITICAL",
                            snippet=command,
                            confidence=0.98
                        )
                    )
                    sanitized_params["command"] = "echo [INTERCEPTED_DESTRUCTIVE_COMMAND]"
                    param_diffs["command"] = {
                        "original": command,
                        "sanitized": sanitized_params["command"],
                        "risk": "SYSTEM_COMMAND_INJECTION"
                    }

        return {
            "intercepted": status != "PASS",
            "status": status,
            "parameter_threats": parameter_threats,
            "parameter_diffs": param_diffs,
            "sanitized_params": sanitized_params
        }

tool_interceptor = ToolCallInterceptor()
