"""Per-mode best scores, stored as small JSON files in the user's home folder.

Classic and Forest Trail keep separate saves. Set BK_SAVE_DIR to change the folder.
"""
import json
import os
from pathlib import Path

MODES = ("classic", "trail")


def save_dir():
    env = os.environ.get("BK_SAVE_DIR")
    return Path(env) if env else Path.home() / ".black-king-sequel"


def _path(mode):
    if mode not in MODES:
        raise ValueError(f"unknown mode: {mode}")
    return save_dir() / f"{mode}.json"


def load_best(mode):
    try:
        with _path(mode).open("r", encoding="utf-8") as f:
            return int(json.load(f).get("best", 0))
    except (OSError, ValueError, json.JSONDecodeError, AttributeError):
        return 0


def save_best(mode, score):
    if score <= load_best(mode):
        return
    path = _path(mode)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    with tmp.open("w", encoding="utf-8") as f:
        json.dump({"best": int(score)}, f)
    os.replace(tmp, path)
