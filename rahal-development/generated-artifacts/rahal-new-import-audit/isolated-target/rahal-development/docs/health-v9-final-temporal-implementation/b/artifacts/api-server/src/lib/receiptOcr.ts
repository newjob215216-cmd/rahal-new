export type ReceiptOcr = {
  issuer: string;
  invoiceNumber: string;
  receiptDate: string;
  total: string;
  currency: string;
  completedMileage: number;
  work: string;
};

export function parseReceiptOcr(value: unknown): ReceiptOcr {
  if (!value || typeof value !== "object") throw Object.assign(new Error("OCR returned invalid data"), { code: "OCR_INVALID_RESPONSE" });
  const raw = value as Record<string, unknown>;
  const mileage = Number(raw.completedMileage);
  const result = {
    issuer: String(raw.issuer ?? "").trim().slice(0, 200),
    invoiceNumber: String(raw.invoiceNumber ?? "").trim().slice(0, 120),
    receiptDate: String(raw.receiptDate ?? "").trim().slice(0, 40),
    total: String(raw.total ?? "").trim().slice(0, 40),
    currency: String(raw.currency ?? "").trim().slice(0, 12),
    completedMileage: mileage,
    work: String(raw.work ?? raw.serviceDescription ?? "").trim().slice(0, 1000),
  };
  if (!result.issuer || !result.invoiceNumber || !result.receiptDate || !result.total || !result.currency ||
    !result.work || !Number.isSafeInteger(mileage) || mileage < 0) {
    throw Object.assign(new Error("OCR did not provide the required receipt fields"), { code: "OCR_INVALID_RESPONSE" });
  }
  if (Number.isNaN(new Date(result.receiptDate).getTime())) throw Object.assign(new Error("OCR returned an invalid receipt date"), { code: "OCR_INVALID_RESPONSE" });
  return result;
}