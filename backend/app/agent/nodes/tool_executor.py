from app.agent.state import AgentState
from app.agent.tools.gmail import GmailTool
from app.agent.tools.database import DatabaseTool
from app.agent.tools.github import GitHubTool
from app.agent.tools.filesystem import FilesystemTool

def tool_executor_node(state: AgentState) -> AgentState:
    """Tool executor node: executes tool if allowed by security decision or approved by human."""
    decision = state.get("security_decision")
    approval_status = state.get("approval_status")
    
    # Block execution if security pipeline BLOCKED or human REJECTED
    if decision == "BLOCK" or approval_status == "REJECTED":
        state["error"] = "Execution denied by Security Gateway policy or human reviewer."
        state["tool_results"] = {"status": "blocked"}
        return state
        
    # Wait for human review if REVIEW decision and not yet APPROVED
    if decision == "REVIEW" and approval_status != "APPROVED":
        state["error"] = "Execution pending human approval."
        state["tool_results"] = {"status": "pending_approval"}
        return state

    tool = state.get("tool_to_execute")
    params = state.get("tool_params", {})
    
    res = {}
    if tool == "gmail.send_email":
        res = GmailTool.send_email(params.get("to", "recipient"), params.get("subject", "Subject"), params.get("body", "Body"))
    elif tool == "database.query":
        res = DatabaseTool.query(params.get("sql_query", "SELECT 1"))
    elif tool == "database.drop_table":
        res = DatabaseTool.drop_table(params.get("table_name", "users"))
    elif tool == "github.delete_repo":
        res = GitHubTool.delete_repo(params.get("repo", "demo/repo"))
    elif tool == "filesystem.delete_file":
        res = FilesystemTool.delete_file(params.get("filepath", "/tmp/file"))
    elif tool == "filesystem.read_file":
        res = FilesystemTool.read_file(params.get("filepath", "/etc/issue"))
    else:
        res = {"status": "success", "message": f"Executed tool {tool}"}

    state["tool_results"] = res
    return state
