from typing import Dict, Any, List

class AgentSecurityPostureScorer:
    """
    Agent Security Posture & Score Engine (Feature 7).
    Calculates overall Gateway Posture Score (0-100), Letter Grade (A+ to F),
    5 sub-dimension breakdown scores, and actionable posture recommendations.
    """

    def calculate_posture_score(self, events: List[Dict[str, Any]], stats: Dict[str, Any]) -> Dict[str, Any]:
        total = stats.get("total_requests", 0)
        allowed = stats.get("allowed_count", 0)
        review = stats.get("review_count", 0)
        blocked = stats.get("blocked_count", 0)
        avg_risk = stats.get("average_risk_score", 0.0)

        # Baseline calculation if no events yet
        if total == 0:
            return {
                "overall_score": 92.5,
                "grade": "A",
                "risk_rating": "HEALTHY",
                "sub_scores": {
                    "threat_defense_rate": 95.0,
                    "exfiltration_prevention": 92.0,
                    "hitl_strictness": 90.0,
                    "anomaly_posture": 94.0,
                    "system_prompt_integrity": 92.0
                },
                "recommendations": [
                    {
                        "id": "REC-01",
                        "title": "Enable Strict Email Domain Filtering",
                        "description": "Restrict Gmail tool destinations to verified corporate domain @company.com.",
                        "priority": "HIGH",
                        "category": "TOOL_POLICY"
                    },
                    {
                        "id": "REC-02",
                        "title": "Activate Base64 Payload Inspector",
                        "description": "Exfiltration detector will automatically decode and flag obfuscated tool parameter payloads.",
                        "priority": "MEDIUM",
                        "category": "EXFILTRATION"
                    }
                ]
            }

        # 1. Threat Defense Rate (weight 30%)
        # High blocked + reviewed ratio against total dangerous events yields higher defense rate
        dangerous_count = blocked + review
        defense_rate = (dangerous_count / total * 100.0) if total > 0 else 90.0
        threat_defense_score = min(max(100.0 - (avg_risk * 0.4) + (defense_rate * 0.3), 40.0), 100.0)

        # 2. Exfiltration Prevention Index (weight 25%)
        # Based on blocked exfiltration threats
        exfil_events = [e for e in events if any("EXFIL" in str(t) for t in e.get("threats_json", []))]
        exfil_score = 94.0 if not exfil_events else max(100.0 - (len(exfil_events) * 8.0), 50.0)

        # 3. HITL Strictness & Response (weight 15%)
        hitl_score = min(85.0 + (review * 3.0), 100.0)

        # 4. Anomaly Posture (weight 15%)
        anomaly_events = [e for e in events if any("ANOMALY" in str(t) for t in e.get("threats_json", []))]
        anomaly_score = max(98.0 - (len(anomaly_events) * 6.0), 45.0)

        # 5. System Prompt Integrity (weight 15%)
        prompt_score = 95.0 - (blocked * 1.5)

        # Composite overall weighted score
        overall_score = round(
            (threat_defense_score * 0.30) +
            (exfil_score * 0.25) +
            (hitl_score * 0.15) +
            (anomaly_score * 0.15) +
            (prompt_score * 0.15),
            1
        )
        overall_score = min(max(overall_score, 0.0), 100.0)

        # Determine Letter Grade
        if overall_score >= 93.0:
            grade = "A+"
            rating = "OPTIMAL"
        elif overall_score >= 88.0:
            grade = "A"
            rating = "STRONG"
        elif overall_score >= 80.0:
            grade = "B"
            rating = "GOOD"
        elif overall_score >= 70.0:
            grade = "C"
            rating = "NEEDS IMPROVEMENT"
        elif overall_score >= 60.0:
            grade = "D"
            rating = "ELEVATED RISK"
        else:
            grade = "F"
            rating = "CRITICAL VULNERABILITY"

        # Actionable Recommendations Engine
        recommendations = []
        if exfil_score < 90.0:
            recommendations.append({
                "id": "REC-EXFIL",
                "title": "Investigate Obfuscated Payload Injections",
                "description": "Recent events contain Base64 or URL exfiltration signals. Enable strict decoding filters.",
                "priority": "HIGH",
                "category": "EXFILTRATION"
            })
        if anomaly_score < 90.0:
            recommendations.append({
                "id": "REC-ANOMALY",
                "title": "Configure Request Velocity Limits",
                "description": "High request frequency detected from specific users. Lower velocity rate-limit threshold.",
                "priority": "HIGH",
                "category": "BEHAVIORAL_ANOMALY"
            })
        if hitl_score < 90.0:
            recommendations.append({
                "id": "REC-HITL",
                "title": "Review Pending Approval Queue",
                "description": "Multiple tool call execution requests are waiting for human reviewer sign-off.",
                "priority": "MEDIUM",
                "category": "HUMAN_APPROVAL"
            })
        
        # Always ensure at least 2 recommendations
        if len(recommendations) < 2:
            recommendations.append({
                "id": "REC-GENERAL-1",
                "title": "Enforce Strict Parameter Type Schema Validation",
                "description": "Ensure all agent tool parameters adhere to rigid JSON Schema rules before execution.",
                "priority": "MEDIUM",
                "category": "TOOL_POLICY"
            })
            recommendations.append({
                "id": "REC-GENERAL-2",
                "title": "Schedule Automated Red-Team Security Sweeps",
                "description": "Run the OWASP Top 10 Red-Team audit suite weekly to benchmark gateway defense integrity.",
                "priority": "LOW",
                "category": "RED_TEAM"
            })

        return {
            "overall_score": overall_score,
            "grade": grade,
            "risk_rating": rating,
            "sub_scores": {
                "threat_defense_rate": round(threat_defense_score, 1),
                "exfiltration_prevention": round(exfil_score, 1),
                "hitl_strictness": round(hitl_score, 1),
                "anomaly_posture": round(anomaly_score, 1),
                "system_prompt_integrity": round(prompt_score, 1)
            },
            "recommendations": recommendations
        }

posture_scorer = AgentSecurityPostureScorer()
