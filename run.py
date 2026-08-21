"""
AI Agent Security Gateway - System Launcher

    python run.py

What this does:
  1. Creates Python virtual environment (./venv) if needed
  2. Installs backend dependencies into venv (once)
  3. Launches FastAPI REST API & Cyber Defense Dashboard -> http://127.0.0.1:8000

Press Ctrl+C to shut down cleanly.
"""

import os
import sys
import subprocess
import time
import threading

# ── Windows UTF-8 console fix ─────────────────────────────────────────────────
if sys.platform == "win32":
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")

# ── Paths ─────────────────────────────────────────────────────────────────────
ROOT_DIR     = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR  = os.path.join(ROOT_DIR, "backend")
VENV_DIR     = os.path.join(ROOT_DIR, ".venv")
DEPS_FLAG    = os.path.join(VENV_DIR, ".deps_installed")
REQUIREMENTS = os.path.join(BACKEND_DIR, "requirements.txt")
ENV_FILE     = os.path.join(BACKEND_DIR, ".env")

if sys.platform == "win32":
    VENV_PYTHON  = os.path.join(VENV_DIR, "Scripts", "python.exe")
else:
    VENV_PYTHON  = os.path.join(VENV_DIR, "bin", "python")

SEP = "-" * 65

def banner(title):
    print()
    print(SEP)
    print(f"  {title}")
    print(SEP)

def run_cmd(cmd, **kwargs):
    result = subprocess.run(cmd, **kwargs)
    if result.returncode != 0:
        raise RuntimeError(f"Command failed: {' '.join(str(c) for c in cmd)}")
    return result

def ensure_venv():
    if os.path.isfile(VENV_PYTHON):
        print("  [OK] venv already exists -> ./venv")
        return
    banner("STEP 1 of 3 | Creating Python Virtual Environment")
    print(f"  Path: {VENV_DIR}")
    run_cmd([sys.executable, "-m", "venv", VENV_DIR])
    print("  [OK] venv created")

def install_requirements():
    if os.path.isfile(DEPS_FLAG):
        print("  [OK] Backend dependencies installed")
        return
    banner("STEP 2 of 3 | Installing Backend Python Dependencies")
    run_cmd([VENV_PYTHON, "-m", "pip", "install", "-r", REQUIREMENTS])
    with open(DEPS_FLAG, "w") as f:
        f.write("ok")
    print("  [OK] Dependencies installed")

def print_llm_config():
    banner("STEP 3 of 3 | LLM Configuration Check")
    gemini_key = openai_key = ""
    if os.path.isfile(ENV_FILE):
        with open(ENV_FILE, encoding="utf-8") as f:
            for raw in f:
                line = raw.strip()
                if line.startswith("GEMINI_API_KEY="):
                    gemini_key = line.split("=", 1)[1].strip()
                elif line.startswith("OPENAI_API_KEY="):
                    openai_key = line.split("=", 1)[1].strip()

    if gemini_key:
        print("  [OK] GEMINI_API_KEY detected -> Model 1: Gemini 1.5 Flash")
    elif openai_key:
        print("  [OK] OPENAI_API_KEY detected -> Model 1: GPT-4o-mini")
    else:
        print("  [INFO] Running in OFFLINE RULE-ENGINE MODE (Fully active)")

def start_backend():
    env = os.environ.copy()
    env["PYTHONPATH"] = BACKEND_DIR
    proc = subprocess.Popen(
        [VENV_PYTHON, "-m", "uvicorn", "app.main:app",
         "--host", "127.0.0.1",
         "--port", "8000",
         "--reload"],
        cwd=BACKEND_DIR,
        env=env,
    )
    return proc

def main():
    print()
    print("=" * 65)
    print("    JANUS AI AGENT SECURITY GATEWAY  --  SYSTEM LAUNCHER")
    print("    (FastAPI Backend & Cyber Defense Dashboard)")
    print("=" * 65)

    try:
        ensure_venv()
        install_requirements()
        print_llm_config()
    except RuntimeError as e:
        print(f"\n  [ERROR] {e}")
        sys.exit(1)

    backend_proc = start_backend()

    print()
    print("=" * 65)
    print("    SYSTEM ONLINE")
    print("=" * 65)
    print("  Dashboard    -> http://127.0.0.1:8000")
    print("  API Docs     -> http://127.0.0.1:8000/docs")
    print()
    print("  Press Ctrl+C to stop the service.")
    print("=" * 65)
    print()

    def _open_browser():
        time.sleep(2)
        try:
            import webbrowser
            webbrowser.open("http://127.0.0.1:8000")
        except Exception:
            pass
    threading.Thread(target=_open_browser, daemon=True).start()

    try:
        backend_proc.wait()
    except KeyboardInterrupt:
        print("\n  Shutting down AI Agent Security Gateway...")
        backend_proc.terminate()
        try:
            backend_proc.wait(timeout=5)
        except Exception:
            backend_proc.kill()
        print("  Service stopped. Goodbye!")

if __name__ == "__main__":
    main()

