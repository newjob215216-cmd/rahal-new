# Runtime pin source reconciliation evidence

Start with REPORT.md. This is source-only evidence, not qualification.

* complete-source.diff: full unified diff, including all new files.
* source/: complete content of all 27 changed/added files.
* before-images/: original bytes (additional preserved context included).
* changed-file-inventory.csv/json: exact before/after source SHA-256.
* 70-reference-classification.md/csv/json: every prior executable reference.
* support-reference-classification.md and *-complete.json: all support references.
* literal-only-change-proof.json: every existing-file edit is a pin literal only.
* command-receipts.json, raw *.stdout/*.stderr, typescript-diagnostics.json:
  focused verification, not application/native execution.
* before/final manifests, identities, Git/index snapshots and preservation.json:
  baseline identity and protected-path comparisons.
* intermediate-attempt1/after-* and failed-attempts/: rejected indentation
  delta and packaging failure, preserved separately from final delivery.
* prior-archive-preservation.json: immutable prior evidence verification.

No Git history or remote state was changed; no native build or qualification ran.
