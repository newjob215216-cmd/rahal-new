import { describe, expect, it } from "vitest";
import { isPrivateObjectPath, PRIVATE_UPLOAD_CONTENT_TYPES, PRIVATE_UPLOAD_MAX_BYTES } from "../lib/objectStorage";
import { accountDeletePlan, privateAttachmentClaimPath } from "../lib/privateHistory";

describe("Phase 16 storage and account data boundaries", () => {
  it("accepts only canonical private upload references", () => {
    expect(isPrivateObjectPath("/objects/uploads/0123456789abcdef")).toBe(true);
    expect(isPrivateObjectPath("/objects/uploads/with-dashes")).toBe(true);
    for (const path of [
      "/objects/other-bucket/object",
      "/objects/uploads/../private",
      "/objects/uploads/a/b",
      "/objects/uploads/%2e%2e%2fsecret",
      "/objects/uploads/",
      "objects/uploads/object",
    ]) {
      expect(isPrivateObjectPath(path)).toBe(false);
    }
  });

  it("keeps the upload contract bounded to approved media", () => {
    expect(PRIVATE_UPLOAD_MAX_BYTES).toBe(10 * 1024 * 1024);
    expect(PRIVATE_UPLOAD_CONTENT_TYPES.has("image/jpeg")).toBe(true);
    expect(PRIVATE_UPLOAD_CONTENT_TYPES.has("text/html")).toBe(false);
  });

  it("does not permit an attachment claim to widen the storage namespace", () => {
    expect(() => privateAttachmentClaimPath(null, "/objects/uploads/ok")).not.toThrow();
    expect(() => privateAttachmentClaimPath(null, "/objects/uploads/../../other")).toThrow();
    expect(() => privateAttachmentClaimPath(null, "/objects/private/other")).toThrow();
  });

  it("cleans claims before deleting motorcycles", () => {
    expect(accountDeletePlan.indexOf("uploadClaims")).toBeLessThan(accountDeletePlan.indexOf("motorcycles"));
    expect(accountDeletePlan.indexOf("syncEntities")).toBeLessThan(accountDeletePlan.indexOf("user"));
  });
});