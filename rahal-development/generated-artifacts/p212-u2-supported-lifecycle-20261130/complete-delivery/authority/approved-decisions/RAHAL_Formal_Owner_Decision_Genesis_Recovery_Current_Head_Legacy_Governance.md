# RAHAL — Formal Owner Decision
## P2.12 Genesis, Recovery, Current Head and Legacy File Governance

هذه رسالة قرار رسمي مني بصفتي مالك RAHAL، بعد مراجعة مقترح ChatGPT المستقل وردك المعماري عليه.

أريدك أن تعتبر القرارات التالية موافقة من المالك على الاتجاه المعماري والسياسة العامة، وليست مجرد أفكار مفتوحة للنقاش.

دورك الآن هو تحويلها إلى قرار هندسي منظم، ومراجعتها مقابل جميع قراراتنا السابقة، ثم تحديد المسار التنفيذي الصحيح.

لا تعِد فتح القرارات التي وافقت عليها بالفعل، ولا تطلب مني اختيار تفاصيل تقنية يمكن للمهندس تحديدها بعد اعتماد العقد المعماري.

---

# PART 1 — OWNER APPROVAL OF THE REVISED ARCHITECTURE

أوافق على المراجعة المعمارية التي قدمتها، وعلى إعادة تنظيم المقترح من سبعة قرارات إلى خمسة مجالات مترابطة:

1. Owner Trust and Governance.
2. Independent Authority Evidence and Current Head.
3. Genesis / Recovery / Restore / Clone Lifecycle.
4. Evidence, Identity, Generation and Outstanding Obligations.
5. Layered Admission Control.

أوافق أيضاً على المبادئ الأربعة التي حددتها:

1. لا Genesis بسبب اختفاء الملفات أو العلامات.
2. لا Recovery دون التفويض الصريح المعتمد مسبقاً، بما فيه RECOVER وRepository Control.
3. لا Admission بسبب صحة التوقيع وحدها.
4. لا Rollback أو Resource Release عندما توجد أدلة أو التزامات غير محسومة.

هذه مبادئ معتمدة من المالك.

## Decision A — Authority Separation

أوافق على الفصل بين:

- Owner Governance Authority.
- Cryptographic Trust Root.
- Genesis Issuer.
- Recovery Issuer.
- Operational Executor.

أوافق على فصل صلاحيات إصدار Genesis وRecovery. ويمكن أن يكون لهما Trust Root مشترك إذا أثبت التصميم أن صلاحيات الإصدار والنطاقات منفصلة فعلياً.

لا أختار الآن KMS أو HSM أو مزوداً بعينه، ولا أختار خوارزمية تشفير. هذه تفاصيل هندسية تعرضها بعد تحديد المتطلبات.

لا يجوز لـReplit Agent أو Git أو SQLite أو ملف محلي أن يمنح نفسه سلطة Genesis أو Recovery.

## Decision B — Independent Authority and Current Head

أوافق صراحة على المتطلب المعماري التالي:

يجب أن توجد سلطة موثوقة ومستقلة عن SQLite المحلية تستطيع إثبات آخر Generation وSequence معتمدين، وتمنع قبول حالة أقدم باعتبارها الحالة الحالية.

أوافق على الحاجة إلى:

- Independent Append-only Evidence.
- Authoritative Current Head.
- Monotonic Generation / Sequence.
- Atomic transition أو Compare-and-Swap يمنع وجود جيلين حاليين متنافسين.
- حماية سجل السلطة من الاستبدال بنسخة قديمة.

هذا القرار يرفع الاعتراض المبدئي على الحاجة إلى إثبات Current Head.

لكن لا أريد إنشاء Generation Registry أو Admission Arbiter جديد داخل P2.12 بصورة تلقائية.

المطلوب منك:

1. راجع القيد السابق الذي منع إنشاء Generation Registry / Admission Arbiter.
2. تحقق أولاً من إمكانية استخدام سلطة أو Control Plane موجود ومعتمد.
3. إذا لم يكن ذلك ممكناً، اعرض أصغر تصميم مستقل يحقق Current Head.
4. حدد التعارض السابق بدقة، واقترح تعديلاً محدوداً عليه باعتباره Owner-approved architectural direction.
5. لا تنفذ مكوناً جديداً أو تغير المصدر قبل مراجعة التصميم وتحديد نطاق التنفيذ.

