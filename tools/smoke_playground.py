"""Run the online browser checks for all six distinct park games."""
from pathlib import Path
import subprocess

ROOT=Path(__file__).resolve().parents[1]
raise SystemExit(subprocess.run(['node',str(ROOT/'tools'/'smoke_park_games.mjs')],cwd=ROOT).returncode)
