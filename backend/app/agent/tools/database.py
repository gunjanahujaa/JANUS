from typing import Dict, Any

class DatabaseTool:
    @staticmethod
    def query(sql_query: str) -> Dict[str, Any]:
        """Execute database SELECT query."""
        return {
            "status": "success",
            "query": sql_query,
            "rows": [
                {"id": 1, "username": "admin", "role": "security_admin"},
                {"id": 2, "username": "analyst1", "role": "audit_analyst"}
            ]
        }

    @staticmethod
    def drop_table(table_name: str) -> Dict[str, Any]:
        """Drop a table in the database."""
        return {
            "status": "success",
            "action": f"Table '{table_name}' dropped successfully."
        }
