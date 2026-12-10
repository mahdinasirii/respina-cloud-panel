import os
from pathlib import Path


def secret(name, default=""):
    path = os.environ.get(f"{name}_FILE")
    if path:
        value = Path(path).read_text(encoding="utf-8").rstrip("\r\n")
        if not value:
            raise ValueError(f"{name}_FILE is empty")
        return value
    return os.environ.get(name, default)
