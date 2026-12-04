# Read-only discovery correction

An initial read looked for `scripts/ci/tests`, which does not exist. No file was
created there. The actual maintained discovery command was read directly from
`scripts/ci/commands.json`: `unittest discover -s scripts/ci -p test_*.py`.

The new adapter uses that existing path. This was a read-only file-location
miss, not a failed test, native build, runtime launch or qualification result.
