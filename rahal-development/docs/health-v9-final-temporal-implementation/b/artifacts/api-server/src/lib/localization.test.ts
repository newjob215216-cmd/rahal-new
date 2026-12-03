import { describe, expect, it } from "vitest";
import { direction, enumText, localizedNumber, negotiateLocale, localizedUnit, text, type Locale } from "./localization";
import { renderPassportHtml } from "../routes/passport";
import { renderSaleHtml } from "../routes/saleListing";

function request(query: Record<string, string> = {}, accept = ""): any {
  return { query, get: (name: string) => name === "Accept-Language" ? accept : undefined };
}

describe("public localization", () => {
  it.each([
    ["en", "Document-associated record — independent verification not established.", "Workshop associated"],
    ["ar", "سجل مرتبط بمستند — لم يثبت التحقق المستقل.", "ورشة مرتبطة بالسجل"],
    ["tr", "Belgeyle ilişkili kayıt — bağımsız doğrulama sağlanmış değil.", "Servisle ilişkili"],
  ] as const)("keeps document assurance conservative and workshop association separate in %s", (locale, documentLabel, workshopLabel) => {
    expect(enumText(locale, "DOCUMENT_VERIFIED")).toBe(documentLabel);
    expect(enumText(locale, "WORKSHOP_ASSOCIATED")).toBe(workshopLabel);
    expect(enumText(locale, "WORKSHOP_VERIFIED")).not.toBe(workshopLabel);
    expect(enumText(locale, "unrecognized-code")).toBe("unrecognized-code");
  });
  it.each(["en", "ar", "tr"] as Locale[])("renders record-level document wording in Passport and sale without changing input values (%s)", (locale) => {
    const value = {
      identity: { manufacturer: "Honda", model: "CB", year: 2020, currentMileage: 1234 },
      attribution: "ignored",
      sale: { status: "ACTIVE" },
      sections: {
        maintenance: [{ completedAt: "2024-01-01", work: "oil", provenance: "DOCUMENT_VERIFIED", workshopId: "public-workshop" }],
        history: [{ type: "MAINTENANCE", eventAt: "2024-01-01", provenance: "DOCUMENT_VERIFIED" }],
        documents: [{ type: "receipt", name: "Receipt", mimeType: "application/pdf", provenance: "DOCUMENT_VERIFIED" }],
      },
    };
    const before = JSON.stringify(value);
    const label = enumText(locale, "DOCUMENT_VERIFIED");
    for (const html of [renderPassportHtml(value, "nonce", undefined, locale), renderSaleHtml(value, "nonce", locale)]) {
      expect(html.split(label)).toHaveLength(html.includes(text(locale, "saleAttribution")) ? 4 : 3);
      expect(html).not.toContain("DOCUMENT_VERIFIED");
      expect(html).not.toContain(enumText(locale, "WORKSHOP_VERIFIED"));
    }
    expect(JSON.stringify(value)).toBe(before);
    expect(value.sections.maintenance[0]).toMatchObject({ provenance: "DOCUMENT_VERIFIED", workshopId: "public-workshop" });
  });
  it("negotiates only supported locales deterministically", () => {
    expect(negotiateLocale(request({}, "fr-FR, tr-TR;q=.8"))).toBe("tr");
    expect(negotiateLocale(request({ lang: "ar-EG" }, "tr"))).toBe("ar");
    expect(negotiateLocale(request({}, "de"))).toBe("en");
  });
  it("provides RTL metadata and locale-aware values", () => {
    expect(direction("ar")).toBe("rtl");
    expect(text("tr", "maintenance")).toBe("Bakım");
    expect(localizedNumber(1234567, "de" as any)).toBe("1.234.567");
    expect(localizedUnit(1250, "kilometer", "en")).toContain("km");
  });
  it("renders translated public labels without invalid bdi markup in title", () => {
    const passport = renderPassportHtml({
      identity: { manufacturer: "Honda", model: "CB", year: 2020, currentMileage: 1234 },
      attribution: "ignored", sections: { maintenance: [{ completedAt: "2024-01-01", work: "oil", provenance: "OWNER_REPORTED" }], health: { overallStatus: "GOOD", overallScore: 9, evidenceCoverage: "GOOD", confidence: "GOOD" } },
    }, "nonce", undefined, "ar");
    expect(passport).toContain('<html lang="ar" dir="rtl">');
    expect(passport).not.toMatch(/<title>[^<]*<bdi/i);
    expect(passport).toContain("الصيانة");
    expect(passport).toContain("الحالة");
    expect(passport).toContain("جيد");
    const sale = renderSaleHtml({
      identity: { manufacturer: "Honda", model: "CB", year: 2020, currentMileage: 1234 },
      attribution: "ignored",
      sale: { status: "SOLD", description: "x" },
      sections: { health: { overallStatus: "GOOD", overallScore: 9, evidenceCoverage: "GOOD", confidence: "GOOD" } },
    }, "nonce", "tr");
    expect(sale).toContain('<html lang="tr" dir="ltr">');
    expect(sale).not.toMatch(/<title>[^<]*<bdi/i);
    expect(sale).toContain("Satış durumu");
    expect(sale).toContain("Güven");
    expect(sale).toContain("İyi");
  });
});