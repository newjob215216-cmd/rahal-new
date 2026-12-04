# RAHAL product experience and differentiation

**DESIGN DOCUMENT ONLY — proposed experience for review, not implementation authorization.**

## Scope, evidence and preservation

The supplied attachment contains a mission and sections 1–34. This document follows that material, including the motorcycle-memory concepts, experience requirements and final blueprint A–V. Its first five sections address the supplied opening requirements rather than inventing additional scope.

Accepted design input: [product foundation and future architecture, lines 3–13, 53–132, 239–307, 476–588](rahal-product-foundation-and-future-architecture.md#L3). Its proposals remain **DOCUMENTED, NOT IMPLEMENTED**. This document adds the product-experience layer rather than reopening the architecture audit. **IMPLEMENTED IN SOURCE** means inspected code exists, not deployed, complete or runtime-validated. Everything recommended here is **PROPOSED / DISCUSSION_REQUIRED**; qualified mechanical, privacy, legal and provider approvals remain **EXTERNAL_DEPENDENCY**.

Preserve A01 and its six accepted repairs **TR01, OC01, PC01, PC02, PC03, FINAL-01**, at their accepted documentary scope. **C33 acceptance PENDING; global U17 PARTIAL; F1 OPEN; existing 47 Health oracles unchanged; AUTHZ: NO.** See [A01 closure lines 3–13](health-v2-d03-f1-a01-final-closure-reconciliation.md#L3) and [C33 reconciliation lines 3–23](health-v2-d03-c33-broader-u17-reconciliation.md#L3). No Health V2 implementation, definitions, wear formulas, parameters, authority decisions, evidence acquisition or engineering changes are proposed as immediate work. Existing task statuses are not changed.

Baseline source pin: HEAD `1deea004170d13dc86522bb91caa07cd8ae552b4`; ordered tracked-file SHA-256 manifest digest `dbe9b0bd9fc38d63140c19e65b231f6896dd7496ceb3c82b8943b73315f50a99`. Initial tracked working tree was clean. Line citations refer to that source baseline. Read-only delegation was attempted through the documented skill, but `subagent` was unavailable; exploration was performed directly, **not independently reviewed**. Public research used the web-search skill, separately from Health authority. No runtime, tests, workflows, screenshots, code/schema/API/service/migration/UI changes, dependency installation, secrets, social/location implementation or task callbacks belong to this deliverable.

## 1. Experience audit matrix

The current product has meaningful motorcycle foundations. The main experience gap is not a missing generic feed: it is continuity between an event, its qualified meaning, the relevant motorcycle and a later retrieval. The following source inventory is deliberately bounded.

| Pin | Actual source path and line range | Inspected boundary |
|---|---|---|
| E01 | [Home: artifacts/rahal/app/(tabs)/index.tsx:47–96,124–218](../artifacts/rahal/app/(tabs)/index.tsx#L47) | Loading, empty Garage, selected identity, shortcuts, Health score/unavailable/stale, next maintenance. “Ready to ride” is displayed status, not established safety. |
| E02 | [Navigation: artifacts/rahal/app/(tabs)/_layout.tsx:16–40,84–128](../artifacts/rahal/app/(tabs)/_layout.tsx#L16) | Home, Garage, Ride, Map, AI are existing tabs, not a future IA endorsement. |
| E03 | [Setup: artifacts/rahal/app/add-bike.tsx:130–143,184–234,329–448](../artifacts/rahal/app/add-bike.tsx#L184) | Configuration resolution and selection gate save; optional identity/service fields; retry, capacity failure and confirmation. |
| E04 | [Garage: artifacts/rahal/app/(tabs)/garage.tsx:44–125](../artifacts/rahal/app/(tabs)/garage.tsx#L44) | Selection and sync errors, loading and true-empty distinction, add-bike entry. |
| E05 | [Health cache: artifacts/rahal/context/HealthContext.tsx:80–151](../artifacts/rahal/context/HealthContext.tsx#L80) | Scoped cache adoption, 404 null, stale/error, network recalculation; not complete offline authority. |
| E06 | [Passport cache: artifacts/rahal/context/PassportContext.tsx:49–123](../artifacts/rahal/context/PassportContext.tsx#L49) | Cached preview/share metadata, identity fence, token sanitization; cached view cannot establish live grant validity. |
| E07 | [Sync: artifacts/rahal/lib/historySync.ts:137–194](../artifacts/rahal/lib/historySync.ts#L137) | Operation identity, revision, clear epoch, ride and maintenance sends; photo claim distinct from generic mutation. |
| E08 | [AI: artifacts/api-server/src/lib/aiGrounding.ts:96–162](../artifacts/api-server/src/lib/aiGrounding.ts#L96) | Retrieved manufacturer evidence and permitted context instructions; general guidance fallback exists. A prompt is not a hard mechanical eligibility gate. |
| E09 | [Disclosure: artifacts/api-server/src/routes/passport.ts:398–439](../artifacts/api-server/src/routes/passport.ts#L398) | Current owner/epoch, selected share settings, update/revoke; not proof all future trust UX exists. |
| E10 | [Billing: artifacts/api-server/src/routes/billing.ts:292–314](../artifacts/api-server/src/routes/billing.ts#L292) | Provider-verified transactions, restore and explicit pending/unavailable errors; not proof production provider readiness. |
| E11 | [Transfer privacy: artifacts/api-server/src/routes/ownership.ts:485–552](../artifacts/api-server/src/routes/ownership.ts#L485) | Redacted component history/private fields, ownership epoch change, credential revocation; historical replay may become limited. |
| E12 | [Components: artifacts/api-server/src/routes/components.ts:420–465](../artifacts/api-server/src/routes/components.ts#L420) | Owner-locked staged component, exact configuration, profile version, evidence links and transition; no automatic physical verification. |
| E13 | [Locales: artifacts/rahal/localization/index.ts:9–24](../artifacts/rahal/localization/index.ts#L9) | English, Arabic, Saudi Arabic and Turkish declarations/normalization; not proof complete translations. |
| E14 | [Brand: artifacts/rahal/constants/colors.ts:41–70](../artifacts/rahal/constants/colors.ts#L41) | Charcoal and neon-red named accent; semantic success green is not the brand direction. |
| E15 | [Ride: artifacts/rahal/app/(tabs)/ride.tsx:79–130,524–532](../artifacts/rahal/app/(tabs)/ride.tsx#L79) | Selected-bike/account context and recording eligibility; no social capability inferred. |

For broader areas not exhaustively re-read, the accepted foundation’s [inventory lines 19–41](rahal-product-foundation-and-future-architecture.md#L19) is **secondary documentary evidence**, not a new runtime finding: I09 maintenance, I10 V9 Health, I12 OCR, I14 sale, I18 map/operational ride notification, I19 deletion. This distinction avoids turning earlier proposals into shipped claims.

| Area / question | Action and durable value / dependencies | Does well in source or prior inventory | Fragmentation, rider confusion and trust risk | Generic behavior → distinctly RAHAL opportunity |
|---|---|---|---|---|
| Home — which bike, how is it? | Open bike/actions; retrieve status; selection, cache, applicable schedule | E01 binds key actions to selected bike | Ready label versus limited Health; no demonstrated coherent change explanation | Score card → dated, source-linked motorcycle situation |
| Garage/selection — what do I manage? | Select/add; enduring private identity; account/access | E03–04 distinguish empty/loading/error | Cross-bike context can be lost; capacity is not ownership | Item grid → clearly private stewardship and explicit bike switching |
| Identity/setup — which exact motorcycle? | Resolve catalog; stable configuration reference; exact candidate | E03 does not save arbitrary guessed configuration | Catalog missing can feel like “my bike does not exist”; photo is not authenticity | Form completion → “known reference, unknown actual setup” |
| History — what happened? | Record/correct/retrieve; chronology; event dates and provenance | E07 and foundation I12/I16 show sync/evidence foundations | Pending versus saved, effective versus entered date can blur | Activity list → correction-aware motorcycle memory |
| Maintenance — what did the workshop do? | Record/plan; retrievable service; applicable schedule and claims | E01 next item; foundation I09 completion model | Saved configuration versus request-context gap remains; completion is not condition | Due list → exact-bike work context with recoverable evidence |
| Components — what is installed? | Document/replace; installation lineage; slot, profile, generation | E12 has lifecycle foundation | Staged ≠ installed; new tire must not inherit old tire condition | Parts list → current setup plus prior installations |
| Health — why this result? | Inspect reasons; dated understanding; authorized inputs/version | E01/E05; foundation I10 current V9 | Score can obscure unknown coverage; V9 must not be called approved V2 | Gauge → explainable bounded result, no safety guarantee |
| Passport — what can I show? | Preview/share/revoke; reusable disclosure; audience/grant | E06/E09 selective settings and epoch checks | Cached preview versus valid public share; PDF/signing not assumed | Export → deliberate permissioned motorcycle account |
| Sale/disclosure — what can a buyer understand? | Share permitted chronology; buyer understanding; current authority | Foundation I14 existing sale credentials | No disclosed damage ≠ accident-free; prior owner privacy | Listing → facts, gaps, expiry without marketplace expansion |
| Ride — what happened on the road? | Record/review; private journey memory; bike and trace consent | E15 scoped bike context | Telemetry ≠ wear truth; riding is not permission to publish | Fitness-like stats → bike-linked useful ride record |
| Map — where is useful? | Search place/route; saved utility; provider/source/freshness | Foundation I18 existing map/provider foundations | Map exists, but hotspots/friend presence not established | Generic pins → purpose-bound workshop/route discovery |
| AI — help me understand | Explain/navigate; comprehension, not new facts; permitted references | E08 grounding and structured references | General fallback can sound motorcycle-specific or authoritative | Chat tab → optional explanation beside factual records |
| Notifications — should this interrupt me? | Operational ride visibility already documented; future reminders conditional | Foundation I18 distinguishes OS operational notice | Operational notice is not an engagement platform | Push campaigns → consented event notice with expiry |
| Localization — can I understand it? | Choose locale; accessible comprehension; source units/context | E13 declared locales | Hard-coded KM in E01; translation does not change applicability | Translated labels → preserved meaning, dates, units and RTL |
| Offline — what is actually saved? | Read cache/queue eligible writes; continuity; revision/identity | E05–07 provide real partial support | Pending, blocked, stale and current may be confused | Offline badge → explicit per-record state and recovery |
| Billing — what am I paying for? | Restore/manage capacity; convenience; verified entitlement | E10 pending/unavailable errors | Locked access could be mistaken for lost ownership or truth | Upsell → transparent capacity, no factual-truth boundary |
| Empty/loading/error/stale/confirmation — did that work? | Retry, resume or inspect; safe recovery; truthful command state | E01/E03–07 provide concrete distinct branches | A route or success alert does not establish end-to-end durability | Spinner/toast → bike-specific saved/pending/error explanation |
| Navigation — where next? | Move between bike and utility; retained context; selected identity | E02 five tabs; E01 contextual detail routes | AI/Map can compete with the motorcycle | Destination list → motorcycle context retained across utility |

## 2. Product experience model

**“The longer I own my motorcycle with RAHAL, the more useful its permitted, accurate record can become.”** This is conditional, not a retention or value guarantee. Time alone creates no knowledge. A three-month absence can yield a more useful record only if legitimate events were captured; otherwise the same record remains available with honest freshness.

Discovery → motorcycle setup → identity establishment → configuration understanding → component understanding → first documented event → first maintenance record → first useful eligible Health explanation → first ride → meaningful history timeline → first Passport → deeper understanding → optional future social/community/location utility.

This is a set of needs, not a mandatory funnel. A buyer may start at Passport; a long-term owner may enter old maintenance before recording a ride; a rider may never join a community. Each stage adds a reusable anchor: exact identity, dated installation, source-backed event, retrievable history or controlled disclosure. None requires daily opening, social identity, telemetry or a complete catalog. Unknowns are a useful first result, not failed onboarding.

## 3. Canonical value loop

**REAL MOTORCYCLE EVENT → RAHAL UNDERSTANDS THE CHANGE WITHIN EVIDENCE LIMITS → USER SEES WHY IT MATTERS → OPTIONAL ACTION → DURABLE VALUE → BETTER MOTORCYCLE RECORD → MORE USEFUL ELIGIBLE FUTURE OUTPUTS.**

“Understands” means qualified association and chronology, not AI inference promoted to truth. Pending events remain pending. All mechanics in this loop map to the benefit/eligibility/exit register in §9.

| Real event / what changed | What is known / not known | What the rider sees / optional action | Durable value / future improvement |
|---|---|---|---|
| Maintenance completed | Actor reports work/date/bike; physical completion and issuer authenticity may be unknown | “Service reported,” named work; review and attach evidence | Recoverable service episode; later applicable planning and Passport |
| Component replaced | Old/new installation relation when recorded; unknown fitment/condition stays unknown | Prior interval ended, new interval started; confirm effective date | No old-condition inheritance; later lifecycle interpretation |
| New tire installed | Tire identity/date/mileage if supplied; age/pressure/fitment not guessed | Current tire with scoped claims; add missing identifier only if useful | Generation-specific record; future qualified tire explanations |
| Mileage changed | Observation/source/time; authoritative odometer acceptance separate | New reading and conflict if any; correct or confirm through allowed process | Chronology anchor; eligible schedule context, not automatic wear |
| Ride recorded | Actual recorded segment, coverage gaps; unrecorded travel unknown | Private ride summary; review endpoints and bike association | Trip memory; future permissioned route summary |
| Observation added | Observer, method, scope; causal diagnosis unknown | Attributed observation; optional qualified inspection outside app | Searchable symptom history; future source navigation |
| Evidence attached | Bytes/reference and event association; authenticity/work proof unknown | “Attached document,” extraction separately labeled; review link | Evidence lineage; later scoped verification if legitimately available |
| Ownership transferred | Authorized transfer epoch; prior personal history not automatically disclosable | New private stewardship, old grants ended; preview permitted continuity | Stable bike identity with privacy boundary; future permitted history |
| Configuration clarified | Selected exact reference and source; installed deviations still separate | What was clarified and applicability limits; review affected context | Fewer identity ambiguities; future eligible catalog explanations |
| Passport improved | Named permitted sections changed; undisclosed sections unknown to recipient | Preview exact change/audience; share or do nothing | Reusable disclosure; faster later buyer/workshop understanding |
| Important history corrected | Supersession, actor, reason and effective date; deleted/private source may be unavailable | Corrected entry with earlier claim qualified; review downstream stale output | Honest chronology; future outputs stop relying on superseded claims |

## 4. Legitimate reasons to open

Classification is priority, not a push-notification schedule.

| Rider question | Class | Useful destination / condition |
|---|---|---|
| What is happening with my motorcycle? | CORE | Home with as-of, coverage and unknowns |
| What changed since last time? | CORE | Bounded factual changes, not every database update |
| What needs attention? | CORE | Core-eligible matter or honest no-known-action state |
| What have I done to it? | CORE | History with effective/recorded chronology |
| What parts are actually installed? | CORE | Current setup with report/verification distinction |
| What is documented and unknown? | CORE | Memory gaps, not completeness score |
| Why did Health change? | HIGH-VALUE | Comparable deterministic reasons; unavailable if not supportable |
| When did I last service this? | HIGH-VALUE | Most recent applicable, non-superseded event |
| What happened during that workshop visit? | HIGH-VALUE | Episode, work claims and permitted attachments |
| How complete is my history? | HIGH-VALUE | Named coverage/gaps for a chosen period, not universal percentage |
| What should I understand before changing a part? | CONTEXTUAL | Source-linked education; qualified fitment may be unavailable |
| What nearby is useful for this motorcycle? | CONTEXTUAL | Existing place discovery; consented region, no home inference |
| What did I do on my last ride? | CONTEXTUAL | Private ride record, coverage limits |
| What can I show a buyer? | HIGH-VALUE | Audience preview, deliberate disclosure |
| What do I know now versus six months ago? | HIGH-VALUE | Factual knowledge delta if comparable records exist |
| Are friends organizing a relevant ride? | FUTURE | Explicit coordination subscription, no Garage access |
| Have I kept my streak / beaten other owners? | NOT-WORTH-BUILDING | No corresponding motorcycle utility |

## 5. Motorcycle memory, not an activity feed

Memory preserves **identity; configuration; components; component generations; maintenance; mileage; observations; rides; modifications; evidence; ownership history where legitimately disclosed; Health snapshots; Passport state; meaningful gaps; corrections; uncertainty**. Each has motorcycle context, source/actor scope, effective date where known, recorded date, current versus historical status and visibility. These are conceptual requirements, not new schema fields now.

Human model: **Current setup** answers what is installed/reported now; **Motorcycle timeline** answers what happened; **Known / Unknown** explains limits. A snapshot does not erase the earlier record. A correction can change the best current account without pretending the wrong claim never existed. Unknown event dates are not sorted as precise dates. Owner-private attachments do not automatically survive transfer; lawful deletion can make replay impossible. “History remembers” is subject to lawful retention, not an immutable personal-data promise.

| Naming concept | Clarity | Trust | Usefulness | Distinctiveness / risk |
|---|---|---|---|---|
| Your motorcycle story | Warm, broad | Can imply narrative invention | Good introduction | Emotional but generic; avoid invented connective prose |
| What changed | Very direct | Strong with explicit baseline | Excellent returning summary | Common pattern; not full lifetime memory |
| Life of this bike | Human and long-term | Can imply complete lifetime knowledge | Good ownership framing | More memorable; qualify “documented” |
| Motorcycle timeline | Precise | Strong with gaps/corrections | Best canonical retrieval | Less novel, more understandable |
| Known / Unknown | Explicit limits | Strongest epistemic honesty | Best context panel | Distinctive behavior, slightly technical alone |
| Current setup | Concrete | Strong if installed versus reported visible | Best components entry | Narrow, not maintenance/ownership memory |
| Recent evolution | Ambiguous | May imply mechanical improvement | Limited change summary | Stylish but weak precision; do not lead with it |
| Documented journey | Qualified and human | Avoids completeness promise | Good long-term framing | Can be confused with ride-only history |

Qualified recommendation: **Motorcycle timeline** as the plain canonical concept, **What changed** as Home’s bounded entry, **Current setup** and **Known / Unknown** as complementary views. “The documented life of this bike” can be explanatory language, not another destination. Validate understanding in Arabic, Turkish and English before naming commitment; no UI rename now.

## 6. Home experience blueprint

Home is a **MOTORCYCLE COMMAND CENTER**, not social feed, analytics dashboard or AI chat. Answer these six questions in this order:

1. **WHICH MOTORCYCLE?** Stable identity, chosen nickname/photo, explicit switch and configuration uncertainty where material.
2. **HOW IS IT?** Existing eligible Health/status with as-of, coverage and unknowns; never a manufactured readiness guarantee.
3. **WHAT CHANGED?** One meaningful factual delta since the relevant view, linked to history; “no new recorded changes” is valid.
4. **WHAT MATTERS NOW?** One most relevant core-eligible matter, otherwise no invented task.
5. **WHAT CAN I DO?** One primary context action and up to two secondary shortcuts; record, inspect or clarify may be better than repair.
6. **WHAT IS INTERESTING OR USEFUL AROUND ME?** Optional, subordinate place/route/event utility only with region intent and valid data; manual region works without GPS.

Product density proposal: one identity summary, one status summary, at most **three total contextual items** across change/attention/documentation/discovery. A single event must not create three duplicate cards. Details, evidence, timelines and filters are one intentional disclosure deeper; never an expanding pile of charts. The six questions are an order of comprehension, not six compulsory modules or a pixel layout. Critical authorized facts remain findable even if a summary is dismissed. Mechanical priority comes from approved policy, not AI, sponsorship or recency alone.

| Home state | Required behavior / priority |
|---|---|
| First-time | Identity/add-bike invitation first; explain what will be saved; no sample motorcycle masquerading as the user’s |
| Returning | Restore selected bike safely; show meaningful delta and last-confirmed context, not a backlog of missed tasks |
| Data-poor | Honest “not enough information”; one useful gap action, no default healthy score |
| Data-rich | Preserve same bounded density; summarize related events, offer timeline/search deeper |
| Stale | Show as-of beside affected facts; do not display stale as newly calculated; refresh optional when available |
| Offline | Cached permitted record plus saved/pending distinction; no live verification or fabricated nearby activity |
| Uncertain | Name the material missing/conflicting input; clarification, not red alarm for every unknown |
| Multi-motorcycle | One selected context, persistent identity through actions; no blended Health or cross-bike completion |
| Loading / recoverable failure | Distinguish loading, failed refresh and true empty; retain valid cache with its status, explain retry without wiping the record |

## 7. Does “Today” exist?

**No standalone Today destination or daily content promise.** A restrained **“What matters now”** summary may exist inside Home under M01/M09. “Today” implies renewal even when nothing happened and can punish seasonal riders psychologically. Use factual temporal language instead.

Eligible triggers: committed relevant motorcycle change; applicable upcoming maintenance backed by authorized inputs; unresolved documentation opportunity in the user’s current task; saved recent ride; meaningful history correction; specifically requested nearby place or subscribed future event. Require motorcycle, source, effective/as-of time, permission, non-superseded state and useful next step. Verified event wording requires actual scoped verification.

Maximum three contextual items shared with Home, at most one primary next action and one optional documentation opportunity. No replenishment after dismissal, endless scroll, random tip, fake task, generic motivation, manufactured count or “come back tomorrow.” Expire resolved/replaced/revoked items; after a long absence summarize net meaningful changes, not every missed day. If no eligible trigger exists, omit the module or state “No new recorded changes”; that is success.

## 8. Motorcycle progression without a score

Progress means documentation, understanding and retrievability—not mechanical improvement from app use.

| Dimension | Legitimate visible change | Boundary |
|---|---|---|
| Identity clarity | Previously unknown exact reference resolved with source | No claim installed configuration is factory-original |
| Configuration understanding | Baseline separated from known modifications | Different is not automatically unsafe |
| Component documentation | Named installation interval instead of unidentified part | Upload does not establish condition |
| History coverage | A previously undocumented service episode recoverable | No claim all past events are known |
| Maintenance recovery | Search can return work/date/evidence | No assumption work occurred because an invoice exists |
| Evidence coverage | Particular claim has linked material and scoped status | More documents ≠ more truth |
| Fewer unknowns | A named uncertainty resolved; conflicts can also emerge | Unknowns may legitimately increase after correction |
| Passport clarity | Recipient can distinguish disclosed facts and gaps | Disclosure breadth is optional, not a completion target |

Show plain named changes, not a universal completion percentage. If a local checklist exists, its user-chosen scope and optional items are explicit and stopping is legitimate. No XP, open/upload points, streaks, meaningless badges, public ranking, owner score or automatic Health uplift.

## 9. Behavioral science and ethical mechanic register

### Research support and limits

Public sources were searched and fetched on **2026-09-30** during this documentary review. These are not Health authority sources. Evidence strength differs: theoretical synthesis, experimental meta-analysis, expert heuristics and regulatory guidance cannot be flattened into “science proves retention.”

| Research pin | Verified source / support | Limits |
|---|---|---|
| R1 | Deci & Ryan (2008), [Self-Determination Theory](https://selfdeterminationtheory.org/wp-content/uploads/2014/04/2008_DeciRyan_CanPsych.pdf), fetched primary synthesis: autonomy, competence, relatedness and autonomous versus controlled motivation | Broad motivation theory/research; not RAHAL or motorcycle retention evidence |
| R2 | Loewenstein (1994), [Psychology of Curiosity](https://www.cmu.edu/dietrich/sds/docs/loewenstein/PsychofCuriosity.pdf), fetched review: perceived knowledge gaps can evoke curiosity | PDF extraction contains artifacts; use broad thesis only, not extracted quotations or precise effects; curiosity is not permission to hide truth |
| R3 | Harkin et al. (2016; online 2015), [progress-monitoring meta-analysis](https://www.apa.org/pubs/journals/releases/bul-bul0000025.pdf), fetched: 138 randomized studies, 19,951 participants; average goal-attainment effect reported as d=0.40 | Chosen goals in studied settings, not automatic retention or motorcycle safety; public reporting findings do not justify forced sharing |
| R4 | Oyserman (2009), [identity-based motivation](https://myscp.onlinelibrary.wiley.com/doi/10.1016/j.jcps.2009.05.008), fetched publisher abstract: identity meanings and action-readiness are context-sensitive | Abstract/theory scope; outcomes may be beneficial or harmful; not evidence for owner superiority labels |
| R5 | Pierce, Kostova & Dirks (2003), [psychological ownership](https://journals.sagepub.com/doi/abs/10.1037/1089-2680.7.1.84), fetched publisher abstract: material/immaterial ownership feelings, proposed motives and positive/negative consequences | Conceptual examination, not causal proof that accumulating records improves retention; psychological ownership is not legal ownership |
| R6 | Kahneman & Tversky (1979), [Prospect Theory](https://web.mit.edu/curhan/www/docs/Articles/15341_Readings/Behavioral_Decision_Theory/Kahneman_Tversky_1979_Prospect_theory.pdf), fetched primary paper: reference-dependent gains/losses and risky choice | Does not establish mechanical risk or license loss-framed fear appeals |
| R7 | Nielsen, [10 usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/), 1994 / reviewed 2024, fetched: visibility, control, recognition rather than recall, efficiency, error recovery | Expert heuristics, not a causal retention trial; supports low memory burden and convenience direction |
| R8 | FTC (2022), [Bringing Dark Patterns to Light release](https://www.ftc.gov/news-events/news/press-releases/2022/09/ftc-report-shows-rise-sophisticated-dark-patterns-designed-trick-trap-consumers), fetched official account: deceptive disclosures, difficult cancellation and data coercion | Consumer-protection evidence/guidance, not universal legal advice or motivation-effect estimate |
| R9 | Di Stefano et al., [Learning by Thinking](https://www.hbs.edu/faculty/Pages/item.aspx?num=63487), located via search | Page fetch failed. No causal reflection claim is based on this inaccessible page; reflection below remains a product hypothesis informed only indirectly by R3/R7 |

| Principle — all 16 | Conservative design translation / support | Hypothesis and explicit limit |
|---|---|---|
| Autonomy | M09 user-owned reminders and exit; R1/R7 | Control may improve perceived usefulness; no forced cadence |
| Competence | M02 plain reasons and uncertainty; R1 | Comprehension, not certification as mechanic |
| Relatedness | M12 useful consensual ride coordination; R1 | Connection may help utility; friendship grants no private access |
| Curiosity | M02/M07 answers to real gaps; R2 | Explanations available immediately, never mystery withholding |
| Mastery | M07 optional source-linked component learning; R1 indirect | Skills need qualified education; app use does not establish proficiency |
| Ownership | M03/M08 private memory, control and portability; R5 | Emotional connection is not legal title, lock-in or sunk-cost pressure |
| Identity | M04/M13 chosen motorcycle expression; R4 | Avoid “real rider” or “perfect owner” norms |
| Progress | M10 named documentation changes; R3 | Goal progress findings do not imply mechanical improvement |
| Anticipation | M09 planning around chosen relevant events; R3/R7 indirect | No direct anticipation efficacy established here; no countdown scarcity |
| Loss prevention | M03 recovery/M09 applicable planning; R6/R8 | Avoided loss must be concrete, not invented breakdown cost |
| Personalization | M01/M07 exact bike context and chosen preferences; R7 indirect | Relevance hypothesis, not covert profiling or causal proof |
| Belonging | M12/M13 optional model-specific participation; R1/R4 indirect | No exclusion pressure, public rank or mandatory community |
| Completion | M03 saved confirmation/M10 bounded chosen scope; R3/R7 | Finish a real task, not an endless completeness target |
| Memory | M03/M08 chronology and retrieval; R7 | External record reduces recall demand; cannot reconstruct missing events |
| Reflection | M10 compare permitted known/unknown changes; R3/R7 indirect, R9 unavailable | Optional reflection hypothesis; no claimed proven learning or retention effect |
| Convenience | M08 preview/M11 contextual lookup/M16 capacity; R7 | Fewer steps with explicit confirmation, not hidden writes |

### Canonical proposed mechanics

This register is exhaustive at the experience-capability level: later journeys, AHA moments, IA entries and release rows instantiate these IDs, not additional unreviewed mechanics. New mechanics must add a row before approval. All rows are **VALUE-DRIVEN only while their eligibility and exit rules hold**; otherwise suppress, not optimize for opens/session duration/scrolling. Delivery does not create authority.

| ID / mechanic | User benefit | Real trigger | Data requirement | Eligibility | Exit | Misuse | Trust impact if wrong | Classification |
|---|---|---|---|---|---|---|---|---|
| M01 Bounded Home change summary | Understand what matters without searching | Meaningful committed change or return | Bike, baseline, event/version, permission | Non-superseded, relevant, source-linked; §6 density | Dismiss summary; disable optional items; facts remain in history | Relabel every event urgent; fake daily content | Wrong-bike or stale change destroys confidence | VALUE-DRIVEN |
| M02 Deterministic reason + optional AI explanation | Understand a result and limits | Rider opens result/asks why | Core output, input references, version, as-of | Authorized facts and eligibility only; comparable basis for change | Close; use non-AI reasons; disable AI | Hide reasons to sell chat; fabricated diagnosis | May cause unsafe decision; block unsupported claims | VALUE-DRIVEN |
| M03 Record, evidence and correction workflow | Preserve recoverable work/observations | Real work, observation, attachment or correction | Bike, attributed event, dates, claim/evidence status | Authorized actor; explicit commit; pending distinguished | Cancel/draft, correct, lawful delete/export | Upload incentives, OCR verification laundering | False history poisons later decisions | VALUE-DRIVEN |
| M04 Identity/setup clarification | Establish this bike without pretending certainty | Add bike or resolve ambiguity | Candidate exact reference, chosen optional fields | Source applicability known or explicitly unresolved | Pause/skip optional input; request missing catalog | Friction through compulsory photo/VIN/social login | Wrong configuration spreads wrong expectations | VALUE-DRIVEN |
| M05 Current setup/installation memory | Know installed versus previous parts | Installation/removal/replacement recorded | Slot, generation, profile/source, intervals | Authorized lifecycle, no current-state inheritance | Close; correct/dispute entry | Replacement “reward” raises Health without evidence | Misapplied evidence across generations | VALUE-DRIVEN |
| M06 Private ride memory | Recall a trip and useful route context | Deliberately recorded ride ends | Bike, trace/coverage, timestamps, consent | Authorized capture; gaps preserved; no inferred wear | Stop recording; delete; never share by default | Speed competition, default public trace | Home exposure or false mileage certainty | VALUE-DRIVEN |
| M07 Contextual component education | Understand terminology and useful gaps | User asks about an actual component/context | Approved educational source, bike context/limits | General education clearly distinct from exact fitment | Close; mute suggestions | Endless lessons; unsafe tailored advice without evidence | Mistaking education for inspection | VALUE-DRIVEN |
| M08 Passport/transfer preview | Safely explain bike to recipient | Owner chooses disclosure or authorized transfer | Grant, audience, epoch, permitted sections, expiry | Explicit preview; current authority online; prior-owner privacy | Cancel/revoke; export limits explained | Default all-public; conceal gaps; promise copy erasure | Private data leakage, buyer deception | VALUE-DRIVEN |
| M09 Chosen planning/reminders | Remember an applicable task/event | User-selected reminder or core-supported maintenance window | Applicable rule/input/date, event, channel consent | Recheck freshness, audience, completion and riding state | Snooze/mute/cancel in one understandable step | Guilt, false urgency, reminder backlog | Alert fatigue or unnecessary repair | VALUE-DRIVEN |
| M10 Private documentation reflection | Retrieve meaningful progress/gaps | User requests review or chosen digest has real changes | Comparable permitted records, scoped period | No fake comparison; no condition uplift from uploads | Close; disable digest; no penalty | Completion obsession; owner rankings | False completeness or false causal improvement | VALUE-DRIVEN |
| M11 Purpose-bound map discovery | Find useful workshop/dealer/place/route/event | Explicit query or chosen region interest | Licensed public data, source/as-of, selected region | Coverage/freshness known; popularity not safety/fitment | Clear query; deny GPS; disable location | Sponsored ranking as mechanical authority; surveillance | Unsafe trust in stale place/route information | VALUE-DRIVEN |
| M12 Future coordination | Arrange relevant ride/group/club/event | Explicit invitation or subscribed change | Organizer, time, venue, membership permissions | Mutual grants, moderation, cancellation status | Decline, leave, mute, block/report | Invite pressure, attendance exposure | Harassment, coercion or location leak | VALUE-DRIVEN |
| M13 Future profiles/model community | Learn selected setups and exchange attributed knowledge | Deliberate publication/search/follow | Curated projection, context, consent, moderation | No private Garage inheritance; claims labeled | Unpublish/unfollow/block; lawful deletion | Likes as verification; generic feed | Authority confusion and unwanted identity linkage | VALUE-DRIVEN |
| M14 Future temporary presence | Meet chosen riding companions | Explicit short-lived sharing session | Audience, precision, observation time, expiry | Separate location consent, visible active indicator, privacy review | Stop immediately; block revokes; expiry automatic | Permanent precise presence or public nearby riders | Stalking and physical harm; high-risk gate | VALUE-DRIVEN |
| M15 Future privacy-reviewed aggregate discovery | Find useful riding areas without tracking people | Consented eligible contributions/query | Licensed/coarse data, suppression and bias checks | Sparse/reidentifiable outputs suppressed; no raw traces | Exclude contribution; deletion propagation | Repeated differencing reveals homes; popularity as safety | False anonymity and biased utility | VALUE-DRIVEN |
| M16 Optional premium depth/capacity | Organize/analyze more with less effort | Explicit request for optional capability | Entitlement, scope, transparent limit | Truth/reasons/correction not paywalled; approved analysis only | Decline, cancel, restore; readable basic record remains | Confusing cancellation, hidden fees or truth paywall | Paid truth perception erodes entire product | VALUE-DRIVEN |

### Rejected mechanisms

| Dark pattern | Classification / decision | Why reject / ethical replacement |
|---|---|---|
| Fake scarcity | MANIPULATIVE — reject | No invented expiring access to facts; explain real grant expiry only |
| Fake urgency | MANIPULATIVE — reject | No red timer without factual basis; show applicable date/source |
| Guilt | MANIPULATIVE — reject | No neglected-bike accusations; neutral unknown/optional action |
| Streak punishment | MANIPULATIVE — reject | Absence is normal; preserve record without penalties |
| Mystery withholding | MANIPULATIVE — reject | Show answer/reason, not “something is wrong—tap to find out” |
| Forced public sharing | MANIPULATIVE — reject | Private task can finish without publication |
| Artificial social pressure | MANIPULATIVE — reject | No “everyone rides more than you”; opt-in purpose only |
| Deceptive subscription gating | MANIPULATIVE — reject | No teaser implying paid Health truth; disclose optional scope |
| Intentionally confusing cancellation | MANIPULATIVE — reject | Clear provider/manage/cancel path, no obstruction |
| Hiding useful truth to increase AI usage | MANIPULATIVE — reject | Deterministic facts/reasons available without chat |

Validation later, not performed now: ask riders to retrieve a record, distinguish report from verification, explain an unknown and revoke a share. Measure retrieval success/time, correct comprehension, false-action rate, correction burden, notification usefulness/opt-outs and privacy incidents. Return rate may be contextual supporting evidence, never the optimization target. No guaranteed retention, safety, resale price or behavior change is asserted.

## 10. Return without pressure

| Cadence | Legitimate return / loop | Why this frequency fits |
|---|---|---|
| Momentary | M03 confirm a saved service, M06 stop/save a ride | A task has a beginning/end; no need to prolong session |
| Daily, only if naturally relevant | M06 commuting ride or M11 chosen route lookup | Some riders ride daily; others should see no daily demand |
| Weekly, optional | M09 plan a ride/service, M10 inspect meaningful changes | Planning horizon chosen by rider, not a completion quota |
| Monthly, optional | M10 review records, expenses/context if present, Passport preparation | Longer view can reveal missing documentation; omit empty digests |
| Rare | M08 purchase/sale/transfer or major modification record | Infrequent high-value retrieval can justify the whole product |
| Event-triggered | M03 service/evidence/correction, M05 replacement, M08 Passport update | Actual motorcycle change provides relevance, not a timer |

Event-driven return includes only truly verified events when verification exists. Knowledge-driven return is on-demand history/component understanding (M02/M07). Utility-driven return is service tracking, planning, records, Passport, workshop interaction, rides and maps (M03/M05/M06/M08/M11). Future social return is a consensual friend/group ride, event or club need (M12/M13), not a feed obligation. Seasonal storage and three-month absence are ordinary; no “welcome back, catch up on 90 tasks.”

## 11. Twelve potential AHA moments

All are hypotheses; “UI experience” describes the information a rider receives, not a UI redesign.

| AHA / mechanic | Trigger | UI experience | Underlying data | Trust requirement | Future extensibility | Why it could matter |
|---|---|---|---|---|---|---|
| A01 Old installation remembered / M05 | Search a replaced part | Current and former installation intervals shown together | Instance, slot, generation, dated transitions | Do not overwrite earlier part with latest profile | Longitudinal lifecycle retrieval | Rider no longer relies on memory |
| A02 Replacement date recoverable / M05 | Ask when tire changed | Known date/mileage or explicit unknown | Installation and mileage provenance | Reported date not falsely precise | Qualified later comparisons | Practical workshop preparation |
| A03 Clean Passport chronology / M08 | Preview for buyer | Permitted events with gaps/corrections, not a pile of files | Projection, epochs, chronology | No “complete history” promise | Dealer intake | Buyer can ask informed questions |
| A04 Service belongs to this bike / M03 | Retrieve old work | Motorcycle identity and episode/evidence stay connected | Bike ID, service entry, source | No cross-bike attribution or OCR approval | Workshop handoff | Prevents confusing receipts across Garage |
| A05 Modification remains understandable / M05 | Inspect old setup | Factory reference, modification and later reversal distinguished | Effective intervals, transformation claim | Fitment/condition not inferred | Richer custom-bike documentation | Years later, change still has context |
| A06 Buyer sees bike, not private owner / M08 | Recipient preview | Chosen specs/history without invoice address or home | Grant, redacted assets, audience | Validate metadata and old-owner privacy | Narrow partner disclosure | Sharing need not mean overexposure |
| A07 Health explanation traces to inputs / M02 | Ask why result changed | “RAHAL calculated” reasons, sources, version and limit | Actual deterministic output/input basis | No invented factor attribution; V2 not assumed | Future approved reasoning, separately gated | Trust comes from inspectable limits |
| A08 Correction stays honest / M03 | Correct service date | Best current date and qualified correction chronology | Supersession/reason/effective-recorded dates | No secret rewrite; privacy limits respected | Correction-aware summaries | Error recovery strengthens trust |
| A09 Unknown becomes specific / M04 | Resolve ambiguous catalog | “Market clarified; installed tire still unknown” | Exact identity/source and separate installation | No cascading certainty | More relevant permitted catalog lookup | Knowledge improves without exaggeration |
| A10 Offline work is recoverable / M03 | Return from poor connection | Pending/saved/blocked distinction and safe next step | Outbox receipt/revision/bytes availability | No fake saved confirmation or duplicate intent | More approved offline commands | Convenience with honesty is memorable |
| A11 Transfer preserves safe continuity / M08 | Accept authorized transfer | Bike story continues with prior personal material withheld | Stable ID, new epoch, redaction | Old grant invalidation; not full replay promise | Ownership-neutral chronology | Digital identity belongs to bike, not public owner trail |
| A12 Six-month understanding delta / M10 | Request reflection | Named added knowledge and remaining gaps | Comparable permitted snapshots/events | No data means no invented evolution | Optional long-term retrieval reports | “I understand what happened to this motorcycle” |

## 12. The RAHAL effect

Before: “Something happened to my motorcycle, but I barely remember what.” After: “I understand what happened, when, what changed, what is known, what is unknown and what I may do next.”

This emotional identity is **relief and informed stewardship**, not dependence or the app pretending to be a sentient mechanic. A correctable memory is more trustworthy than a polished flawless story. Chronology distinguishes effective time from recorded time; uncertain dates remain uncertain; corrected history surfaces changed interpretation; withdrawn/deleted evidence can make an explanation unavailable. The effect is earned each time retrieval works and a limit is honest. It fails if RAHAL must invent activity to feel alive.

## 13. Future social: motorcycle utility first

Community, Friends, Groups, Clubs, social Profiles and Events are **future only**, not implied by current Map/Ride routes.

| Future use case / mechanic | Legitimate benefit and minimum context | Authority/privacy boundary |
|---|---|---|
| Discover similar motorcycles / M13 | Deliberately published model/configuration context | Similar model is not exact fitment equivalence; no private Garage enumeration |
| Compare documented setups / M13 | Selected components/modifications with source labels | Reported setup and dated photo not verified compatibility |
| Learn modifications / M07/M13 | Source-linked explanation and attributed experience | Community advice stays opinion; no mechanical truth by votes |
| Local/model community knowledge / M13 | Useful discussion with model/region scope | Coarse region optional; moderation handles conduct, not Health approval |
| Organize friend/group rides / M12 | Invite, plan, cancellation, safe venue | Friendship does not grant Garage, records or location |
| Find events/clubs / M12 | Organizer, topic, time, public venue and status | Attendance private; affiliation not issuer authentication |
| Discover workshops / M11/M13 | Public business information plus labeled user experience | Popularity/reviews not mechanical or service-evidence authority |
| Meet riders / M12/M14 | Purpose-bound chosen-audience meetup | Separate temporary location grant; no public precise rider search |
| Share builds / M13 | Curated motorcycle projection | Likes/followers do not verify parts or ownership |
| Share rides / M06/M13 | Redacted chosen summary | Raw trace private; no speed/owner ranking |

Launch requires block/mute/report, moderation and appeals, anti-spam, impersonation controls, deletion/revocation propagation and abuse staffing. No compulsory contacts import, unsolicited mass invitations or infinite social feed. Social popularity never affects Health; likes never verify components; followers never create authority.

## 14. Future map: utility, not surveillance

| Location class | Meaning / permitted purpose | Non-negotiable restriction |
|---|---|---|
| PUBLIC PLACE | Licensed/curated workshop, dealership, fuel stop, public event venue | A business address is not permission to disclose customers |
| PRIVATE LOCATION | Rider/device/home/parked-bike point | Private default; not publicly discoverable or silently reused |
| AGGREGATED AREA | Privacy-reviewed coarse, delayed area utility | Sparse suppression, differencing protection and consent; not automatically anonymous |
| SOCIAL PRESENCE | Short-lived opt-in indication to chosen audience | Expiry, stop, block and visible active state; no permanent precise presence |
| ACTUAL RIDE TRACE | Recorded traveled path, not a route plan | Private; no raw public trace, home endpoints or sensitive repeated stops |

| Required journey | Useful outcome / mechanic | Data, consent, limit and exit |
|---|---|---|
| “I need a workshop” | M11 public-place search by service need/selected area | Source, hours/freshness, actual claimed services; sponsored clearly labeled; no competence guarantee; manual region, clear query |
| “I want a good route” | M11 planned route, distinct from travel record | Licensed source and access/freshness limits; popular does not mean safe/legal or suited to every bike; no implied real-time conditions |
| “My friends are riding” | M12 invitation; M14 temporary presence only if separately chosen | Mutual audience grant, coarse/delayed default, expiry and stop; offline position not “live”; no friendship-to-location inheritance |
| “There is an event nearby” | M11/M12 organizer-approved venue/time | Region subscription or request; cancellation/expiry; attendance hidden; mute organizer |
| “I want motorcycles like mine” | M13 model discovery, optional M15 area summary | Public opted-in setup projections, not precise bike markers; suppress sparse areas; no owner/home search |
| “I want useful places” | M11 dealerships, fuel, stops or M15 reviewed area | Provenance/license/coverage and user-selected region; no tracking history needed; remove preferences |

No public home tracking, raw public traces or permanent precise presence. Redact route endpoints and sensitive stops plus photo metadata; coarsening alone can reveal a rural home. Exact temporary recipient sharing, if ever proposed, requires separate policy/security approval, never a transferable public link. No silent background social tracking, inferred attendance or stale “live” dots. Licensing, retention, precision/delay and aggregation thresholds remain open review decisions, not invented numerical safety guarantees. Current map capability does not authorize any of these future features.

## 15. Motorcycle Profile experience

M13 is a profile **for this motorcycle**, not a rider biography with a bike image. Eligible opt-in content: public-safe identity, selected specifications, chosen modifications, component setup, history highlights, selected redacted rides, selected Passport information, legally permitted ownership-neutral chronology and plainly described documentation coverage.

Default excluded: VIN/plate, internal IDs, owner/legal identity, private Garage roster, precise parked location, raw traces, invoices and hidden asset metadata. “Documentation quality” means named provenance/coverage/gaps, not a public trust score. A public specification needs its source and applicability; a claimed installation needs its own qualifier.

Publication is a curated revocable projection, not a database view. The current publisher needs authority for each section; old-owner permission cannot be inferred from a new-owner action. Transfer invalidates publishing grants for the retired epoch. Profile removal need not delete lawful private motorcycle history; lawful deletion may remove source material and reduce what can be shown. No automatic connection to social popularity, Health or paid rank.

## 16. Five distinct profile-related entities

```text
Account / authorized actor
  ├── Rider Profile: “Who I am” (optional chosen presentation)
  ├── Garage: “What I privately manage/access”
  │     └── authorized access to Motorcycle (stable identity)
  │           ├── deliberate projection → Motorcycle Profile:
  │           │                            “What this motorcycle is”
  │           └── purpose/audience grant → Passport:
  │                                        “What I deliberately disclose”
  └── Community Identity: “How I participate socially”
         └── optional chosen links to Rider/Motorcycle public projections

Friend / group relationship ──X──> Garage access or mechanical authority
Public Profile             ──X──> private Passport/evidence permissions
Passport recipient         ──X──> ownership / universal sharing rights
```

These five entities never collapse. One account may manage multiple bikes; a rider may not own the bike ridden. A community pseudonym need not expose legal identity. Passport can be recipient-specific without any public profile. A Motorcycle Profile may outlast a particular rider relationship but not retain that rider’s consent automatically. Delete/unpublish/revoke/export are distinct operations with clear scopes; already exported third-party copies cannot be promised erased.

## 17. First ten minutes

Proposed timings are an evaluation scenario, not a speed promise. Existing E03 supports exact-candidate resolution, optional fields and save feedback; it does **not** establish every step below as implemented. The current save gate requires a selected configuration. A future unresolved local draft is a discussion, not permission to bypass that gate or invent identity.

| Time window | Rider experience / minimum useful outcome | Input class and honest escape |
|---|---|---|
| 0–1 min | Understand private motorcycle record; account/guest distinction and persistence | MINIMUM account only when durable cloud save needs it; explain guest limits before meaningful work, no forced location/social consent |
| 1–3 min | Select manufacturer/model/year and disambiguate exact candidate where required | MINIMUM necessary identity selection; AUTHORITY-DEPENDENT exact catalog applicability; missing catalog → explain/request, never guess |
| 3–4 min | See “this is my motorcycle” identity and known reference | SYSTEM-DERIVED stable identifier/reference after authorized save; OPTIONAL nickname/photo, never authenticity proof |
| 4–5 min | Add mileage if known, with unit/source/date | OPTIONAL current observation; unknown remains unknown, not zero; authoritative mileage acceptance is separate |
| 5–6 min | Understand baseline versus actual current setup | SYSTEM-DERIVED catalog reference; OPTIONAL owner-reported changes; AUTHORITY-DEPENDENT verified fitment not assumed |
| 6–7 min | Add first component if useful and known | OPTIONAL claimed installation; LATER exact part/evidence/date details; no compulsory inventory |
| 7–8 min | Record one real history item or maintenance episode | OPTIONAL event; minimum for that event is bike/work or observation/date certainty; partial work stays draft/pending honestly |
| 8–9 min | First useful explanation of what is known and missing | SYSTEM-DERIVED factual summary; eligible Health only if real output exists; “Health unavailable” can be useful |
| 9–10 min | Confirm saved versus pending and find the record again | No new required data; leave with identity and retrievable first fact, or clear resumable limitation |

LATER: comprehensive component inventory, old receipts, VIN/plate if actually needed, modifications, first ride, Passport audience, social profile and premium. Never require all to reach value. Authority-dependent: verified specifications, issuer qualification, ownership transfer, fitment, deterministic Health eligibility; user confirmation cannot create these.

If authentication/catalog/upload fails, preserve permitted draft context with explicit scope and recovery, not a false success celebration. Existing E03 reports capacity/save failure; do not conceal it behind onboarding polish. First value is **accurate recognition plus retrievability**, not a fabricated score, automatic “healthy” status or public share.

## 18. Nine empty states

Each empty state offers at most one primary optional step, uses M03–M13 eligibility, and never fabricates sample history.

| Empty state | Honest explanation | Useful next step / no-pressure alternative |
|---|---|---|
| No history | “No events recorded here yet,” not “nothing has happened” | Add one remembered event with date certainty; continue without it |
| No components | “Installed components have not been documented” | Identify one relevant component; view factory reference separately |
| No maintenance | “No maintenance record is available” | Record actual last service or mark date unknown; do not assume neglect |
| No evidence | “This claim has no attached supporting material” | Attach permitted document/photo if available; keep attributed claim |
| Health unavailable | “A current eligible Health result is unavailable” | Inspect specific missing context or retry if technical failure; no zero/default score |
| Configuration uncertain | “Exact configuration is not resolved” | Review candidates/request missing catalog; no closest-model substitution |
| Passport empty | “No information selected for this recipient” | Preview/select safe sections; remain private |
| No rides | “No rides recorded with RAHAL” | Explain optional recording/permissions; riding without recording is valid |
| No social activity | “No shared activity selected” | Future browse by explicit interest or remain private; no fake friends/seeded activity |

Loading is not empty; access denial is not empty; error is not “no records.” Stale cache remains marked with as-of; save confirmation says whether committed, queued or blocked. Unknown is a condition of knowledge, not a product defect.

## 19. Trust UX: ten readable states

| State | Plain label / definition | Provenance and overlap rule |
|---|---|---|
| KNOWN | “Recorded fact” — specific supported datum in scope | Always include source/date/scope; known is not a universal verified badge |
| OBSERVED | “Observed by … on …” — direct observation by named permitted actor/method | Observation can be stale/conflicted; does not imply diagnosis |
| REPORTED | “Reported by owner/workshop” — attributed assertion | May link evidence; actor role alone does not authenticate work |
| VERIFIED | “Verified for [scope] by [qualified source], [date]” | Requires legitimately authorized process/decision, scope/version and revocation status; no verification from OCR |
| INFERRED | “Estimated/inferred from …” — derived interpretation with assumptions | Label method, limits, inputs; cannot silently become reported/verified fact |
| UNKNOWN | “Not known from available records” | No adequate eligible source; never synonymous with bad, zero or not applicable |
| STALE | “Last confirmed/calculated …; may have changed” | Freshness overlay on known/reported/verified results; not proof it became false |
| CONFLICTED | “Sources disagree” | Show competing relevant claims and resolution path; never pick the more persuasive AI story |
| NOT DISCLOSED | “Not included in this disclosure” | Recipient limitation, not absence of an event; do not reveal hidden field contents/counts |
| NOT APPLICABLE | “Does not apply to this configuration/context” | Needs explicit applicability basis; never a shortcut for missing data |

These are orthogonal dimensions, not ten mutually exclusive database statuses or a new schema. Example: reported installation + observed photo + stale date; scoped verification can coexist with a conflict outside its scope. Lead with the material limitation and a short source label; detail reveals actor/method, source version, effective/recorded/evaluated times and scope. No rainbow badge hierarchy or giant warning screen for ordinary uncertainty. Use readable text and accessible cues, not color alone.

OCR reads text; owner confirmation confirms the owner’s intent; receipt fingerprints identify duplicates. None proves issuer authenticity, physical work, current condition or accepted Health authority. Legacy `VERIFIED_OCR` terminology documented in foundation I12 must never be promoted into this future VERIFIED meaning. No legacy code is renamed now.

## 20. AI experience

```text
CORE (authority, permission, applicability and eligibility)
  ↓
FACTS (attributed, versioned, uncertainty preserved)
  ↓
DETERMINISTIC OUTPUT (permitted reasons/results/actions, as-of)
  ↓
AI EXPLANATION (optional paraphrase/navigation, never authority)
```

M02/M07 can explain Health reasons, components, terminology, uncertainty, a permitted record or history summary; navigate to relevant sources; and provide clearly labeled general education. The source record and deterministic reasons remain available without AI or subscription.

“**RAHAL calculated**” identifies actual deterministic result/version/as-of. “**AI explained**” marks optional generated wording with source links and limitations. No output means “not available,” not a model-generated score. General education is not this motorcycle’s mechanical truth. Current E08 includes general-guidance fallback; this design does not claim it already implements the stronger eligibility boundary.

AI must not invent maintenance, approve evidence, authenticate workshops, decide ownership, change identity, silently modify history, create Health truth/urgency, override deterministic eligibility or supply freeform motorcycle-specific mechanical conclusions unsupported by approved inputs. Any proposed record extraction becomes a reviewable draft, and an explicit authorized confirmation path is required; no hidden writes. Prompt/source injection, private evidence leakage and overconfident summaries are trust failures, not style defects. Provider failure falls back to deterministic facts, not speculative filler.

## 21. Premium philosophy

M16 proposes **depth, capacity, analysis and convenience—not factual truth**. FREE/PLUS/PRO are conceptual value layers, not pricing or exact tier commitments.

| Conceptual layer | Possible value direction | Invariant |
|---|---|---|
| Basic/free | Truthful motorcycle record, uncertainty, factual reasons, meaningful access/correction | A rider can understand what RAHAL knows without paying for truth |
| Plus-like | More capacity, organization, search and history convenience | No forced disclosure, artificial record destruction or false urgency |
| Pro-like | Richer permitted reports, deeper approved analysis, professional-style presentation | Same facts/eligibility/Health for same inputs; polished output is not verification |

Extra analysis may derive additional views only from legitimate methods/data; it cannot imply that the free answer conceals a known safety fact. Identical motorcycle inputs cannot become healthier when payment changes. Explain capacity limits before writes; preserve understandable recovery/export/cancellation and distinguish ownership from commercial access. Current E10 billing verification exists, but all present paywalls have not been certified against this proposed philosophy. Review existing basic-truth access separately before tier promises.

## 22. Five-layer differentiation architecture

Verified public competitor claims, not hands-on product validation:

| Pin | Official fetched source | Bounded supported claim / limit |
|---|---|---|
| C1 | [REVER Using REVER](https://www.rever.co/help/using-rever) | Documents route/community help, privacy zones, offline routes/basemaps and LiveRIDE. Does not prove safety, coverage or performance. |
| C2 | [Detecht official site](https://detechtapp.com/) | Advertises trip planning, turn-by-turn navigation, ride statistics, friends/chat and crash detection. Crash effectiveness is not validated here. |
| C3 | [Drivvo personal use](https://www.drivvo.com/en/personal-use) | Advertises motorcycle-inclusive services/history, date/mileage reminders, routes, reports and sync. Vendor statements, not proof of completeness or reliability. |

Pages were fetched in this review; publication dates are not supplied as feature-version evidence. No prices, market shares, superiority claims or claims that competitors lack undocumented features are used.

| Layer | RAHAL differentiation thesis | What would substantiate it / what is not established |
|---|---|---|
| 1 — Features competitors can also do | Maintenance records, routes, rides, maps, reminders, sharing, reports and privacy controls are table stakes | C1–C3 demonstrate overlap. Merely adding AI, QR or timeline is not unique |
| 2 — Unusually coherent combination | Persistent motorcycle identity + exact context + installation generations + evidence lineage + deterministic explanation + controlled Passport + visible uncertainty | A proposed integration advantage, not verified comparative superiority. Need riders to retrieve/understand a real cross-feature story better than alternatives |
| 3 — Compounding specificity | Corrected longitudinal installations, modifications and service records become useful across later events | Difficult-to-recreate history only if accurate, permissioned and retrievable; imports/competitor parity can reduce advantage. More rows alone are not defensibility |
| 4 — Long-term motorcycle identity | Permitted chronology stays attached to the motorcycle through presentation changes and lawful ownership transitions | Need successful transfer/redaction and continuity comprehension; private data and deleted evidence may not survive |
| 5 — Not copyable merely by shipping a feature | Earned confidence in careful corrections, lawful continuity, source/issuer relationships, moderation quality and reliable operations | Competitors can build these capabilities over time. RAHAL has no established noncopyable moat; only a possible accumulated relationship/process advantage, never lock-in |

Motorcycle-first social graph and map can extend this system, not substitute for it. “Other apps know the rider. RAHAL knows the motorcycle” is product positioning, **not a verified universal statement about competitors**. No moat is asserted. Falsifiers include poor record accuracy, weak retrieval benefit, permission failures, competitor parity, no meaningful owner demand and inability to sustain qualified evidence processes.

## 23. Compounding value model

No year score, five-year maturity ladder or guaranteed resale premium. A busy first month may add more useful evidence than a quiet year.

| Mechanism | Why later utility can improve | Failure/decay and required boundary |
|---|---|---|
| Identity anchoring / M04 | Later records reference the same motorcycle and qualified configuration | Resolve duplicates/errors without fusing distinct bikes; source corrections remain visible |
| Installation intervals / M05 | Old services can be interpreted against the part actually installed then | Replacement breaks condition/comparison continuity; never apply old evidence to new generation |
| Episode linking / M03 | Work, observations and supporting material are easier to retrieve together | Duplicate invoices/events add noise, not value; authenticity remains scoped |
| Correction lineage / M03 | Best current account improves without concealed rewrites | Superseded inputs invalidate affected summaries; users need correction recovery |
| Contextual retrieval / M02/M07/M10 | Questions can find relevant past facts instead of reconstructing memory | Permission-filter before explanation; no inference that missing periods were uneventful |
| Controlled disclosure / M08 | A useful permitted Passport can be prepared with less repeated effort | Refresh consent, scope, expiry and not-disclosed labels each time |
| Freshness management / M01/M09 | Old observations retain historical value without pretending currency | “Known then” is not “known now”; quiet years can increase uncertainty |
| Ownership continuity / M08 | Safe nonpersonal chronology can help the next authorized steward | Reauthorize transfer; no inherited private attachments/social/location grants |
| Lawful portability/deletion / M03/M08 | Trust in exit makes record stewardship credible | Deletion/redaction may prevent replay; acknowledge gaps rather than retain secret copies |
| Consented relevance / M11–M15 | Later utility may reflect chosen model/interests and higher-quality contributions | Correct sampling bias and coercion; network size alone supplies no authority |

Compounding is conditional on event quality, correction, freshness, permission and retrieval. An error can compound harm; loss of a source can reduce confidence; a replacement can reset applicability; a transfer can reduce permissible detail. These reversals are normal, not reasons to hide uncertainty.

## 24. Product moments by frequency

Exactly eight columns; frequency describes a rider need, not a mandatory notification schedule.

| MOMENT | FREQUENCY | USER VALUE | TRIGGER | SURFACE | PRIVACY | NOTIFICATION? | FUTURE EXTENSIBILITY |
|---|---|---|---|---|---|---|---|
| Active ride state / M06 | real-time | Know recording is active and controllable | Explicit recording session | Ride / operational OS state | Private trace, minimal lock-screen detail | Operational only; not engagement push | Approved recovery/coordination separately gated |
| Chosen commute/route lookup / M11 | daily, only on riding days | Practical planning | Rider request with relevant data | Map contextual to bike | Manual region or consented location | No default push | Licensed place/route utility |
| Plan upcoming relevant work/ride / M09 | weekly, user-chosen | Organize a real plan | Applicable schedule or selected event | Home detail / planning context | Private calendar and membership | Optional digest; skip if nothing meaningful | Private group coordination |
| Review documented changes / M10 | monthly, user-chosen | Retrieve history and resolve chosen gaps | Real permitted changes in chosen period | Motorcycle timeline | Private by default | Optional digest; never empty/filler | Richer permissioned reports |
| Service, replacement or corrected history / M03/M05 | event-based | Understand durable change | Authorized committed event | Confirmation / Home delta / history | Bike-specific permission, no invoice in push | In-app by default; opted-in meaningful notice only | Scoped workshop collaboration |
| Sale, major inspection or transfer / M08 | rare/high-value | Safe buyer/steward understanding | Deliberate disclosure/transfer request | Passport / transfer context | Audience, expiry and prior-owner redaction | Transactional confirmation where appropriate | Narrow dealer/partner workflows |

Notification policy: quiet by default, channel/topic consent, quiet hours/timezone, deduplicate by factual event/revision, suppress resolved/revoked/expired items and recheck recipient/ownership before delivery. Batch low-priority items; no backlog after absence. No precise location, sensitive document text or misleading warning on lock screens. Suppress nonessential interruptions while riding. Mechanical urgency needs approved factual authority; AI cannot invent it. Cadence caps require later user/privacy review; none is implemented now.

## 25. Future information architecture

Challenge the existing five tabs without implementing a replacement. More destinations do not necessarily mean more utility.

| Placement | Proposed surfaces / role | Reason and context invariant |
|---|---|---|
| Top-level core | Home; Garage; Ride if active-riding research warrants persistent access | Orientation, private stewardship and real ride utility; selected bike stays explicit |
| Contextual utilities | Map and AI, accessible when place/explanation need exists | Existing tabs acknowledged; moving them requires research, not assumed improvement |
| Inside motorcycle | History/timeline, Current setup/components, Maintenance, Health, Passport | These answer questions about a particular bike; never anonymous global score/history |
| Account/settings context | Rider preferences, language, billing, privacy, export, notifications | Personal/commercial state does not compete with motorcycle identity |
| Future expansion | Motorcycle Profile, Community Identity, Friends/Groups/Clubs/Events coordination | Optional and conditional; use bounded purposeful entry, no generic feed |

Home is not the entire database. History is not a global social activity stream. Passport is not another private Garage. AI should appear beside a fact as often as it appears as a general assistant. Map belongs to a practical journey, not the home of permanent people tracking. Search may span permitted motorcycle records but must label the bike for every result. Context switching must never carry an action or pending write into another motorcycle silently.

## 26. Dependency-led release strategy

**FOUNDATION → IMMEDIATE VALUE → DEEPER MOTORCYCLE VALUE → TRUST/DISCLOSURE → COORDINATION → SOCIAL → LOCATION → NETWORK EFFECTS.**

No dates, implementation commitment or authorization. Existing capabilities are not rebuilt merely to fit the sequence. Current Map/Ride remain acknowledged; “LOCATION” here means new social/presence/aggregate expansion.

Seven questions must be answered for **every proposed feature**, including presentations of an existing capability:

1. Does it strengthen motorcycle utility?
2. Does it strengthen trust?
3. Does it create durable value?
4. Does it introduce new privacy risk?
5. Does it introduce new abuse risk?
6. Does it create new authority confusion?
7. Can it be added without damaging current workflows?

Applied gate register below covers all M01–M16 and their journey variants. Entries state intended answers and conditions, **not passed gates**. Any negative utility/trust/durable-value answer or uncontrolled risk blocks release.

| Feature / stage | Q1 utility | Q2 trust | Q3 durable value | Q4 privacy risk/control | Q5 abuse risk/control | Q6 authority confusion/control | Q7 workflow compatibility gate |
|---|---|---|---|---|---|---|---|
| M04 identity/setup / FOUNDATION | Exact bike context | Honest unknown | Stable reference | Optional identifiers/private | Identity impersonation; scoped checks | Catalog ≠ installation | Preserve exact save gate and existing users; no guessed migration |
| M03 record/evidence/correction / FOUNDATION | Retrieve real work | Provenance/correction | Event lineage | Sensitive bytes; private by default | Forged claims; attributed state | OCR ≠ verification | Pending/receipt/conflict/delete contracts reviewed |
| M01 Home summary / IMMEDIATE VALUE | Situational clarity | Freshness/limits | Retrieval into durable history | Cross-bike leakage; scope | Spam; factual trigger/dedupe | Summary ≠ safety clearance | Existing navigation/status retained until separately approved |
| M09 planning/reminders / IMMEDIATE VALUE | Relevant task planning | Source/reason | Completed real task, not notification count | Lock-screen leak; minimal payload | Alarm fatigue; opt-out | Eligibility/priority core-owned | Consent, quiet/riding state, expiry and no missed-day backlog |
| M05 setup/lifecycle / DEEPER MOTORCYCLE VALUE | Understand parts | Historical context | Installation intervals | Prior-owner fields; redaction | Fake installation; report labels | Replacement ≠ guaranteed health | Existing lifecycle/replacement rules preserved |
| M06 ride memory / DEEPER MOTORCYCLE VALUE | Private trip utility | Coverage explicit | Bike-linked journey | Raw trace private | Unsafe competition; none | Telemetry ≠ wear authority | Preserve recording/stop/recovery; no tracking expansion by default |
| M07 education / DEEPER MOTORCYCLE VALUE | Understand component | Sources/limits | Better informed record use | Minimal context | Harmful advice; scoped sources | Education ≠ fitment diagnosis | Optional, no task blockage |
| M02 explanation / DEEPER MOTORCYCLE VALUE | Understand output | Deterministic linkage | Retrievable reason context | Permission filter | Injection; constrained output | AI explains only | Existing V9 distinct; V2 never authorized here |
| M10 reflection / DEEPER MOTORCYCLE VALUE | Find changes/gaps | Comparable basis | Better retrieval/correction | Private period summary | Completion pressure; no scores | Documentation ≠ condition | Optional; no new data/no digest |
| M16 premium / DEEPER MOTORCYCLE VALUE, orthogonal | Capacity/convenience | Truth invariant | Better permitted organization | Reports can expose; preview | Billing coercion; clear exit | Payment ≠ authority | Review basic-truth access, cancellation and restore before tier decisions |
| M08 Passport/transfer / TRUST/DISCLOSURE | Recipient understanding | Explicit gaps/grant | Safe continuity | High; redaction/audience | Scraping/credential abuse; revoke | Disclosure ≠ certification/ownership | Epoch, expiry, transfer, deletion and copy limitations approved |
| M12 friends/groups/clubs/events / COORDINATION | Purposeful rides | Consent/cancellation | Useful plans, permitted summaries | Membership/attendance private | Spam/harassment; staff/block | Social role ≠ mechanic authority | Optional; no Garage/location grants inherited |
| M13 profiles/community/following / SOCIAL | Model/setup learning | Labeled opinion/projection | Chosen knowledge contributions | Identity linkage; separate entities | Impersonation/spam; moderation | Popularity ≠ truth | Existing private workflows function without participation |
| M11 new discovery journeys / LOCATION | Workshop/route/place utility | Source/freshness | Saved permitted plan/place | Region/GPS control | Fake venues/ads; label/report | Popular route ≠ safe/compatible | Provider/license/outage/manual-region gate; existing map not removed |
| M14 presence / LOCATION | Chosen rendezvous | Visible time/expiry | Coordinated ride; raw presence need not persist | Very high; audience/short life | Stalking/coercion; stop/block | Location ≠ attendance/ownership | Independent permission and expiry under offline/compromise conditions |
| M15 aggregates / NETWORK EFFECTS | Area/model discovery | Limits/bias visible | Privacy-reviewed shared utility | Reidentification; suppression | Differencing/poisoning; controls | Popularity ≠ mechanical truth | Consent, sampling, deletion and privacy review before output |

Why order matters: foundation prevents polished misinformation; immediate value proves useful retrieval before expansion; deeper value needs correct chronology; disclosure depends on trustworthy private records and privacy contracts; coordination tests real social need with bounded audiences; public social needs operational moderation; presence increases physical risk; aggregates need adequate consented quality, not just enough users. Each feature also needs explicit owner authorization outside this document. Advanced Health remains on its independent accepted governance track.

## 27. Network effect, correctly bounded

Possible loop: more **consented, well-contextualized** motorcycles → more legitimate attributed knowledge → better model/context discovery → useful communities → relevant route/event utility → useful workshop/dealer participation → better rider participation. Each arrow is a hypothesis that can fail.

Quality is not popularity: duplicate claims, commercial spam, affluent-market overrepresentation, urban sampling, survivor bias and one-model dominance can degrade results. Distinguish exact versus related model context; show coverage/freshness limits; do not extrapolate popular setups to fitment authority. Seek permitted contributions, moderation and correction—not covert extraction from private Garages.

M13/M15 need provenance, consent withdrawal, spam/poisoning resistance, sparse-population suppression and deletion propagation. Prefer a small reliable directory to a large noisy feed. Measure useful discovery, model/region coverage, correction rate and safety/privacy incidents, not follower counts. A popular opinion remains an opinion. Neither collective confidence nor paid workshop prominence can overwrite deterministic mechanical authority.

## 28. Experience language and behavior

Trustworthy: name the fact, its source and limit. Technical without intimidation: plain summary first, exact units/version deeper. Modern: fast recoverable interactions, not decorative motion. Calm: no event, no manufactured content. Confident: clear “we do not know” without apologetic evasions. Useful: every suggestion has a rider purpose. Personal: recognize the selected motorcycle, not surveil the person. Deep: years of permitted context one deliberate step away. Premium: precision, restraint and reliable recovery. Motorcycle-native: installations, workshop episodes, actual configuration and riding context. Honest: uncertainty and commercial limits visible. Alive: real change, not animated fake activity.

Preserve charcoal/black foundation and neon-red primary accent from E14. Do not replace branding with lime, generic AI gradients or social-feed styling. Red is not permission to alarm riders; semantic status uses words and accessible cues. Respect current light mode, RTL, text scaling, contrast, reduced motion, units and date context. No pixel layouts, component redesign, route change or visual implementation is included.

Never desperate, spammy, childish, gamey, generic-AI-first, social-media-like, sales-driven, surveillance-heavy, over-engineered or fear-based. No confetti for uploading an invoice, warning animation for an unknown component, attention-grabbing unread-pressure badge or premium upsell during an important factual explanation.

## 29. Ten failure modes

| Failure mode | What causes it | How to detect it later | How to prevent it |
|---|---|---|---|
| Generic maintenance tracker | Due dates become the whole model | Riders cannot retrieve component/episode/identity context | M03/M05 chronology with sources; broader memory, not more reminders |
| Generic social network | Feed growth displaces bike utility | Roadmap/KPIs dominated by posts/followers; private task completion worsens | Gate M12/M13 on motorcycle purpose and bounded participation |
| Generic map app | Pins/routes have no motorcycle purpose | Users cannot explain why a place is relevant; stale/source-free routes | M11 explicit journey/source/context, keep map subordinate |
| AI wrapper | Chat replaces facts, hidden truth drives usage | Answers lack inspectable inputs; facts require prompts | M02 deterministic-first, non-AI fallback, no hidden writes |
| Marketplace | Lead generation/transactions dominate priorities | Sponsored results affect mechanical recommendations | Passport disclosure, no commerce authority or marketplace core |
| Score app | Documentation/public competition appears as Health | Upload/payment changes perceived condition; rank obsession | Separate knowledge and condition; no new scores/XP/streaks |
| Notification machine | Opens become success criterion | Empty digests, high mute rate, old reminders after resolution | M09 factual triggers, consent, expiry, quiet policy |
| Motorcycle Instagram | Photos/likes outrank setup knowledge | Public comparison pressure; likes interpreted as verification | M13 curated context/source labels, no rank or mandatory sharing |
| Surveillance product | Presence/trace reuse by default | Home inference, indefinite dots, hidden background use | M14/M15 separate grants, minimization, expiry, suppression |
| Fake trust platform | OCR, QR, popularity or polished reports become verification | Riders misidentify reported evidence as authenticated work | §19 scoped labels, no authority laundering; qualified process or unknown |

These are review/measurement plans, not executed runtime tests or newly raised Health acceptance findings.

## 30. Twenty-five durable product laws

1. **Motorcycle context is mandatory:** every consequential motorcycle view/action identifies its bike; switching never silently retargets a pending action.
2. **Unknown beats invented:** unavailable data never defaults to healthy, zero, failed or not applicable.
3. **History is not a feed:** chronology exists for retrieval and correction, not endless consumption.
4. **Events earn attention:** every summary/reminder has a real, permitted, current reason.
5. **Absence is not failure:** no streak, punishment or backlog guilt for seasonal or infrequent use.
6. **Documentation is not condition:** uploads, app opens, completion or payment never improve mechanical Health.
7. **AI explains; Core decides:** generated language cannot establish eligibility, priority, ownership or mechanical truth.
8. **Truth works without AI:** factual output and reasons remain directly accessible.
9. **Evidence has scope:** OCR, receipt presence, QR possession and actor titles do not independently verify work.
10. **Exact context matters:** similar models, markets or components are not automatically interchangeable.
11. **Replacement starts a new installation context:** earlier condition/evidence does not silently migrate to a new part.
12. **Corrections stay legible:** best-current history can change without pretending the earlier claim was always correct.
13. **Freshness travels with facts:** cached and historical outputs retain as-of and current-validity limits.
14. **Pending is not saved truth:** confirmations distinguish draft, queued, committed, blocked and failed.
15. **Private Garage stays private:** friends, follows, communities and public profiles confer no access.
16. **Public is a projection:** disclose selected permitted fields, never raw private records.
17. **Profiles remain separate:** rider, motorcycle, Garage, Passport and community identities cannot be collapsed.
18. **Popularity is never mechanical authority:** votes, likes, followers and sponsorship cannot qualify Health inputs.
19. **Location needs a purpose-specific grant:** no raw public traces, public home tracking or permanent precise presence.
20. **Revocation has honest limits:** stop future access; never promise erasure of recipients’ exported copies.
21. **Lawful deletion can reduce memory:** acknowledge unavailable sources/replay rather than retain secret personal data.
22. **Premium increases depth, not truth:** same facts and mechanical eligibility regardless of plan.
23. **Every optional mechanic has an exit:** dismiss/mute/stop/cancel without factual-history punishment.
24. **Calm beats density:** bounded useful summaries; no filler, fabricated urgency or compulsory social participation.
25. **Design is not authorization:** no experience recommendation closes Health gates or bypasses separately approved implementation review.

## 31. Final experience blueprint A–V

| Blueprint | Decision |
|---|---|
| A. RAHAL product identity | A motorcycle-centered, qualified long-term memory and practical command center—not a social/AI/score product (§§2,5,12). |
| B. Core user promise | Understand, manage, document and retrieve what matters without daily pressure or loss of control (§§3,10). |
| C. Core motorcycle promise | Preserve accurate permitted identity and chronology across real events, corrections and lawful transitions; never fake completeness (§§5,23). |
| D. Primary experience loop | Real event → qualified understanding → why it matters → optional action → durable record → useful later output (§3). |
| E. Secondary experience loops | On-demand knowledge, planning/retrieval, controlled disclosure and future consented coordination; all M01–M16 gated (§§9–10). |
| F. First-use experience | Minimal identity, optional first real fact, useful known/unknown explanation and truthful persistence; no 100-field funnel (§17). |
| G. Returning-user experience | Selected bike, dated state, bounded net changes and one eligible next action; no missed-day debt (§§6–7). |
| H. Long-term ownership experience | Recoverable installations/work/modifications, corrections, freshness and permitted transfer; usefulness is conditional, not annual score (§23). |
| I. Motorcycle memory model | Timeline + Current setup + Known / Unknown; complementary views over qualified history, not invented narrative (§5). |
| J. Trust model | Ten understandable overlapping knowledge/provenance/freshness/disclosure labels; no OCR authority laundering (§19). |
| K. AI model | CORE → FACTS → DETERMINISTIC OUTPUT → AI EXPLANATION; no freeform mechanical truth or hidden writes (§20). |
| L. Premium philosophy | Optional depth, capacity, analysis and convenience; never paid factual truth or Health uplift (§21). |
| M. Future social philosophy | Motorcycle-specific utility, independent permissions and moderation; friends do not gain Garage access (§13). |
| N. Future map philosophy | Public place, private location, aggregate area, temporary presence and actual trace are distinct; utility without surveillance (§14). |
| O. Future profile philosophy | Five separate entities, deliberate projections and lawful continuity; Motorcycle Profile belongs conceptually to the bike (§§15–16). |
| P. Notification philosophy | Event reason + consent + audience/freshness check + expiry + quiet/riding policy; silence is acceptable (§24). |
| Q. Engagement psychology model | Sixteen principles conservatively translated; complete mechanic register, exits and rejected manipulation; no guaranteed retention (§9). |
| R. Differentiation framework | Feature parity → coherent combination → compounding specificity → long-term identity → earned process/relationships; no established moat (§22). |
| S. Compounding-value model | Accurate links, correction, retrieval, freshness and controlled continuity—not elapsed years or captive data (§23). |
| T. Future release sequence | Foundation → Immediate value → Deeper motorcycle value → Trust/disclosure → Coordination → Social → Location → Network effects; seven gates per feature (§26). |
| U. Anti-pattern list | Reject ten dark patterns, generic feed, AI authority, score obsession, marketplace dominance, fake trust and surveillance (§§9,29). |
| V. Product laws | Twenty-five concrete constraints apply across future teams; unresolved authority remains unresolved (§30). |

## Review boundary and documentary checks

Only this new document is deliverable. Cheap structural review covers 31 numbered sections, 22 A–V entries, 16 behavioral principles, 16 complete mechanic rows, 10 rejected dark patterns, 12 seven-column AHA rows (six required fields plus identifier), 8 naming concepts, 9 Home states, 9 empty states, 10 trust states, 6 map journeys, 5 distinct profile entities, 6 cadence categories, the exact eight-column frequency table, 8 release stages, 7 gates applied to every mechanic, 10 failure modes, 25 laws and the following 28 status fields. Source links and line ranges are baseline-pinned; public claims are limited to retrieved support, with failed research access explicitly disclosed. Documentary checks confirmed all 19 local links resolve, required status names occur exactly once in the contiguous final block, AHA/frequency column counts match, and all previously tracked files match their baseline SHA-256 hashes. No runtime or test suite was executed.

**NOW: review this document, its trade-offs, research limits and gates; stop.** Later proposals require separate scoped approval. No code, schema, API, service, migration, branch, dependency, visual redesign, runtime/test/workflow, social/location implementation or Health work is needed now. Nothing here completes or reopens an existing project task.

PRODUCT_EXPERIENCE_STATUS: DOCUMENTED_FOR_REVIEW; PROPOSED_NOT_IMPLEMENTED.
VALUE_LOOP_STATUS: EVENT_DRIVEN_DURABLE_VALUE_DOCUMENTED; EFFECTIVENESS_NOT_VALIDATED.
MOTORCYCLE_MEMORY_STATUS: QUALIFIED_CHRONOLOGY_AND_UNKNOWNS_DOCUMENTED; NO_COMPLETENESS_PROMISE.
HOME_EXPERIENCE_STATUS: PRODUCT_BLUEPRINT_ONLY; NO_UI_REDESIGN.
ONBOARDING_STATUS: MINIMAL_HONEST_FIRST_VALUE_PROPOSED; EXISTING_SAVE_GATES_UNCHANGED.
ENGAGEMENT_MODEL_STATUS: VALUE_DRIVEN_OPTIONAL_RETURN; NO_DAILY_PRESSURE.
PSYCHOLOGY_STATUS: SIXTEEN_PRINCIPLES_RESEARCH_BOUNDED; RETENTION_HYPOTHESES_NOT_GUARANTEES.
AI_EXPERIENCE_STATUS: CORE_DECIDES_AI_EXPLAINS; PROPOSED_BOUNDARIES_NOT_IMPLEMENTED.
PREMIUM_PHILOSOPHY_STATUS: DEPTH_CAPACITY_ANALYSIS_CONVENIENCE_NOT_TRUTH; NO_TIER_COMMITMENT.
SOCIAL_EXPERIENCE_STATUS: FUTURE_ONLY; CONSENT_MODERATION_AUTHORITY_GATES_REQUIRED.
MAP_EXPERIENCE_STATUS: EXISTING_MAP_ACKNOWLEDGED; FUTURE_LOCATION_PROPOSALS_ONLY.
PROFILE_EXPERIENCE_STATUS: FIVE_DISTINCT_ENTITIES; PRIVATE_GARAGE_DELIBERATE_DISCLOSURE.
TRUST_UX_STATUS: TEN_SCOPED_OVERLAPPING_STATES_DOCUMENTED; OCR_IS_NOT_VERIFICATION.
DIFFERENTIATION_STATUS: FIVE_LAYER_HYPOTHESIS; BOUNDED_VENDOR_CLAIMS_VERIFIED; NO_ESTABLISHED_MOAT.
COMPOUNDING_VALUE_STATUS: CONDITIONAL_MECHANISMS_DOCUMENTED; NO_ANNUAL_SCORE_OR_GUARANTEED_GAIN.
NETWORK_EFFECT_STATUS: QUALITY_CONSENT_AND_BIAS_GATED_HYPOTHESIS; NOT_IMPLEMENTED.
PRODUCT_LAWS_STATUS: TWENTY_FIVE_CONCRETE_LAWS_DOCUMENTED_FOR_REVIEW.
CURRENT_IMPLEMENTATION_RECOMMENDATION: NOT_REQUIRED_NOW; DOCUMENT_REVIEW_ONLY; STOP.
DO_NOW: REVIEW_THIS_DOCUMENT_AND_ITS_EVIDENCE_LIMITS; PRESERVE_ALL_EXISTING_FILES.
DO_LATER: SEPARATELY_AUTHORIZE_BOUNDED_FEATURES_AFTER_SEVEN_QUESTION_AND_EXTERNAL_GATES.
DO_NOT_DO_YET: CODE_SCHEMA_API_SERVICES_MIGRATIONS_UI_RUNTIME_TESTS_WORKFLOWS_SOCIAL_LOCATION_HEALTH_V2_OR_DARK_PATTERNS.
NEW_DATABASE_TABLES_REQUIRED_NOW: NOT_REQUIRED_NOW.
NEW_APIS_REQUIRED_NOW: NOT_REQUIRED_NOW.
NEW_SERVICES_REQUIRED_NOW: NOT_REQUIRED_NOW.
NEW_BRANCHES_REQUIRED_NOW: NOT_REQUIRED_NOW.
NEW_HEALTH_ORACLES: 0; EXISTING_47_UNCHANGED.
HEALTH_DEFINITIONS_CHANGED: NO.
HEALTH_IMPLEMENTATION_AUTHORIZED: NO.