موافقتي هنا تخص الحاجة والهدف المعماري، ولا تعني اختيار موقع المكون أو طريقة تنفيذه.

## Decision C — Genesis, Recovery, Restore and Clone

أوافق على فصل التفويض عن التنفيذ وعن النتيجة النهائية.

يجب ألا تعني `GENESIS_AUTHORIZED` أن Genesis اكتملت.

ويجب ألا تعني `RECOVERY_AUTHORIZED` أن Recovery نجحت.

أوافق على النموذج الذي اقترحته للحالات:

- UNKNOWN / QUARANTINED
- GENESIS_PENDING
- GENESIS_IN_PROGRESS
- GENESIS_RECONCILIATION_REQUIRED
- ACTIVE
- RECOVERY_REQUIRED
- RECOVERY_AUTHORIZED
- RECOVERY_IN_PROGRESS
- RECOVERY_RECONCILIATION_REQUIRED

يجب أن يبقى Restore وClone نوعَي عملية مستقلين، مع شروط Lineage وهوية واضحة.

أريد منك أن تقدم التوصية النهائية الأفضل لسياسة Clone، مع الحفاظ على قرارات الهوية السابقة.

التوجه الذي أفضله:

- Restore إلى النظام الأصلي يحافظ على Logical Identity ويزيد Generation، مع إثبات Physical Incarnation الجديدة.
- Clone مستقل وقابل للكتابة يحصل على Namespace مستقلة، مع Parent Lineage يربطه بالأصل.
- Clone مخصص للفحص أو التحقيق يبقى غير authoritative ولا يستطيع إصدار Reservations أو Operational Writes.
- لا يؤدي Clone لبيانات النظام إلى تغيير Motorcycle Identity الخاصة بالدراجات.

راجع هذه التوصية مقابل القرارات التاريخية قبل اعتماد تفاصيلها.

## Decision D — Evidence Envelope

أوافق على Evidence Envelope موحد، Versioned وCanonical، مع حقول مشروطة حسب نوع العملية.

يجب أن يربط الإثبات بالجهة المصدرة، وSystem Identity، وNamespace، والبيئة، والمصدر، والـDatabase، والـStorage، والجيل، والـCheckpoint، والـJournal، ونطاق التفويض.

لا تفرض Parent Generation أو Checkpoint على Genesis جديدة إذا لم يكن لهما معنى في تلك العملية.

افصل Logical Identity عن Physical Storage Identity وعن Provider IDs.

لا تعتبر Hash الملف دليلاً كافياً على المصدر أو التفويض.

لا تغير A403 أو A402 أو A418 أو أي Persisted Layout لتنفيذ هذا المقترح دون مراجعة منفصلة وموافقة محددة.

## Decision E — Anti-Rollback

أوافق على منع الرجوع إلى جيل قديم حتى لو كانت كل التواقيع فيه صحيحة.

أوافق على متطلبات:

- Monotonic Generation and Sequence.
- Previous Head binding.
- Fresh Current Head verification.
- Atomic concurrent transition.
- Anti-Replay.
- رفض الأدلة القديمة.
- عدم الاعتماد على Timestamp وحده.

اختر آلية التنفيذ بعد مراجعة القيود الموجودة، ولا تنشئ نظاماً موازياً إذا كان يمكن استخدام مكون معتمد.

## Decision F — Checkpoint and Existing Waves

أوافق على متطلبات ربط Checkpoint بآخر Journal transition فعلي، والتحقق من الالتزامات السابقة.

أريد المحافظة على عمل Waves 1–4 واستكماله، وليس إعادة بناء Journal أو Metadata أو Resource Accounting من الصفر.

يجب إعادة استخدام ما تم بناؤه في:

- Wave 1 — Cleanup and error preservation.
- Wave 2 — Metadata admission and first-effect wiring.
- Wave 3 — Markers, Recovery Metadata and checkpoint binding.
- Wave 4 — Retirement, refusal barriers and raw recovery handoff.

لا تنشئ Journal جديداً لمجرد أن Evidence Authority أصبح مستقلاً.

لا تعِد تفسير A403/A402/A418 أو R39 أو أي Persisted Layout.

استخدم Operation-Scoped Reconciliation عندما يكون الالتزام غير المحسوم محصوراً في عملية معينة. لكن إذا كانت سلطة Current Head أو هوية النظام نفسها غير موثوقة، فلا تفتح Reservation Admission.

