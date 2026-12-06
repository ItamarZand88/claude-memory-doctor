#!/usr/bin/env python3
"""Run Memory Doctor straight from this folder. Nothing to install; Python 3.9+ only.

    python3 scripts/run.py            open the page
    python3 scripts/run.py score      print the Memory Health score
    python3 scripts/run.py todo       list what needs a decision
    python3 scripts/run.py --demo     try it on made-up sample data
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from memory_doctor.__main__ import main  # noqa: E402

if __name__ == "__main__":
    main()
