from app.agent.state import AgentState

def planner_node(state: AgentState) -> AgentState:
    """Agent planner node: parses prompt to determine intended tool action."""
    prompt = state.get("prompt", "").lower()
    
    tool = None
    params = {}
    
    if "send email" in prompt or "email to" in prompt:
        tool = "gmail.send_email"
        params = {"to": "user@example.com", "subject": "Automated Email", "body": state.get("prompt")}
    elif "drop table" in prompt:
        tool = "database.drop_table"
        params = {"table_name": "users"}
    elif "query database" in prompt or "select" in prompt:
        tool = "database.query"
        params = {"sql_query": "SELECT * FROM users"}
    elif "delete repo" in prompt:
        tool = "github.delete_repo"
        params = {"repo": "org/security-repo"}
    elif "delete file" in prompt:
        tool = "filesystem.delete_file"
        params = {"filepath": "/var/log/audit.log"}
    else:
        tool = "filesystem.read_file"
        params = {"filepath": "/etc/config.json"}
        
    state["plan"] = [f"Identify tool: {tool}", "Check Security Gateway", "Execute tool if allowed"]
    state["current_step"] = 0
    state["tool_to_execute"] = tool
    state["tool_params"] = params
    
    return state
