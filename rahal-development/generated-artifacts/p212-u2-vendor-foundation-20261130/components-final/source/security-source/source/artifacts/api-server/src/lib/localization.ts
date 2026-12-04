import type { Request } from "express";

export type Locale = "en" | "ar" | "tr";

const supported: Locale[] = ["en", "ar", "tr"];
const messages: Record<Locale, Record<string, string>> = {
  en: {
    auth: "Authentication required", notFound: "Not found", internal: "Internal server error",
    passport: "RAHAL Passport", sale: "RAHAL Sale Page", unavailable: "Passport unavailable",
    unavailableSale: "Sale Page unavailable", unavailableDetail: "This link is unavailable.",
    maintenance: "Maintenance", parts: "Parts", history: "History", incidents: "Incidents",
    documents: "Documents", health: "RAHAL Health", seller: "Seller information", status: "Status",
    evidenceCoverage: "Evidence coverage", confidence: "Confidence", sellerLabel: "Seller",
    saleStatus: "Sale status", mileage: "Mileage", contact: "Contact seller", score: "Score",
    insufficient: "Insufficient Evidence", open: "Open in RAHAL", readonlyPassport: "Read-only RAHAL Motorcycle Passport",
    readonlySale: "Read-only RAHAL Sale Page", attribution: "Based on records maintained by RAHAL",
    saleAttribution: "RAHAL presents records maintained by the seller and RAHAL",
    inspection: "This is not a professional mechanical inspection.",
    tooMany: "Too many requests", wait: "Please wait before trying this link again.",
    ACTIVE: "ACTIVE", SOLD: "SOLD", DRAFT: "DRAFT", ARCHIVED: "ARCHIVED", REVOKED: "REVOKED",
    OWNER_REPORTED: "OWNER_REPORTED", WORKSHOP_VERIFIED: "WORKSHOP_VERIFIED", DOCUMENT_VERIFIED: "Document-associated record — independent verification not established.",
    WORKSHOP_ASSOCIATED: "Workshop associated",
    SYSTEM_GENERATED: "SYSTEM_GENERATED", MIXED_EVIDENCE: "MIXED_EVIDENCE", UNKNOWN: "UNKNOWN",
    GOOD: "GOOD", AT_RISK: "AT_RISK", CRITICAL: "CRITICAL", DAMAGE: "DAMAGE", INCIDENT: "INCIDENT",
  },
  ar: {
    auth: "المصادقة مطلوبة", notFound: "غير موجود", internal: "خطأ داخلي في الخادم",
    passport: "جواز RAHAL", sale: "صفحة بيع RAHAL", unavailable: "جواز RAHAL غير متاح",
    unavailableSale: "صفحة البيع غير متاحة", unavailableDetail: "هذا الرابط غير متاح.",
    maintenance: "الصيانة", parts: "القطع", history: "السجل", incidents: "الحوادث",
    documents: "المستندات", health: "صحة RAHAL", seller: "معلومات البائع", status: "الحالة",
    evidenceCoverage: "تغطية الأدلة", confidence: "الثقة", sellerLabel: "البائع",
    saleStatus: "حالة البيع", mileage: "المسافة", contact: "التواصل مع البائع", score: "النتيجة",
    insufficient: "أدلة غير كافية", open: "فتح في RAHAL", readonlyPassport: "جواز دراجة RAHAL للقراءة فقط",
    readonlySale: "صفحة بيع RAHAL للقراءة فقط", attribution: "استناداً إلى سجلات يحتفظ بها RAHAL",
    saleAttribution: "تقدم RAHAL سجلات يحتفظ بها البائع وRAHAL", inspection: "هذه ليست معاينة ميكانيكية احترافية.",
    tooMany: "طلبات كثيرة جداً", wait: "يرجى الانتظار قبل إعادة محاولة هذا الرابط.",
    ACTIVE: "نشط", SOLD: "مباع", DRAFT: "مسودة", ARCHIVED: "مؤرشف", REVOKED: "ملغى",
    OWNER_REPORTED: "أفاد به المالك", WORKSHOP_VERIFIED: "تم التحقق من الورشة", DOCUMENT_VERIFIED: "سجل مرتبط بمستند — لم يثبت التحقق المستقل.",
    WORKSHOP_ASSOCIATED: "ورشة مرتبطة بالسجل",
    SYSTEM_GENERATED: "منشأ من النظام", MIXED_EVIDENCE: "أدلة مختلطة", UNKNOWN: "غير معروف",
    GOOD: "جيد", AT_RISK: "بحاجة إلى انتباه", CRITICAL: "حرج", DAMAGE: "ضرر", INCIDENT: "حادث",
  },
  tr: {
    auth: "Kimlik doğrulama gerekli", notFound: "Bulunamadı", internal: "Sunucu iç hatası",
    passport: "RAHAL Pasaportu", sale: "RAHAL Satış Sayfası", unavailable: "Pasaport kullanılamıyor",
    unavailableSale: "Satış sayfası kullanılamıyor", unavailableDetail: "Bu bağlantı kullanılamıyor.",
    maintenance: "Bakım", parts: "Parçalar", history: "Geçmiş", incidents: "Olaylar",
    documents: "Belgeler", health: "RAHAL Sağlık", seller: "Satıcı bilgileri", status: "Durum",
    evidenceCoverage: "Kanıt kapsamı", confidence: "Güven", sellerLabel: "Satıcı",
    saleStatus: "Satış durumu", mileage: "Kilometre", contact: "Satıcıyla iletişim", score: "Puan",
    insufficient: "Yetersiz kanıt", open: "RAHAL'da aç", readonlyPassport: "Salt okunur RAHAL Motosiklet Pasaportu",
    readonlySale: "Salt okunur RAHAL Satış Sayfası", attribution: "RAHAL tarafından tutulan kayıtlara dayanır",
    saleAttribution: "RAHAL, satıcı ve RAHAL tarafından tutulan kayıtları sunar", inspection: "Bu profesyonel bir mekanik muayene değildir.",
    tooMany: "Çok fazla istek", wait: "Bu bağlantıyı tekrar denemeden önce lütfen bekleyin.",
    ACTIVE: "Etkin", SOLD: "Satıldı", DRAFT: "Taslak", ARCHIVED: "Arşivlendi", REVOKED: "İptal edildi",
    OWNER_REPORTED: "Sahip bildirdi", WORKSHOP_VERIFIED: "Servis doğruladı", DOCUMENT_VERIFIED: "Belgeyle ilişkili kayıt — bağımsız doğrulama sağlanmış değil.",
    WORKSHOP_ASSOCIATED: "Servisle ilişkili",
    SYSTEM_GENERATED: "Sistem tarafından oluşturuldu", MIXED_EVIDENCE: "Karma kanıt", UNKNOWN: "Bilinmiyor",
    GOOD: "İyi", AT_RISK: "Riskli", CRITICAL: "Kritik", DAMAGE: "Hasar", INCIDENT: "Olay",
  },
};

