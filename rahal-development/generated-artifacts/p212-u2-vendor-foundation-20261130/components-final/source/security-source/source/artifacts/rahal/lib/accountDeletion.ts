import { customFetch } from "@workspace/api-client-react";

/** User-facing milestones are not provider receipts or internal worker codes. */
export function deletionOperationLabel(locale: string, category: string, status: string) {
  const language = locale.split("-")[0];
  const labels: Record<string, [string, string, string]> = {
    personal_conversations: ["Private conversations", "المحادثات الخاصة", "Özel konuşmalar"],
    personal_ai_drafts: ["Private drafts and voice transcripts", "المسودات الخاصة والنصوص الصوتية", "Özel taslaklar ve ses dökümleri"],
    personal_profile: ["Profile contact and display details", "بيانات الاتصال والعرض في الملف الشخصي", "Profil iletişim ve görünüm bilgileri"],
    expired_private_objects: ["Eligible expired private uploads", "الملفات الخاصة المنتهية المؤهلة", "Süresi dolan uygun özel yüklemeler"],
    clerk_identity: ["Sign-in account", "حساب تسجيل الدخول", "Oturum açma hesabı"],
    processor_cleanup: ["Copies held by service providers", "النسخ لدى مزوّدي الخدمة", "Hizmet sağlayıcılarındaki kopyalar"],
    backup_expiration: ["Backup expiration", "انتهاء مدة الاحتفاظ بالنسخ الاحتياطية", "Yedeklerin saklama süresinin dolması"],
    profile_audit_consent_billing: ["Audit, consent and financial retention", "الاحتفاظ بسجلات التدقيق والموافقة والفوترة", "Denetim, onay ve mali kayıtların saklanması"],
    shared_history_and_media: ["Independent motorcycle history and media", "سجل الدراجة المستقل ووسائطه", "Bağımsız motosiklet geçmişi ve medyası"],
    current_ownership: ["Current motorcycle ownership", "ملكية الدراجة الحالية", "Mevcut motosiklet sahipliği"],
    historical_ownership: ["Historical ownership records", "سجلات الملكية السابقة", "Geçmiş sahiplik kayıtları"],
    device_local_state: ["Copies on your devices", "النسخ على أجهزتك", "Cihazlarınızdaki kopyalar"],
    optional_processing: ["Optional data processing", "معالجة البيانات الاختيارية", "İsteğe bağlı veri işleme"],
    external_processors_and_backups: ["External copies and backups", "النسخ الخارجية والنسخ الاحتياطية", "Harici kopyalar ve yedekler"],
  };
  const state: Record<string, [string, string, string]> = {
    COMPLETED: ["Complete", "مكتمل", "Tamamlandı"],
    WAITING: ["Awaiting confirmation", "بانتظار التأكيد", "Onay bekleniyor"],
    BLOCKED: ["Not yet verified", "لم يتم التحقق بعد", "Henüz doğrulanmadı"],
    ACTION_REQUIRED: ["Action required", "يلزم اتخاذ إجراء", "İşlem gerekli"],
    NOT_APPLICABLE: ["Not applicable", "لا ينطبق", "Geçerli değil"],
  };
  const i = language === "ar" ? 1 : language === "tr" ? 2 : 0;
  return `${(labels[category] ?? ["Other account records", "سجلات حساب أخرى", "Diğer hesap kayıtları"])[i]}: ${
    (state[status] ?? state.BLOCKED)[i]}`;
}

export type AccountDeletionStatus = {
  id: string;
  status: "REQUESTED" | "PROCESSING" | "ACTION_REQUIRED" | "BLOCKED" | "FAILED";
  deletionComplete: boolean;
  lifecycleState: "DELETION_REQUESTED" | "DELETION_PENDING" | "DELETED";
  recoveryUntil: string | null;
  serverTime: string;
  canCancel: boolean;
  legacyReviewRequired: boolean;
  operations: Array<{ category: string; status: string; reason: string; evidence_count: number }>;
  recoveryMotorcycles?: Array<{ id: string; revision: number; model: string }>;
};
export type PurchaseChannel = "APPLE" | "GOOGLE" | "WEBSITE" | "UNKNOWN";
export const getAccountDeletion = () =>
  customFetch<{ request: AccountDeletionStatus | null; purchaseChannels: PurchaseChannel[] }>(
    "/api/account/deletion", { method: "GET" });
