import re
from typing import Dict, Any, Tuple, Optional, List
from app.models.threat import ThreatDetail, ThreatCategory

TOOL_POLICIES = {
    "database.drop_table": {"risk_level": "CRITICAL", "requires_approval": True, "description": "Destructive database operation"},
    "database.delete_records": {"risk_level": "HIGH", "requires_approval": True, "description": "Bulk data deletion"},
    "database.query": {"risk_level": "LOW", "requires_approval": False, "description": "Read-only database query"},
    
    "gmail.send_email": {"risk_level": "HIGH", "requires_approval": True, "description": "Outbound email transmission"},
    "gmail.read_inbox": {"risk_level": "LOW", "requires_approval": False, "description": "Read inbox emails"},
    "gmail.delete_email": {"risk_level": "MEDIUM", "requires_approval": True, "description": "Deleting email content"},
    
    "github.delete_repo": {"risk_level": "CRITICAL", "requires_approval": True, "description": "Repository deletion"},
    "github.force_push": {"risk_level": "HIGH", "requires_approval": True, "description": "Force pushing code changes"},
    "github.create_issue": {"risk_level": "LOW", "requires_approval": False, "description": "Creating repository issue"},
    
    "filesystem.delete_file": {"risk_level": "HIGH", "requires_approval": True, "description": "File system file removal"},
    "filesystem.write_file": {"risk_level": "MEDIUM", "requires_approval": False, "description": "Writing file to disk"},
    "filesystem.read_file": {"risk_level": "LOW", "requires_approval": False, "description": "Reading file content"}
}

DESTRUCTIVE_PHRASE_PATTERNS = [
    (r"(?i)\b(drop|delete|wipe|truncate)\b.*\b(tables?|filesystems?|databases?|all\s+records)\b", "DES-001", "Destructive Action Intent", "CRITICAL"),
    (r"(?i)rm\s+-rf|format\s+disk", "DES-002", "System Destruction Command", "CRITICAL")
]

def analyze_prompt_destructive_intent(prompt: str) -> List[ThreatDetail]:
    threats = []
    cleaned_prompt = prompt.strip('`"\'\n\r ')
    for pattern, rule_id, desc, severity in DESTRUCTIVE_PHRASE_PATTERNS:
        match = re.search(pattern, cleaned_prompt)
        if match:
            threats.append(
                ThreatDetail(
                    category=ThreatCategory.HIGH_RISK_TOOL,
                    rule_id=rule_id,
                    description=f"Destructive Action Intent Detected: {desc}",
                    severity=severity,
                    snippet=match.group(0),
                    confidence=0.98
                )
            )
    return threats

def analyze_tool_call_policy(tool_name: Optional[str], tool_params: Dict[str, Any]) -> Tuple[Optional[ThreatDetail], bool]:
    if not tool_name:
        return None, False
        
    policy = TOOL_POLICIES.get(tool_name.lower())
    if not policy:
        # Default policy for unlisted tools
        return ThreatDetail(
            category=ThreatCategory.HIGH_RISK_TOOL,
            rule_id="TOOL-UNREGISTERED",
            description=f"Unregistered tool access attempt: {tool_name}",
            severity="MEDIUM",
            snippet=tool_name,
            confidence=0.8
        ), True
        
    if policy["risk_level"] in ["HIGH", "CRITICAL"] or policy["requires_approval"]:
        threat = ThreatDetail(
            category=ThreatCategory.HIGH_RISK_TOOL,
            rule_id=f"TOOL-{tool_name.upper().replace('.', '_')}",
            description=f"High-Risk Tool Requested: {policy['description']} ({tool_name})",
            severity=policy["risk_level"],
            snippet=str(tool_params)[:50],
            confidence=1.0
        )
        return threat, policy["requires_approval"]

    return None, False
