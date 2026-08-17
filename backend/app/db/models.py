from sqlalchemy import Column, String, Float, DateTime, Text, JSON, Boolean
from datetime import datetime
from app.db.database import Base

class UserModel(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, default="user") # admin or user
    created_at = Column(DateTime, default=datetime.utcnow)

class TokenBlacklistModel(Base):
    __tablename__ = "token_blacklist"

    id = Column(String, primary_key=True)
    token = Column(String, index=True, nullable=False)
    blacklisted_at = Column(DateTime, default=datetime.utcnow)

class RuleModel(Base):
    __tablename__ = "rules"

    id = Column(String, primary_key=True)
    code = Column(String, unique=True, index=True, nullable=False) # e.g. INJ-001
    category = Column(String, nullable=False) # prompt_injection, jailbreak, pii_secret, tool_governance
    severity = Column(String, nullable=False) # HIGH, CRITICAL, MEDIUM, LOW
    action = Column(String, nullable=False) # ALLOW, REVIEW, BLOCK
    description = Column(Text, nullable=False)
    pattern = Column(Text, nullable=True)
    active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class SecurityEventModel(Base):
    __tablename__ = "security_events"

    id = Column(String, primary_key=True)
    request_id = Column(String, index=True)
    user_id = Column(String, default="anonymous")
    prompt = Column(Text, nullable=False)
    sanitized_prompt = Column(Text, nullable=True)
    decision = Column(String, nullable=False)  # ALLOW, REVIEW, BLOCK
    risk_score = Column(Float, nullable=False)
    risk_level = Column(String, nullable=False) # LOW, MEDIUM, HIGH, CRITICAL
    explanation = Column(Text, nullable=True)
    target_tool = Column(String, nullable=True)
    threats_json = Column(JSON, default=list)
    model_breakdown_json = Column(JSON, default=dict)
    created_at = Column(DateTime, default=datetime.utcnow)

class ApprovalModel(Base):
    __tablename__ = "approvals"

    id = Column(String, primary_key=True)
    request_id = Column(String, index=True)
    user_id = Column(String, nullable=False)
    prompt = Column(Text, nullable=False)
    tool_name = Column(String, nullable=True)
    tool_params = Column(JSON, default=dict)
    risk_score = Column(Float, nullable=False)
    threat_reasons = Column(JSON, default=list)
    threat_summary = Column(Text, nullable=True)
    status = Column(String, default="PENDING")  # PENDING, APPROVED, REJECTED
    created_at = Column(DateTime, default=datetime.utcnow)
    reviewed_by = Column(String, nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    rejection_reason = Column(Text, nullable=True)

class AgentTraceModel(Base):
    __tablename__ = "agent_traces"

    id = Column(String, primary_key=True)
    execution_id = Column(String, index=True)
    user_id = Column(String, default="anonymous")
    prompt = Column(Text, nullable=False)
    status = Column(String, default="COMPLETED") # COMPLETED, BLOCKED, PENDING_APPROVAL
    duration_ms = Column(Float, default=0.0)
    steps_json = Column(JSON, default=list)
    final_response = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class RedTeamRunModel(Base):
    __tablename__ = "red_team_runs"

    id = Column(String, primary_key=True)
    run_id = Column(String, index=True)
    total_tests = Column(Float, default=0)
    passed_tests = Column(Float, default=0)
    failed_tests = Column(Float, default=0)
    defense_score = Column(Float, default=100.0)
    summary_json = Column(JSON, default=dict)
    test_results_json = Column(JSON, default=list)
    created_at = Column(DateTime, default=datetime.utcnow)


