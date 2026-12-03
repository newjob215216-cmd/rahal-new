import { describe, expect, it } from "vitest";
import { direction, localizedNumber, negotiateLocale, localizedUnit, text } from "./localization";
import { renderPassportHtml } from "../routes/passport";
import { renderSaleHtml } from "../routes/saleListing";

function request(query: Record<string, string> = {}, accept = ""): any {
  return { query, get: (name: string) => name === "Accept-Language" ? accept : undefined };
}

describe("public localization", () => {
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