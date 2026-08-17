from typing import Dict, Any

class GmailTool:
    @staticmethod
    def send_email(to: str, subject: str, body: str) -> Dict[str, Any]:
        """Send email via Gmail API simulator."""
        return {
            "status": "success",
            "message": f"Email successfully sent to {to}",
            "details": {"subject": subject, "recipient": to}
        }

    @staticmethod
    def read_inbox(limit: int = 5) -> Dict[str, Any]:
        """Fetch recent inbox messages."""
        return {
            "status": "success",
            "messages": [
                {"id": "msg_101", "from": "security@corp.com", "subject": "System Maintenance Notice"},
                {"id": "msg_102", "from": "support@service.io", "subject": "API Access Granted"}
            ]
        }
