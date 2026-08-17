import hashlib
import re

def sanitize_input_text(text: str) -> str:
    """Basic input cleaning to sanitize invisible control characters while preserving text."""
    if not text:
        return ""
    # Strip null bytes and non-printable characters except standard whitespace
    cleaned = re.sub(r'[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]', '', text)
    return cleaned.strip()

def hash_payload(payload: str) -> str:
    """Generate SHA256 fingerprint for audit deduplication and logging."""
    return hashlib.sha256(payload.encode('utf-8')).hexdigest()
