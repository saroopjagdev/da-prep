import { describe, expect, it } from "vitest";
import { emailHint, passwordHint } from "@/lib/auth-hints";

describe("emailHint", () => {
  it("says nothing for an empty field or a good address", () => {
    expect(emailHint("")).toBe("");
    expect(emailHint("   ")).toBe("");
    expect(emailHint("sam@example.co.uk")).toBe("");
    expect(emailHint("  sam@gmail.com  ")).toBe("");
  });

  it("flags a missing @, local part, domain and dot", () => {
    expect(emailHint("sam")).toMatch(/Add an @/);
    expect(emailHint("@gmail.com")).toMatch(/before the @/);
    expect(emailHint("sam@")).toMatch(/after the @/);
    expect(emailHint("sam@gmailcom")).toMatch(/Missing a dot/);
  });

  it("flags spaces, a second @ and stray dots", () => {
    expect(emailHint("sam smith@gmail.com")).toMatch(/spaces/);
    expect(emailHint("sam@@gmail.com")).toMatch(/more than one @/);
    expect(emailHint("sam@gmail..com")).toMatch(/dots/);
    expect(emailHint("sam@gmail.com.")).toMatch(/dots/);
  });

  it("suggests the right provider for a common typo, keeping the name as typed", () => {
    expect(emailHint("Sam.Smith@gmial.com")).toBe("Did you mean Sam.Smith@gmail.com?");
    expect(emailHint("sam@hotmail.con")).toBe("Did you mean sam@hotmail.com?");
  });
});

describe("passwordHint", () => {
  it("counts down to the minimum, then goes quiet", () => {
    expect(passwordHint("", 8)).toBe("");
    expect(passwordHint("abcde", 8)).toBe("3 more characters to go.");
    expect(passwordHint("abcdefg", 8)).toBe("1 more character to go.");
    expect(passwordHint("abcdefgh", 8)).toBe("");
  });
});
