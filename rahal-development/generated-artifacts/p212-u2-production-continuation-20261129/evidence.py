"""Continuation capture; read-only repository inspection."""
from pathlib import Path
import runpy
import sys
OUT = Path(__file__).resolve().parent
tools = runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
tools["capture"].__globals__.update(
    OUT=OUT,
    DIRECTIVE="attached_assets/Pasted--RAHAL-P2-12-U2-Production-Integration-Continuation-Con_1795949857356.txt",
)
tools["capture"](sys.argv[1])
