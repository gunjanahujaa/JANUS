# AI Agent Security Gateway

An enterprise security checkpoint and defense gateway for AI agents. Sits between users and AI models/tools to analyze prompts and tool execution requests in real-time, score threat risk (0-100), enforce security policy decisions (**ALLOW**, **REVIEW**, **BLOCK**), and manage human-in-the-loop approvals before sensitive actions reach external APIs or databases.

---

## 📐 Security Architecture & Workflow

```
                                USER REQUEST
                                     │
                                     ▼
                           ┌──────────────────┐
                           │   RULE ENGINE    │
                           │ Regex, Policies, │
                           │  Known Patterns  │
                           └────────┬─────────┘
                                    │
                    ┌───────────────┼───────────────┐
                    │               │               │
                    ▼               ▼               ▼
              MODEL 1          MODEL 2          MODEL 3
            Security LLM      Attack Classifier   PII/NLP
            (Semantic Analysis)(Injection/Jailbreak)(Sensitive Data)
                    │               │               │
                    └───────────────┼───────────────┘
                                    ▼
                            ┌──────────────┐
                            │ RISK ENGINE  │
                            │ 0 - 100 Score│
                            └──────┬───────┘
                                   ▼
                            ┌──────────────┐
                            │ POLICY ENGINE│
                            └──────┬───────┘
                                   │
                     ┌─────────────┼─────────────┐
                     ▼             ▼             ▼
                   ALLOW        REVIEW         BLOCK
                                   │
                                   ▼
                            HUMAN APPROVAL
                                   │
                                   ▼
                            LANGGRAPH AGENT
                                   │
                           ┌───────┼───────┐
                           ▼       ▼       ▼
                          DB     Gmail   GitHub
```

---

## 🚀 Key Features

1. **Rule Engine**: Fast pattern matching for direct prompt injections, developer mode overrides, system prompt extraction, base64 obfuscation, and tool permissions.
2. **Model 1 (Security LLM)**: Semantic context analysis assessing subtle intent and prompt hijacking (powered by Gemini API or fallback heuristics).
3. **Model 2 (Attack Classifier)**: Categorizes attacks into prompt injection, DAN jailbreaks, privilege escalation, and command execution.
4. **Model 3 (PII & NLP Detector)**: Detects and masks SSNs, Credit Cards, API Keys (OpenAI, AWS, GitHub, GCP, JWT), Passwords, and internal IP addresses.
5. **Risk Engine**: Produces a composite 0–100 risk score and risk level (LOW, MEDIUM, HIGH, CRITICAL).
6. **Policy Engine**: Enforces rules (**ALLOW**, **REVIEW**, **BLOCK**).
7. **Human-in-the-Loop Approval Queue**: Requires explicit security analyst sign-off before executing high-risk tools (e.g., sending emails or dropping DB tables).
8. **LangGraph Autonomous Agent Integration**: Security-enforced state graph with tools for Database, Gmail, GitHub, and Filesystem.
9. **Interactive Dashboard**: Modern dark-themed UI showing real-time threat stream, risk metrics, request lab, and approval queue.

---

## 🛠️ Getting Started

### Option 1: Quickstart (Single-Server FastAPI + Dashboard)

```bash
python run.py
```
- Open **`http://localhost:8000`** in your browser (serves both the Cyber Defense Dashboard UI and the Backend API).
- API Documentation available at: `http://localhost:8000/docs`

---

### Option 2: Docker Compose Setup
```bash
docker-compose up --build
```
- Open **`http://localhost:8000`** (FastAPI Backend REST API & Embedded Dashboard)

---

## 🧪 Running Tests

Run backend unit tests for prompt injection, jailbreaks, PII detection, risk calculation, and policy decisions:
```bash
cd backend
python -m pytest tests/ -v
```

---

## 📁 File Structure

```
ai-agent-security-gateway/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── security/
│   │   ├── agent/
│   │   ├── services/
│   │   └── db/
│   ├── tests/
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── database/
│   └── schema.sql
├── docker/
│   ├── backend.Dockerfile
│   └── frontend.Dockerfile
├── docker-compose.yml
├── README.md
└── .gitignore
```