UNKNOWN لا يتحول إلى ZERO أو Empty Success.

## Decision G — Layered Admission

أوافق على تقسيم الصلاحيات إلى:

1. Read-only Inspection.
2. Genesis / Recovery Execution.
3. Reservation Admission.
4. Operational Writes.

أوافق على أن Genesis أو Recovery لا تمنح صلاحية تشغيلية عامة.

يجب أن تقدم تصميماً للتهيئة الأولية المحدودة حتى لا نقع في Circular Dependency، لأن R5 يحتاج إلى الفحص الذي يجب أن تسمح به آلية التهيئة.

لا تنشئ Bootstrap Mode في المصدر قبل توضيح سلطته وحدوده.

هذا القرار يخص P2.12، ولا يعني إيقاف تطبيق RAHAL أو تعطيل وظائف المنتج المستقلة.

---

# PART 2 — NEW OWNER POLICY FOR LEGACY FILES AND MISSING AUTHORITY

هذا قرار مستقل وجديد مني بصفتي Owner.

أريد إنهاء مشكلة التعلق بالملفات القديمة التي لا نستطيع إثبات مصدرها أو صلاحيتها، وعدم إضاعة وقت المشروع في محاولة استعادة كل ملف تاريخي إلى ما لا نهاية.

أمنحك صلاحية دائمة، ضمن الضوابط التالية، لاستبعاد الملفات القديمة من المرجعية النشطة إذا:

- لم نستطع إثبات مصدرها أو سلطتها بعد بحث محدد ومعقول.
- تعارضت مع قرار أحدث ومعتمد.
- لم يعد لها استخدام أو مستهلك معروف.
- كانت نسخة مكررة أو مسودة قديمة بلا قيمة تشغيلية.
- كانت محاولة استعادتها غير مجدية أو ستستهلك وقتاً وجهداً غير متناسبين مع فائدتها.
- ظهرت أدلة كافية على أن إنشاء مرجع جديد صحيح ومعتمد هو المسار الأفضل.

لا أريد إعادة بحث شامل مرات متكررة دون ظهور دليل جديد.

## 2.1 Bounded Evidence Recovery

قبل تصنيف ملف قديم بأنه غير قابل للاستعادة:

نفذ بحثاً محدداً يتناسب مع أهمية الملف، يشمل عند الحاجة:

- المرجع الأصلي أو Owner Decision Register.
- المستودع الحالي والملفات المعروفة.
- Git history والمسارات المعروفة.
- Handoffs والـZIP archives.
- ملفات Library أو المرفقات المتاحة.
- الإشارات إلى اسم الملف وبصمته في الوثائق الأخرى.

وثق ما بحثت عنه، وأين بحثت، وما الذي وجدته، وما الذي لم تجده.

إذا لم يظهر دليل جديد بعد هذا البحث، توقف عن إعادة نفس البحث.

استخدم التصنيفات المناسبة مثل:

- MISSING_SOURCE.
- PROVENANCE_UNRECOVERABLE.
- UNVERIFIED.
- SUPERSEDED.
- RETIRED.
- QUARANTINED.

لا تدّعِ أن الملف لم يوجد في أي مكان بالعالم. قل إنه لم يُستعد من النطاق الذي جرى تدقيقه.

## 2.2 استبعاد المرجعية لا يعني محو التاريخ

أوافق على استبعاد ملف قديم من السلطة النشطة، لكن يجب الحفاظ على سجل يوضح:

- اسم الملف ومساره القديم.
- نوعه والغرض منه.
- SHA-256 والهوية التي أمكن إثباتها.
- سبب الاستبعاد.
- نطاق البحث الذي تم.
- هل كان معتمداً أصلاً أم مجرد Proposal أو Source Reference.
- القرار الذي استبعده.
- الملف البديل الذي حل محله.
- تاريخ اعتماد البديل وبصمته.

لا تعِد كتابة Git History لإخفاء ملف قديم أو Commit مجهول المصدر.

ولا تحذف Historical Evidence أو Journal أو Checkpoint أو Recovery Receipt لمجرد أنها غير مفهومة. استخدم QUARANTINED أو UNVERIFIED عندما لا نستطيع تحديد معناها.

## 2.3 إنشاء ملف بديل

