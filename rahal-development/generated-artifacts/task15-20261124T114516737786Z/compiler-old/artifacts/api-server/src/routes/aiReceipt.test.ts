import { describe, expect, it } from "vitest";
import { parseReceiptOcr } from "../lib/receiptOcr";
import { validateReceiptImage } from "./aiReceipt";

describe("receipt OCR parser", () => {
  it("accepts the bounded structured contract", () => {
    const value = parseReceiptOcr({
      issuer: "Rahal Motors",
      invoiceNumber: "INV-42",
      receiptDate: "2026-09-19",
      total: "120.00",
      currency: "SAR",
      completedMileage: 1250,
      work: "Oil and filter replacement",
    });
    expect(value.completedMileage).toBe(1250);
    expect(value.work).toBe("Oil and filter replacement");
  });

  it("rejects guessed or incomplete values", () => {
    expect(() => parseReceiptOcr({ issuer: "Unknown", completedMileage: -1 })).toThrow(/required receipt fields/);
  });

  it("requires the WEBP signature and rejects extreme decoded dimensions", () => {
    expect(() => validateReceiptImage(Buffer.from("RIFFxxxxNOPE"), "image/webp")).toThrow(/does not match/);
    const png = Buffer.alloc(33);
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(png);
    Buffer.from("IHDR").copy(png, 12);
    png.writeUInt32BE(100000, 16);
    png.writeUInt32BE(100000, 20);
    expect(() => validateReceiptImage(png, "image/png")).toThrow(/dimensions/);
  });
});