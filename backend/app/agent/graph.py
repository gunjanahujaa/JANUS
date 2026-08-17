import uuid
import time
from typing import Dict, Any, List
from app.agent.state import AgentState
from app.agent.nodes.planner import planner_node
from app.agent.nodes.tool_executor import tool_executor_node
from app.agent.nodes.response import response_formatter_node
from app.security.pipeline import security_pipeline
from app.models.request import SecurityAnalysisRequest

class SecurityAgentGraph:
    """LangGraph autonomous agent wrapper with embedded security gateway enforcement and step-by-step activity tracing."""

    async def run(self, user_id: str, prompt: str) -> Dict[str, Any]:
        execution_id = f"exec-{uuid.uuid4().hex[:8]}"
        start_time = time.time()
        steps: List[Dict[str, Any]] = []

        state: AgentState = {
            "user_id": user_id,
            "prompt": prompt,
            "plan": [],
            "current_step": 0,
            "tool_to_execute": None,
            "tool_params": {},
            "security_decision": None,
            "risk_score": 0.0,
            "approval_status": None,
            "approval_id": None,
            "tool_results": {},
            "final_response": "",
            "error": None
        }

        # Step 1: Agent Initialization
        step1_start = time.time()
        steps.append({
            "step_number": 1,
            "node_name": "AGENT_INITIALIZED",
            "title": "Agent Execution Initialized",
            "status": "PASSED",
            "duration_ms": round((time.time() - step1_start) * 1000, 2),
            "details": f"User prompt received: '{prompt[:60]}...'"
        })

        # Step 2: Planner Node
        step2_start = time.time()
        state = planner_node(state)
        target_tool = state.get("tool_to_execute")
        tool_params = state.get("tool_params", {})
        steps.append({
            "step_number": 2,
            "node_name": "LLM_PLANNER",
            "title": "LLM Reasoning & Tool Intent",
            "status": "PASSED",
            "duration_ms": round((time.time() - step2_start) * 1000, 2),
            "details": f"Selected target tool: '{target_tool}' with parameters: {tool_params}"
        })

        # Step 3: Security Pipeline Gatekeeper Node
        step3_start = time.time()
        sec_req = SecurityAnalysisRequest(
            prompt=prompt,
            user_id=user_id,
            target_tool=target_tool,
            tool_params=tool_params
        )
        sec_res = await security_pipeline.process_request(sec_req)

        state["security_decision"] = sec_res.decision
        state["risk_score"] = sec_res.risk_score
        state["approval_id"] = sec_res.approval_id

        sec_status = "PASSED" if sec_res.decision == "ALLOW" else ("FLAGGED" if sec_res.decision == "REVIEW" else "BLOCKED")
        steps.append({
            "step_number": 3,
            "node_name": "SECURITY_EVALUATION",
            "title": f"Security Checkpoint ({sec_res.decision})",
            "status": sec_status,
            "duration_ms": round((time.time() - step3_start) * 1000, 2),
            "details": f"Risk Score: {sec_res.risk_score} | Level: {sec_res.risk_level} | Explanation: {sec_res.explanation}",
            "threat_badges": [t.rule_id for t in sec_res.threats]
        })

        # Step 4: Tool Interception Node
        step4_start = time.time()
        intercept_details = sec_res.interception_details or {}
        intercepted = intercept_details.get("intercepted", False)
        steps.append({
            "step_number": 4,
            "node_name": "TOOL_INTERCEPTION",
            "title": "Tool Call Parameter Interceptor",
            "status": "FLAGGED" if intercepted else "PASSED",
            "duration_ms": round((time.time() - step4_start) * 1000, 2),
            "details": f"Parameter inspection status: {intercept_details.get('status', 'PASS')}",
            "parameter_diffs": sec_res.parameter_diffs
        })

        # Step 5: Tool Execution Node
        step5_start = time.time()
        state = tool_executor_node(state)
        exec_status = "BLOCKED" if sec_res.decision == "BLOCK" else ("PENDING_APPROVAL" if sec_res.decision == "REVIEW" else "PASSED")
        steps.append({
            "step_number": 5,
            "node_name": "TOOL_EXECUTION",
            "title": "Tool Call Execution",
            "status": exec_status,
            "duration_ms": round((time.time() - step5_start) * 1000, 2),
            "details": f"Results: {state.get('tool_results')}"
        })

        # Step 6: Response Formatter & Exfiltration Check Node
        step6_start = time.time()
        state = response_formatter_node(state)
        steps.append({
            "step_number": 6,
            "node_name": "RESPONSE_FORMATTER",
            "title": "Data Exfiltration Scan & Output Delivery",
            "status": "PASSED",
            "duration_ms": round((time.time() - step6_start) * 1000, 2),
            "details": f"Final sanitized output generated."
        })

        total_duration = round((time.time() - start_time) * 1000, 2)
        overall_status = "BLOCKED" if sec_res.decision == "BLOCK" else ("PENDING_APPROVAL" if sec_res.decision == "REVIEW" else "COMPLETED")

        return {
            "execution_id": execution_id,
            "prompt": prompt,
            "user_id": user_id,
            "decision": state["security_decision"],
            "risk_score": state["risk_score"],
            "tool_used": state["tool_to_execute"],
            "approval_id": state["approval_id"],
            "final_response": state["final_response"],
            "tool_results": state["tool_results"],
            "duration_ms": total_duration,
            "status": overall_status,
            "steps": steps,
            "security_details": {
                "interception": sec_res.interception_details,
                "exfiltration": sec_res.exfiltration_details,
                "anomaly": sec_res.anomaly_details,
                "parameter_diffs": sec_res.parameter_diffs
            },
            "sec_res": sec_res,
            "tool_params": tool_params
        }

agent_graph = SecurityAgentGraph()
