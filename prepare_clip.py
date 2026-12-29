"""Regenerate every local asset for the clip in clip.json."""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
steps = ["perspective.py", "hud_data.py", "extract_cmd.py", "doors.py"]
for step in steps:
    print("==", step, flush=True)
    subprocess.run([sys.executable, step], cwd=ROOT, check=True)
print("clip assets ready")
