import { describe, expect, it } from "vitest";
import { getPasswordError } from "./passwordPolicy";

describe("password policy", () => {
  it("accepts any six-character password without complexity requirements", () => {
    expect(getPasswordError("aaaaaa")).toBeNull();
  });

  it("rejects passwords shorter than six characters", () => {
    expect(getPasswordError("aaaaa")).toBe("Use at least 6 characters.");
  });
});