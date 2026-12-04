# Original discovery attempt — preserved limitation

The first combined `recover.py baseline && recover.py scan` command was stopped
by the shell tool after its 300-second timeout. Baseline creation completed:
4,760 source files and 124 prior review artifacts were hash-bound. The scan did
not finish or write its final indexes. Its absence is not negative evidence.

The original command, timeout and captured baseline appeared in this session's
shell-tool result; this document is a transcription, not an invented raw log.
The Python alternation-based full-tree content search was too expensive for
the bound. A separately recorded attempt uses fixed-string ripgrep on each
deduplicated text input. It does not run tests, source, SQLite or providers.
No already-successful test batch is being repeated.
