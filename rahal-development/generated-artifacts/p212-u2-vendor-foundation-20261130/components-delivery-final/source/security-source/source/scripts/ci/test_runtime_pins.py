"""Expose the pure runtime-pin guard to existing tooling-test discovery."""
import importlib.util
from pathlib import Path


def load_tests(loader, tests, pattern):
    source = Path(__file__).resolve().parents[2] / "scripts/p212/runtime-pins.test.py"
    spec = importlib.util.spec_from_file_location("runtime_pin_source_regression", source)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return loader.loadTestsFromModule(module)
