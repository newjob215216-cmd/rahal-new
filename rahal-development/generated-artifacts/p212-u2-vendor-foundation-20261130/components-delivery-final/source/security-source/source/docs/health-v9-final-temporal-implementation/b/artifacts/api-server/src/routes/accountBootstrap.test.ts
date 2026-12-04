import { describe, expect, it, vi } from "vitest";

const clerk = vi.hoisted(() => ({ getUser: vi.fn() }));
vi.mock("@clerk/express", () => ({
  clerkClient: { users: { getUser: clerk.getUser } },
}));

import { verifiedClerkEmail } from "./account";

describe("server-side Clerk bootstrap identity", () => {
  it("uses the verified primary email from Clerk when JWT claims are absent", async () => {
    clerk.getUser.mockResolvedValueOnce({
      primaryEmailAddressId: "email_1",
      emailAddresses: [{
        id: "email_1",
        emailAddress: "Rider@Example.test",
        verification: { status: "verified" },
      }],
    });
    await expect(verifiedClerkEmail("user_1")).resolves.toBe("rider@example.test");
  });

  it("fails closed for an unverified or missing primary email", async () => {
    clerk.getUser.mockResolvedValueOnce({
      primaryEmailAddressId: "email_1",
      emailAddresses: [{
        id: "email_1",
        emailAddress: "rider@example.test",
        verification: { status: "unverified" },
      }],
    });
    await expect(verifiedClerkEmail("user_2")).resolves.toBeNull();

    clerk.getUser.mockResolvedValueOnce({
      primaryEmailAddressId: null,
      emailAddresses: [],
    });
    await expect(verifiedClerkEmail("user_3")).resolves.toBeNull();
  });

  it("does not convert Clerk failures into client-controlled identity", async () => {
    clerk.getUser.mockRejectedValueOnce(new Error("upstream unavailable"));
    await expect(verifiedClerkEmail("user_4")).rejects.toThrow("upstream unavailable");
  });
});