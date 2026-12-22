import { describe, expect, it } from "vitest";
import { canLoadGoogleStatic } from "@/lib/solarflow/google-maps";
describe("Google satellite origin safety", () => {
  it("allows credential-free HTTPS previews and custom domains", () => {
    expect(canLoadGoogleStatic("id-preview--example.lovable.app", "https:")).toBe(true);
    expect(canLoadGoogleStatic("crm.example.com", "https:")).toBe(true);
  });
  it("never sends a credential-bearing preview origin or insecure localhost to Google Static", () => {
    expect(canLoadGoogleStatic("project-devserver-access.lovableproject.com", "https:")).toBe(
      false,
    );
    expect(canLoadGoogleStatic("localhost", "http:")).toBe(false);
  });
});
