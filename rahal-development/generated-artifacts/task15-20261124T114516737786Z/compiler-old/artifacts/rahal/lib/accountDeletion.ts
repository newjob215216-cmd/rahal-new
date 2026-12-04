import { customFetch } from "@workspace/api-client-react";

export type AccountDeletionStatus = {
  id: string;
  status: "REQUESTED" | "PROCESSING" | "ACTION_REQUIRED" | "BLOCKED" | "FAILED";
  deletionComplete: false;
  operations: Array<{ category: string; status: string; reason: string; evidence_count: number }>;
  recoveryMotorcycles?: Array<{ id: string; revision: number; model: string }>;
};
export const getAccountDeletion = () =>
  customFetch<{ request: AccountDeletionStatus | null }>("/api/account/deletion", { method: "GET" });
export type DeletionAcknowledgement = { accepted: true } & (
  | { statusAvailable: true; request: AccountDeletionStatus }
  | { statusAvailable: false; request: null; code: "DELETION_STATUS_UNAVAILABLE" }
);
export const requestAccountDeletion = () =>
  customFetch<DeletionAcknowledgement>("/api/account/deletion", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ confirmation: "DELETE MY ACCOUNT", disclosureVersion: "2026-10-26.1" }),
  });
export const recoverDeletionMotorcycle = (id: string, revision: number) =>
  customFetch(`/api/motorcycles/${encodeURIComponent(id)}/restore`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ expectedRevision: revision, deletionRecovery: true }),
  });

const messages = {
  en: {
    disclosure: "This requests account deletion and immediately blocks new AI, media uploads and offline writes. Private chat is deleted; eligible expired private uploads enter verified cleanup. Current motorcycles must use the existing ownership-transfer process. Shared history and personal media, profile/audit/consent/payment records, identity, device copies, processors and backups require further disposition. This release cannot complete all categories and will report blockers—not claim full deletion. Store subscriptions are not automatically cancelled. Sign out and sign in again within 10 minutes before confirming.",
    confirm: "Type DELETE MY ACCOUNT, then confirm once. This can permanently delete your private chats.",
    submit: "Confirm deletion request / retry processing",
    inspect: "Refresh deletion status",
    incomplete: "Deletion is not complete. New optional processing remains blocked. Review the categories below. For current motorcycles, use the existing transfer action in the garage; then retry processing.",
    error: "Unable to confirm the request. Refresh server status before trying again. A pending request may already exist.",
    reauth: "Recent identity verification is required. Sign out, sign in again, then return here and confirm within 10 minutes.",
    unavailable: "Deletion status could not be loaded. Do not assume deletion has completed.",
    acceptedUnavailable: "Your deletion request is accepted and new optional processing is blocked. Detailed status is temporarily unavailable. Refresh status or retry processing; deletion is not complete.",
  },
  ar: {
    disclosure: "يبدأ هذا طلب حذف الحساب ويحظر فوراً الذكاء الاصطناعي ورفع الوسائط والكتابة غير المتصلة الجديدة. تُحذف المحادثات الخاصة وتدخل الملفات الخاصة المنتهية المؤهلة مسار التنظيف المتحقق منه. يجب استخدام نقل الملكية الحالي للدراجات المملوكة. يتطلب السجل المشترك والوسائط الشخصية وبيانات الملف والتدقيق والموافقة والدفع والهوية ونسخ الجهاز والمعالجين والنسخ الاحتياطية قرارات إضافية. لا يستطيع هذا الإصدار إكمال جميع الفئات وسيعرض العوائق بدلاً من ادعاء الحذف الكامل. لا تُلغى اشتراكات المتجر تلقائياً. سجّل الخروج ثم الدخول مجدداً خلال 10 دقائق قبل التأكيد.",
    confirm: "اكتب DELETE MY ACCOUNT ثم أكّد مرة واحدة. قد يؤدي ذلك إلى حذف محادثاتك الخاصة نهائياً.",
    submit: "تأكيد طلب الحذف / إعادة المعالجة",
    inspect: "تحديث حالة الحذف",
    incomplete: "الحذف غير مكتمل. تظل المعالجة الاختيارية الجديدة محظورة. راجع الفئات أدناه. للدراجات الحالية، استخدم نقل الملكية الموجود في المرآب ثم أعد المعالجة.",
    error: "تعذر تأكيد الطلب. حدّث حالة الخادم قبل المحاولة مجدداً؛ ربما يوجد طلب معلّق بالفعل.",
    reauth: "يلزم التحقق الحديث من الهوية. سجّل الخروج ثم الدخول مجدداً، وعد إلى هنا وأكّد خلال 10 دقائق.",
    unavailable: "تعذر تحميل حالة الحذف. لا تفترض اكتمال الحذف.",
    acceptedUnavailable: "تم قبول طلب الحذف وحظر المعالجة الاختيارية الجديدة. الحالة التفصيلية غير متاحة مؤقتاً. حدّث الحالة أو أعد المعالجة؛ الحذف غير مكتمل.",
  },
  tr: {
    disclosure: "Bu işlem hesap silme talebi oluşturur ve yeni yapay zekâ, medya yükleme ve çevrimdışı yazmaları hemen engeller. Özel sohbetler silinir; uygun süresi dolmuş özel yüklemeler doğrulanmış temizliğe alınır. Mevcut motosikletler için var olan sahiplik devri kullanılmalıdır. Ortak geçmiş/kişisel medya, profil/denetim/izin/ödeme, kimlik, cihaz kopyaları, sağlayıcılar ve yedekler için ek kararlar gerekir. Bu sürüm tüm kategorileri tamamlayamaz; tam silinme iddiası yerine engelleri gösterir. Mağaza abonelikleri otomatik iptal edilmez. Onaylamadan önce çıkış yapıp 10 dakika içinde yeniden giriş yapın.",
    confirm: "DELETE MY ACCOUNT yazın ve bir kez onaylayın. Özel sohbetleriniz kalıcı olarak silinebilir.",
    submit: "Silme talebini onayla / işlemeyi yeniden dene",
    inspect: "Silme durumunu yenile",
    incomplete: "Silme tamamlanmadı. Yeni isteğe bağlı işleme engellidir. Aşağıdaki kategorileri inceleyin. Mevcut motosikletleri garajdaki devir işlemiyle devredin, sonra işlemeyi yeniden deneyin.",
    error: "Talep doğrulanamadı. Tekrar denemeden önce sunucu durumunu yenileyin; bekleyen bir talep zaten olabilir.",
    reauth: "Yakın zamanda kimlik doğrulaması gerekir. Çıkış yapıp yeniden giriş yapın; buraya dönüp 10 dakika içinde onaylayın.",
    unavailable: "Silme durumu yüklenemedi. Silmenin tamamlandığını varsaymayın.",
    acceptedUnavailable: "Silme talebiniz kabul edildi ve yeni isteğe bağlı işleme engellendi. Ayrıntılı durum geçici olarak kullanılamıyor. Durumu yenileyin veya işlemeyi yeniden deneyin; silme tamamlanmadı.",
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
    message: response.statusAvailable ? copy.incomplete : copy.acceptedUnavailable,
  };
}
