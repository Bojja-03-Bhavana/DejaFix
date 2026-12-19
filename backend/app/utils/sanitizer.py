"""Utilities for masking secrets and sensitive credentials before persistence or memory storage."""

import re
from typing import Any, Dict, List


_SECRET_PATTERNS = [
    # Bearer / Authorization headers
    (re.compile(r"(Bearer\s+)[A-Za-z0-9\-._~+/]+=*", re.IGNORECASE), r"\1[REDACTED_TOKEN]"),
    # Provider prefixes (Groq, Hindsight, OpenAI, Stripe, GitHub, AWS)
    (re.compile(r"\b(gsk_[A-Za-z0-9]{10,})\b"), "[REDACTED_GROQ_KEY]"),
    (re.compile(r"\b(hsk_[A-Za-z0-9_\-]{10,}|hs_[A-Za-z0-9_\-]{10,})\b"), "[REDACTED_HINDSIGHT_KEY]"),
    (re.compile(r"\b(sk-[A-Za-z0-9_\-]{16,})\b"), "[REDACTED_API_KEY]"),
    (re.compile(r"\b(ghp_[A-Za-z0-9]{20,}|gho_[A-Za-z0-9]{20,})\b"), "[REDACTED_GITHUB_TOKEN]"),
    (re.compile(r"\b(AKIA[0-9A-Z]{16})\b"), "[REDACTED_AWS_KEY]"),
    # Connection strings with user:password@host
    (re.compile(r"([a-zA-Z][a-zA-Z0-9+.-]*://[^:\s/@]+:)([^@\s]+)(@)"), r"\1[REDACTED_PASSWORD]\3"),
    # Key-value assignments like password=..., api_key: ..., token=...
    (
        re.compile(
            r"((?:password|passwd|pwd|secret|api_key|apikey|access_token|refresh_token|auth_token|private_key)\s*[:=]\s*['\"]?)([^\s'\",;}{]+)",
            re.IGNORECASE,
        ),
        r"\1[REDACTED]",
    ),
]


def mask_secrets(text: str) -> str:
    """Mask API keys, tokens, passwords, and database credentials in text."""
    if not text:
        return text
    masked = text
    for pattern, replacement in _SECRET_PATTERNS:
        masked = pattern.sub(replacement, masked)
    return masked


def mask_list(items: List[str]) -> List[str]:
    """Mask secrets across a list of strings."""
    return [mask_secrets(item) for item in items]


def mask_dict(data: Dict[str, Any]) -> Dict[str, Any]:
    """Recursively mask string values inside a dictionary."""
    result: Dict[str, Any] = {}
    for key, value in data.items():
        if isinstance(value, str):
            result[key] = mask_secrets(value)
        elif isinstance(value, list):
            result[key] = [mask_secrets(v) if isinstance(v, str) else v for v in value]
        elif isinstance(value, dict):
            result[key] = mask_dict(value)
        else:
            result[key] = value
    return result
