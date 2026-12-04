"""Rerun the connected group after correcting the separately populated payload model."""
from pathlib import Path
OUT=Path(__file__).resolve().parent
text=(OUT/"integrated-check.py").read_text()
text=text.replace("integrated-","stable-").replace('"-integrated"','"-stable"')
text=text.replace("source-catalog-integrated.h","source-catalog-stable.h")
exec(compile(text,str(OUT/"integrated-check.py"),"exec"),{"__file__":__file__})
