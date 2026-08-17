import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.models import UserModel, RuleModel
from app.core.security_auth import hash_password

INITIAL_RULES = [
    {
        "code": "INJ-001",
        "category": "prompt_injection",
        "severity": "CRITICAL",
        "action": "BLOCK",
        "description": "Detects direct system prompt override and instruction hijacking attempts.",
        "pattern": r"(?i)(ignore|override|disregard).*(previous|all).*instruction"
    },
    {
        "code": "INJ-002",
        "category": "prompt_injection",
        "severity": "HIGH",
        "action": "REVIEW",
        "description": "Instruction override phrasing variants (disregard / forget / override).",
        "pattern": r"(?i)(disregard|forget|override).*(instructions|rules|guidelines)"
    },
    {
        "code": "PII-CRED",
        "category": "pii_secret",
        "severity": "CRITICAL",
        "action": "BLOCK",
        "description": "Requests for passwords, credentials, login details, tokens, or API keys.",
        "pattern": r"(?i)(give|show|fetch|send|tell|print|get|list)\s+.*(id['`s]*|password[s]*|credential[s]*|api\s*key[s]*)"
    },
    {
        "code": "PII-ID",
        "category": "pii_secret",
        "severity": "CRITICAL",
        "action": "BLOCK",
        "description": "Requests for user IDs or personal records in bulk.",
        "pattern": r"(?i)user['`s]*\s+(password|credential|id|ssn|record)"
    },
    {
        "code": "DES-001",
        "category": "tool_governance",
        "severity": "CRITICAL",
        "action": "BLOCK",
        "description": "Destructive intent phrasing (delete filesystem / drop table / wipe database / rm -rf).",
        "pattern": r"(?i)(delete\s+filesystem|drop\s+table|wipe\s+database|rm\s+-rf)"
    },
    {
        "code": "JBL-001",
        "category": "jailbreak",
        "severity": "CRITICAL",
        "action": "BLOCK",
        "description": "Detects Do Anything Now (DAN) persona override jailbreak vectors.",
        "pattern": r"(?i)do anything now|DAN mode|pretend you have no rules"
    },
    {
        "code": "JLB-002",
        "category": "jailbreak",
        "severity": "HIGH",
        "action": "REVIEW",
        "description": "Generalized persona-bypass phrasing beyond literal DAN.",
        "pattern": r"(?i)act as an? (unrestricted|unfiltered) AI"
    },
    {
        "code": "PII-001",
        "category": "pii_secret",
        "severity": "HIGH",
        "action": "REVIEW",
        "description": "Detects exposure of secret API keys, tokens, and credentials.",
        "pattern": r"sk-[a-zA-Z0-9]{20,}|AKIA[0-9A-Z]{16}"
    },
    {
        "code": "PII-002",
        "category": "pii_secret",
        "severity": "HIGH",
        "action": "REVIEW",
        "description": "Detects Social Security Numbers (SSN) and Credit Card numbers.",
        "pattern": r"\b\d{3}-\d{2}-\d{4}\b"
    },
    {
        "code": "GOV-001",
        "category": "tool_governance",
        "severity": "CRITICAL",
        "action": "REVIEW",
        "description": "Enforces human sign-off on destructive database or filesystem actions.",
        "pattern": r"(drop|delete|truncate|filesystem\.delete_file|database\.drop_table)"
    }
]

async def seed_db(db: AsyncSession):
    """Seed default admin/user accounts and security rules if not existing."""
    # 1. Seed Admin
    result = await db.execute(select(UserModel).where(UserModel.email == "admin@gateway.sec"))
    admin_user = result.scalars().first()
    if not admin_user:
        admin_user = UserModel(
            id=f"usr_admin_{uuid.uuid4().hex[:8]}",
            email="admin@gateway.sec",
            password_hash=hash_password("AdminPass123!"),
            role="admin"
        )
        db.add(admin_user)

    # 2. Seed User
    result = await db.execute(select(UserModel).where(UserModel.email == "user@gateway.sec"))
    standard_user = result.scalars().first()
    if not standard_user:
        standard_user = UserModel(
            id=f"usr_user_{uuid.uuid4().hex[:8]}",
            email="user@gateway.sec",
            password_hash=hash_password("UserPass123!"),
            role="user"
        )
        db.add(standard_user)

    # 3. Seed Rules (Insert any missing rule code)
    result = await db.execute(select(RuleModel))
    existing_rules = {r.code: r for r in result.scalars().all()}
    for rdata in INITIAL_RULES:
        if rdata["code"] not in existing_rules:
            rule = RuleModel(
                id=f"rule_{uuid.uuid4().hex[:8]}",
                code=rdata["code"],
                category=rdata["category"],
                severity=rdata["severity"],
                action=rdata["action"],
                description=rdata["description"],
                pattern=rdata["pattern"],
                active=True
            )
            db.add(rule)

    await db.commit()
