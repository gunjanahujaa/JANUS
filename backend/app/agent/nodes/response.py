from app.agent.state import AgentState

def response_formatter_node(state: AgentState) -> AgentState:
    """Formats final response output based on tool execution results."""
    error = state.get("error")
    decision = state.get("security_decision")
    results = state.get("tool_results", {})
    
    if error:
        state["final_response"] = f"[BLOCKED] Agent Request Stopped: {error} (Decision: {decision})"
    else:
        state["final_response"] = f"[SUCCESS] Task Successfully Completed. Execution Output: {results.get('message', results)}"
        
    return state