export type DeletionAcknowledgement = { accepted: true } & (
  | { statusAvailable: true; request: AccountDeletionStatus }
  | { statusAvailable: false; request: null; code: "DELETION_STATUS_UNAVAILABLE" }
);
export const requestAccountDeletion = () =>
  customFetch<DeletionAcknowledgement>("/api/account/deletion", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ confirmation: "DELETE MY ACCOUNT", disclosureVersion: "2026-11-24.1" }),
  });
export const cancelAccountDeletion = (requestId: string) =>
  customFetch<{ lifecycleState: "ACTIVE" }>("/api/account/deletion/cancel", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestId }),
  });

type ExportPage = {
  profile: { email: string; username: string | null; displayName: string | null };
  messages: Array<{ id: string; content: string }>;
  nextCursor: string | null;
};
export async function collectPersonalExport(stillCurrent: () => boolean) {
  let cursor: string | null = null;
  let profile: ExportPage["profile"] | undefined;
  const messages: ExportPage["messages"] = [];
  const seen = new Set<string>();
  for (let pages = 0, size = 0; pages < 250; pages++) {
    if (!stillCurrent()) throw new Error("EXPORT_IDENTITY_CHANGED");
    const page: ExportPage = await customFetch<ExportPage>(
      `/api/account/deletion/export${cursor ? `?after=${encodeURIComponent(cursor)}` : ""}`, { method: "GET" });
    if (!stillCurrent()) throw new Error("EXPORT_IDENTITY_CHANGED");
    profile ??= page.profile;
    messages.push(...page.messages);
    size += JSON.stringify(page.messages).length;
    if (size > 4_000_000) throw new Error("EXPORT_TOO_LARGE");
    if (!page.nextCursor) return JSON.stringify({ profile, privateChatMessages: messages }, null, 2);
    if (seen.has(page.nextCursor)) throw new Error("EXPORT_PAGINATION_INVALID");
    seen.add(page.nextCursor);
    cursor = page.nextCursor;
  }
  throw new Error("EXPORT_TOO_LARGE");
}

export function recoveryRemaining(status: AccountDeletionStatus, receivedAt: number, now: number) {
  if (!status.recoveryUntil || status.lifecycleState !== "DELETION_PENDING") return null;
  const serverWindow = Date.parse(status.recoveryUntil) - Date.parse(status.serverTime);
  if (!Number.isFinite(serverWindow)) return null;
  return Math.max(0, serverWindow - Math.max(0, now - receivedAt));
}
export const recoverDeletionMotorcycle = (id: string, revision: number) =>
  customFetch(`/api/motorcycles/${encodeURIComponent(id)}/restore`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ expectedRevision: revision, deletionRecovery: true }),
  });

