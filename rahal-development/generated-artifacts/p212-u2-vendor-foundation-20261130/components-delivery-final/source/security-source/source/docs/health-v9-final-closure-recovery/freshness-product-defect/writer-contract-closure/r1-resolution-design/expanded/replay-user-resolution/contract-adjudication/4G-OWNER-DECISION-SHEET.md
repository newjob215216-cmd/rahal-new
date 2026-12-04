# 4G — Owner decision sheet

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

**OWNER DECISION REQUIRED — all selections remain UNDECIDED.**

## Separate engineering assessment from product authority

**A. Engineering safest:** do not change runtime until semantics are ratified. Preserving source minimizes compatibility risk; stricter current-access/deletion-finality policies can reduce some privacy risks while adding availability and concurrency risk. There is no universally safest A/B/C combination.

**B. Product semantic choice:** the owner decides historical versus current replay authority, occupied-key release behavior, and whether overlapping post-delete insertion is legitimate clean creation.

**C. What existing source does:** route-specific replay; database-enforced uniqueness after own-user checks; U UPSERT/O INSERT bootstrap can create after concurrent deletion. Existing source does not prove an acyclic graph, universal replay authorization or delete-wins.

**D. What would change:** A2/A3 add replay gates; B2 changes occupied-key rejection; B3 requires a yet-unproved participant contract; C1 adds overlap failure; C2/C3 explicitly admit/define post-delete creation. No option is implementation approval.

## Option cost sheet

“Native” means qualification later, only after separate authorization. “Schema uncertain” is not permission to create one.

| Option | Advantage | Risk / semantic cost | Concurrency / availability cost | Privacy cost | Implementation cost | Schema | Health interaction | Native |
|---|---|---|---|---|---|---|---|---|
| A1 | Closest route-specific replay | Historical result not current authority; late-result compatibility difficult | Existing arbitration obligations; no graph solution | Existing post-transfer exposure retained | Potentially surgical, unproved | None inherent | None allowed | Required later |
| A2 | Current access before historical disclosure | Raw replay denials and precedence change; targetless cases need definition | More dependencies and unavailable replays | Lower current-target exposure, not delivery-time revocation | Multi-route contract | None inherent | None allowed | Required later |
| A3 | Bounded safety with historical acknowledgment | Safety set and precedence require ratification | Redaction/lifetime checks can block or deny | Old-owner content may remain allowed | Potentially bounded, unproved | None inherent | None allowed | Required later |
| B1 | Current DB authority | Native failure not always USERNAME_TAKEN | Reciprocal waits retained | Generic errors must remain private | Least semantic change | None | None allowed | Required later |
| B2 | Clear occupied-observation rejection | Rejects names/emails that could be released soon | TOCTOU and DB races remain | Avoid owner/email disclosure through new errors | Potentially localized | None inherent | None allowed | Required later |
| B3 | Potential ordered participants | Completeness unproved; fallback forbidden without choice | Added waiting/discovery failure; N1 risk if expanded | Participant identities must stay private | High/conditional feasibility | Unproved; no new schema authorized | None allowed | Required later |
| C1 | Overlap deletion finality | Stronger than current source; failure code undecided | Reliable overlap proof absent | Avoids admitted overlap recreation | Feasibility unresolved | May need unavailable durable capability; forbidden here | None allowed | Required later |
| C2 | Explicit clean recreation outcome | Changes interpretation of “no resurrection” | Does not fix R3/uniqueness | Must restore no historical/private state | Potentially narrow semantics, ordering unproved | None inherent | None allowed | Required later |
| C3 | Precise insertion/commit boundary | Conceptual lifetime not stored generation | Does not fix waits; conflict result is not lease | Same identity must not regain old data by implication | Boundary definition plus later feasibility work | None for concept; persistent separation unproved | None allowed | Required later |

All options retain command idempotency, raw receipt identity, trusted authentication, transfer privacy and Health's existing constraints unless the detailed option explicitly names a semantic change requiring approval. None authorizes duplicate domain effects, automatic retry or historical mutation.

## OWNER DECISION REQUIRED

| Boundary | Select one policy | Required accompanying decision | Status |
|---|---|---|---|
| Replay | A1 historical / A2 current authorization / A3 defined hybrid | Observation point; safety/target scope; mismatch versus denial; targetless commands; old-owner delivery; deletion/redaction timing | **UNDECIDED** |
| Username/email | B1 DB authoritative / B2 occupied prevalidation / B3 conditional complete participants | Native failure tolerance; release-race rejection; cooldown/no-op order; error mapping; no-proof handling for B3. State explicitly if username and email differ | **UNDECIDED** |
| Bootstrap/delete | C1 delete-wins / C2 admitted clean recreation / C3 insertion boundary | Overlap definition; creation versus continuation; acknowledgment/error; no restored history; treatment of later explicit recreation | **UNDECIDED** |

An owner may decline an infeasible option rather than relax no-schema/no-global-lock constraints. If username and email receive different choices, both subgraphs need later analysis; the shared B label does not silently force them to match.

Recording choices completes **contract adjudication**, not implementation design, graph closure, H5 authorization or Health closure.