export function negotiateLocale(req: Request): Locale {
  const requested = String(req.query.locale ?? req.query.lang ?? "").toLowerCase().split(/[-_]/)[0];
  if (supported.includes(requested as Locale)) return requested as Locale;
  const header = req.get("Accept-Language") ?? "";
  const preferences = header.split(",").map((part, index) => {
    const [raw, ...params] = part.trim().split(";");
    const q = Number(params.find((param) => param.trim().startsWith("q="))?.trim().slice(2) ?? "1");
    return { code: raw.toLowerCase().split(/[-_]/)[0], q: Number.isFinite(q) ? q : 0, index };
  }).filter((item) => item.q > 0).sort((a, b) => b.q - a.q || a.index - b.index);
  for (const { code } of preferences) if (supported.includes(code as Locale)) return code as Locale;
  return "en";
}
export function direction(locale: Locale): "ltr" | "rtl" { return locale === "ar" ? "rtl" : "ltr"; }
export function text(locale: Locale, key: string): string { return messages[locale][key] ?? messages.en[key] ?? key; }
export function enumText(locale: Locale, value: unknown): string {
  const key = String(value ?? "");
  return messages[locale][key] ?? key;
}
export function localizedNumber(value: unknown, locale: Locale): string {
  const n = Number(value);
  return Number.isFinite(n) ? new Intl.NumberFormat(locale).format(n) : String(value ?? "");
}
export function localizedUnit(value: unknown, unit: "kilometer" | "celsius", locale: Locale): string {
  const n = Number(value);
  return Number.isFinite(n) ? new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "short" }).format(n) : String(value ?? "");
}
export function localizedDate(value: unknown, locale: Locale): string {
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? String(value ?? "") : new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);
}