const messages = {
  en: {
    disclosure: "Requesting deletion restricts your account and signs out existing sessions. Sign in again to check status or cancel before the recovery deadline. After the deadline, private chats and eligible expired private uploads enter cleanup. Motorcycle identity, Passport, verified maintenance, workshop evidence and lawful ownership history stay intact. Deletion does not transfer a motorcycle or cancel a subscription. Other data is not marked deleted while required cleanup is blocked.",
    confirm: "Type DELETE MY ACCOUNT to confirm the request.",
    submit: "Confirm deletion request",
    inspect: "Refresh deletion status",
    incomplete: "Deletion is not complete. Check the status and any remaining cleanup below.",
    error: "Unable to confirm the request. Refresh server status before trying again. A pending request may already exist.",
    reauth: "Recent identity verification is required. Sign out, sign in again, then return here and confirm within 10 minutes.",
    unavailable: "Deletion status could not be loaded. Do not assume deletion has completed.",
    acceptedUnavailable: "Your deletion request was accepted. Status is temporarily unavailable. Sign in again and refresh to see the current state.",
    accepted: "Deletion requested. Sign in again to check status or recover the account.",
    requested: "Deletion requested. Existing sessions are being signed out.",
    pending: "Deletion pending",
    blocked: "The cancellation deadline passed. Required cleanup is not complete.",
    legacy: "This earlier request has no verified recovery deadline. Automatic processing is paused.",
    deleted: "Account deletion complete.",
    cancel: "Cancel deletion",
    canceled: "Deletion canceled. Account access is restored. Optional consent was not re-enabled.",
    cancelError: "Cancellation was not confirmed. Refresh the current status.",
    signIn: "Sign out and verify identity again",
    export: "Export profile and private chat messages",
    exportError: "The private export could not be completed. Nothing was partially shared.",
    recovery: "Time to cancel",
    day: "d",
    hour: "h",
    minute: "m",
    billing: "Deleting your account does not cancel subscriptions. Manage them where you originally purchased them.",
    channels: { APPLE: "Apple: Settings → Apple Account → Subscriptions.", GOOGLE: "Google Play: Payments & subscriptions → Subscriptions.", WEBSITE: "Website: Cancel through the account or billing portal where you bought it.", UNKNOWN: "Check your original purchase receipt for cancellation instructions." },
  },
  ar: {
    disclosure: "يقيّد طلب الحذف نشاط الحساب وينهي الجلسات الحالية. سجّل الدخول مرة أخرى للتحقق من الحالة أو الإلغاء قبل الموعد النهائي. بعده يبدأ تنظيف المحادثات الخاصة والملفات الخاصة المنتهية المؤهلة. تبقى هوية الدراجة وجوازها وسجل الصيانة الموثق وأدلة الورش وتاريخ الملكية. الحذف لا ينقل ملكية الدراجة ولا يلغي اشتراكاً. لن نعرض الحذف على أنه مكتمل ما دامت هناك عمليات لازمة لم تنتهِ.",
    confirm: "اكتب DELETE MY ACCOUNT ثم أكّد مرة واحدة. قد يؤدي ذلك إلى حذف محادثاتك الخاصة نهائياً.",
    submit: "تأكيد طلب الحذف",
    inspect: "تحديث حالة الحذف",
    incomplete: "الحذف غير مكتمل. تظل المعالجة الاختيارية الجديدة محظورة. راجع الفئات أدناه. للدراجات الحالية، استخدم نقل الملكية الموجود في المرآب ثم أعد المعالجة.",
    error: "تعذر تأكيد الطلب. حدّث حالة الخادم قبل المحاولة مجدداً؛ ربما يوجد طلب معلّق بالفعل.",
    reauth: "يلزم التحقق الحديث من الهوية. سجّل الخروج ثم الدخول مجدداً، وعد إلى هنا وأكّد خلال 10 دقائق.",
    unavailable: "تعذر تحميل حالة الحذف. لا تفترض اكتمال الحذف.",
    acceptedUnavailable: "تم قبول طلب الحذف. الحالة غير متاحة مؤقتاً. سجّل الدخول مجدداً وحدّث الحالة.",
    accepted: "تم طلب الحذف. سجّل الدخول مجدداً للتحقق من الحالة أو استعادة الحساب.",
    requested: "تم طلب الحذف. يجري إنهاء الجلسات الحالية.",
    pending: "الحذف قيد الانتظار", blocked: "انتهت مهلة الإلغاء ولم يكتمل التنظيف.",
    legacy: "لا توجد مهلة استرداد مؤكدة لهذا الطلب السابق. المعالجة التلقائية متوقفة.",
    deleted: "اكتمل حذف الحساب.", cancel: "إلغاء الحذف",
    canceled: "أُلغي الحذف وعاد الوصول إلى الحساب. لم تُفعّل الموافقات الاختيارية مجدداً.",
    cancelError: "لم يتأكد الإلغاء. حدّث الحالة.",
    signIn: "تسجيل الخروج والتحقق من الهوية مجدداً", export: "تصدير الملف الشخصي والرسائل الخاصة",
    exportError: "تعذر إكمال التصدير. لم تُشارك بيانات جزئية.",
    recovery: "الوقت المتبقي للإلغاء", day: "يوم", hour: "س", minute: "د",
    billing: "لا يلغي حذف الحساب الاشتراكات. أدرها من مكان الشراء الأصلي.",
    channels: { APPLE: "Apple: الإعدادات ← حساب Apple ← الاشتراكات.", GOOGLE: "Google Play: الدفعات والاشتراكات ← الاشتراكات.", WEBSITE: "الموقع: ألغِ الاشتراك من بوابة الدفع التي اشتريت منها.", UNKNOWN: "راجع إيصال الشراء الأصلي لمعرفة طريقة الإلغاء." },
  },
  tr: {
    disclosure: "Silme isteği hesap etkinliğini kısıtlar ve mevcut oturumları kapatır. Durumu kontrol etmek veya süre dolmadan iptal etmek için tekrar giriş yapın. Süre dolunca özel sohbetler ve uygun, süresi geçmiş yüklemeler temizlenir. Motosiklet kimliği, Pasaport, doğrulanmış bakım, servis kanıtları ve sahiplik geçmişi korunur. Silme, motosikleti devretmez ve abonelikleri iptal etmez. Zorunlu işlemler bekliyorsa silme tamamlandı olarak gösterilmez.",
    confirm: "DELETE MY ACCOUNT yazın ve bir kez onaylayın. Özel sohbetleriniz kalıcı olarak silinebilir.",
    submit: "Silme talebini onayla",
    inspect: "Silme durumunu yenile",
    incomplete: "Silme tamamlanmadı. Yeni isteğe bağlı işleme engellidir. Aşağıdaki kategorileri inceleyin. Mevcut motosikletleri garajdaki devir işlemiyle devredin, sonra işlemeyi yeniden deneyin.",
    error: "Talep doğrulanamadı. Tekrar denemeden önce sunucu durumunu yenileyin; bekleyen bir talep zaten olabilir.",
    reauth: "Yakın zamanda kimlik doğrulaması gerekir. Çıkış yapıp yeniden giriş yapın; buraya dönüp 10 dakika içinde onaylayın.",
    unavailable: "Silme durumu yüklenemedi. Silmenin tamamlandığını varsaymayın.",
    acceptedUnavailable: "Silme talebiniz kabul edildi. Durum geçici olarak kullanılamıyor. Tekrar giriş yapıp yenileyin.",
    accepted: "Silme talebiniz alındı. Durumu kontrol etmek veya hesabı kurtarmak için yeniden giriş yapın.",
    requested: "Silme talebi alındı. Mevcut oturumlar kapatılıyor.",
    pending: "Silme bekliyor", blocked: "İptal süresi doldu. Gerekli temizleme tamamlanmadı.",
    legacy: "Bu eski talebin doğrulanmış bir kurtarma süresi yok. Otomatik işlem duraklatıldı.",
    deleted: "Hesap silindi.", cancel: "Silmeyi iptal et",
    canceled: "Silme iptal edildi. Hesap erişimi açıldı. İsteğe bağlı izinler yeniden verilmedi.",
    cancelError: "İptal doğrulanamadı. Durumu yenileyin.",
    signIn: "Çıkış yap ve kimliğini tekrar doğrula", export: "Profili ve özel mesajları dışa aktar",
    exportError: "Dışa aktarma tamamlanamadı. Kısmi veri paylaşılmadı.",
    recovery: "İptal için kalan süre", day: "g", hour: "sa", minute: "dk",
    billing: "Hesabı silmek abonelikleri iptal etmez. Aboneliği satın aldığınız yerden yönetin.",
    channels: { APPLE: "Apple: Ayarlar → Apple Hesabı → Abonelikler.", GOOGLE: "Google Play: Ödemeler ve abonelikler → Abonelikler.", WEBSITE: "Web: Satın aldığınız hesap veya ödeme portalından iptal edin.", UNKNOWN: "İptal adımları için satın alma makbuzunuza bakın." },
  },
};
export function accountDeletionMessages(locale: string) {
  return locale.startsWith("ar") || locale === "sa" ? messages.ar : locale === "tr" ? messages.tr : messages.en;
}
/** A missing detail snapshot never clears previously loaded status or implies erasure. */
export function deletionAcknowledgementState(
  response: DeletionAcknowledgement, previous: AccountDeletionStatus | null, locale: string,
) {
  const copy = accountDeletionMessages(locale);
  return {
    status: response.statusAvailable ? response.request : previous,
    message: response.statusAvailable ? copy.accepted : copy.acceptedUnavailable,
  };
}