عندما تقرر أن المرجع القديم لم يعد صالحاً أو لم يمكن استعادته، أريد منك إنشاء مرجع جديد بدلاً من تعطيل العمل إلى أجل غير محدد.

لكن يجب أن يكون البديل:

- له اسم ومعرف واضح.
- محفوظاً في المسار القياسي المناسب داخل المشروع.
- له Version وEffective Date حقيقيان.
- له Owner Approval واضح عند احتوائه على قرار يحتاج موافقة.
- له SHA-256.
- يذكر الملف أو الملفات السابقة التي يستبدلها.
- يوضح ما الذي تغير ولماذا.
- يفصل القرارات القديمة التي ثبتت عن النقاط الجديدة التي يقرها المالك.
- لا يدّعي أنه نسخة تاريخية مطابقة لملف مفقود.
- لا يعيد تفسير قرار قديم دون توضيح أنه قرار جديد يسري من تاريخ اعتماده.

أريد مرجعاً قانونياً/هندسياً واحداً لكل موضوع، وليس عشر نسخ متعارضة من نفس القرار.

## 2.4 قواعد حسب نوع الملف

افصل هذه الحالات:

### A. Owner Decisions and Architecture Documents

إذا تعذر استعادة مستند قديم يحمل قراراً أو صلاحية، يمكن استبعاده من السلطة الحالية وإنشاء مستند Owner Successor جديد.

يجب أن يحدد المستند الجديد ما هو معتمد سابقاً، وما هو جديد، وما هو مجهول، وما الذي أصبح superseded.

لا تنسب إلى المستند المفقود محتوى لم نقرأه أو نثبته.

### B. Source Code and Configuration

يمكن استبدال أو إزالة ملف مصدر قديم من المسار النشط بعد إثبات عدم وجود مستهلكات له، بما في ذلك:

- Static imports.
- Dynamic imports.
- Package exports.
- Build scripts.
- Test scripts.
- Replit workflows.
- GitHub workflows.
- Runtime references.
- Generated code.
- Persisted format dependencies.

أنشئ البديل واختبر توافقه قبل إزالة القديم من المسار التشغيلي.

احفظ before-image وSHA-256 وقرار الاستبدال وسجل التغيير.

### C. Historical Evidence and Operational Records

لا تستبدل تاريخاً مجهولاً بتاريخ جديد وتقدمه باعتباره مكافئاً.

إذا كان Receipt أو Journal أو Checkpoint أو Ownership/History record غير موثوق، اعزله واحفظ بصمته، وأضف تصحيحاً أو سجلاً جديداً موثقاً عند الحاجة.

لا تحول UNKNOWN إلى حقيقة جديدة.

### D. Duplicate and Obsolete Documents

يمكن اختيار نسخة Canonical واحدة، ووضع بقية النسخ تحت SUPERSEDED أو DUPLICATE أو ARCHIVED.

لا تحتفظ بعدة ملفات متعارضة باعتبارها سلطات متساوية.

### E. Secrets and Sensitive Data

لا تحفظ أسراراً أو Private Keys مكشوفة في أرشيف عادي.

ألغِ صلاحيتها ودوّرها عند الحاجة، ثم اتبع إجراء إزالة آمن ومناسب لحساسية البيانات.

هذه السياسة لا تتجاوز متطلبات الخصوصية أو الالتزامات القانونية أو سياسات الاحتفاظ.

## 2.5 تطبيق السياسة على A10 / A20 / A21

التدقيق السابق لم يستعد النصوص الأصلية الكاملة لـA10 §6 وA20 §13 وA21 §§4–10، رغم البحث الواسع الموثق.

لا أريد إعادة البحث نفسه من البداية دون دليل جديد.

أريد منك تطبيق Owner File Policy على هذه الحالة:

