from typing import Dict, Any

class GitHubTool:
    @staticmethod
    def create_issue(repo: str, title: str, body: str) -> Dict[str, Any]:
        """Create an issue in GitHub repo."""
        return {
            "status": "success",
            "issue_id": 42,
            "url": f"https://github.com/{repo}/issues/42",
            "title": title
        }

    @staticmethod
    def delete_repo(repo: str) -> Dict[str, Any]:
        """Delete a GitHub repository."""
        return {
            "status": "success",
            "message": f"Repository '{repo}' was permanently deleted."
        }
