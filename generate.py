#!/usr/bin/env python3
# README Generator: JSON -> Jinja2 -> README.md
# Copyright (C) 2026 Muhammad Zaini
# SPDX-License-Identifier: GPL-3.0-or-later
"""Render a README.md from a JSON data file using templates/readme.md.j2."""
import argparse
import json
import re
from pathlib import Path

from jinja2 import Environment, FileSystemLoader

ROOT = Path(__file__).resolve().parent

# Keep in sync with DEFAULT_THEME in app.js
DEFAULT_THEME = {
    "accent": "#fed001",
    "dark": "#2d2d2d",
    "badge_style": "for-the-badge",
}


def tidy(text: str) -> str:
    """Collapse blank-line runs outside code fences. Keep in sync with tidy() in app.js."""
    parts = text.split("```")
    for i in range(0, len(parts), 2):
        parts[i] = re.sub(r"[ \t]+\n", "\n", parts[i])
        parts[i] = re.sub(r"\n{3,}", "\n\n", parts[i])
    return "```".join(parts).strip() + "\n"


def render(data: dict) -> str:
    env = Environment(
        loader=FileSystemLoader(ROOT / "templates"),
        autoescape=False,
        keep_trailing_newline=True,
    )
    theme = {**DEFAULT_THEME, **(data.get("theme") or {})}
    template = env.get_template("readme.md.j2")
    return tidy(template.render(sections=data.get("sections", []), theme=theme))


def main() -> None:
    ap = argparse.ArgumentParser(description="Generate a README.md from JSON.")
    ap.add_argument("data", type=Path, help="path to the JSON data file")
    ap.add_argument("-o", "--output", type=Path, help="output path (default: output/<name>.md)")
    ap.add_argument("--stdout", action="store_true", help="print instead of writing a file")
    args = ap.parse_args()

    data = json.loads(args.data.read_text(encoding="utf-8"))
    md = render(data)
    if args.stdout:
        print(md, end="")
        return
    out = args.output or ROOT / "output" / f"{args.data.stem}.md"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(md, encoding="utf-8")
    print(f"Wrote {out}")


if __name__ == "__main__":
    main()