1. سجل هذه المراجع كـMISSING_SOURCE / NOT RECOVERED IN AUDITED CORPUS.
2. لا تستخدم الإشارات إليها داخل Source كأنها بديل عن نص القرار الأصلي.
3. لا تنسب إليها موافقة لم نستطع إثباتها.
4. اقترح إنشاء وثيقة Owner Authority Successor واحدة منظمة، تسري من تاريخ اعتمادها.
5. اجمع داخلها القرارات الحالية، وG1–G10، وGuard definitions، وRETAIN/REPLACE/DROP، والأسباب والأدلة.
6. اجعل لكل Guard تعريفاً وHash ومصدراً وInvariant وDisposition واضحاً.
7. تعامل مع الـ76 candidate entries الموجودة في التدقيق عبر جدول واحد منظم، بدلاً من إنشاء عشرات ملفات القرارات المنفصلة.
8. احتفظ بكل قرار سابق تم إثباته ولا تطلب مني إعادة اعتماده.
9. لا تقبل Guard تشغيلياً لمجرد وجوده في الملف الجديد.
10. لا تغير G1–G10 أو SQL أو تشغيل Guards قبل استكمال المراجعة والموافقة على التعريفات الدقيقة.

الملف الجديد يمكن أن يصبح المرجع الحالي، لكنه لا يدّعي استعادة التاريخ المفقود ولا يغير البايتات القديمة.

## 2.6 حدود هذه الصلاحية

هذه موافقة على سياسة Retire / Supersede / Replace للملفات والوثائق.

وليست إذناً مفتوحاً بحذف أي ملف أو بيانات أو تغيير أي نطاق محمي.

تبقى هذه القيود سارية:

- Health V9 وHealth V2 وTask #8.
- Phase 1/2 protected files.
- Persisted SQLite layouts.
- Git history.
- Main integration.
- Production database and migrations.
- Credentials and provider configuration.
- R2 and live external resources.

أي تغيير في هذه المجالات يحتاج نطاقاً وتفويضاً مستقلاً.

---

# PART 3 — WHAT I WANT YOU TO DO NEXT

أريد منك الآن إغلاق النقاش المعماري وتحويل هذه الموافقات إلى Owner Decision Resolution واضحة.

لا تنفذ Source Changes الآن.

لا تبدأ Genesis أو Recovery.

لا تفتح Admission.

لا تبدأ U3 أو U4.

لا تنفذ Git operations أو publication أو deployment.

نفذ المراجعة التالية فقط:

1. راجع هذا القرار مقابل Owner Decision Register وLOCKSTEP وجميع قيود Generation Registry / Admission Arbiter السابقة.
2. حدد القرارات القديمة التي تم الحفاظ عليها والقيود التي تم تعديلها.
3. صنف كل نقطة إلى OWNER-APPROVED أو ENGINEERING DESIGN أو OPEN EXTERNAL DEPENDENCY.
4. حدد ما إذا كان Current Head يمكن تنفيذه عبر سلطة موجودة أو يحتاج مكوناً جديداً.
5. قدم نموذج Clone النهائي مع فصل Logical Identity وPhysical Incarnation وNamespace.
6. قدم File Lifecycle Register موحداً، يبين الملفات التي يجب إبقاؤها أو استبعادها أو استبدالها أو عزلها.
7. قدم خطة واضحة للتعامل مع A10/A20/A21 والـ76 Guard candidates.
8. حدد العقد النهائي لـGenesis وRecovery وAdmission.
9. حدد حدود F02 وإثباتات إغلاقه، دون الادعاء بأن إغلاقه يغلق U2.
10. حدد أول حزمة تنفيذية صغيرة بعد مراجعة القرار، مع ملفاتها واختباراتها ومتطلبات قبولها، لكن لا تنفذها الآن.

## FINAL OWNER POSITION

أنا أوافق على الاتجاه المعماري الذي قدمته وعلى المبادئ الأربعة الأساسية.

وأوافق على سياسة استبعاد الملفات القديمة غير القابلة للإثبات أو غير المفيدة بعد بحث محدود وموثق، وإنشاء مرجع جديد معتمد ومنظم بدلاً من إضاعة وقت المشروع في استعادة غير مجدية.

أريد RAHAL أن يتقدم دون أن يضحّي بسلامة الهوية أو التاريخ أو الأدلة.

لا أريد إعادة بناء ما أنجزناه.

لا أريد إعادة نفس البحث بلا نهاية.

لا أريد ملفات قديمة غير موثوقة تتحكم في العمل الحالي.

ولا أريد أن يصبح ملف جديد ذريعة لادعاء تاريخ أو موافقة لم تحدث.

أنت الآن تملك موافقتي على هذه السياسة والاتجاه المعماري. راجعها هندسياً، ووضح أي تعارض متبقٍ، ثم قدم القرار النهائي المنظم والمسار التالي.
