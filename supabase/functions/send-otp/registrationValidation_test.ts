import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { RegistrationSchema } from "../_shared/registrationValidation.ts";

const registration = (password: string) => ({
  email: "student@example.com",
  fullName: "Test Student",
  password,
});

Deno.test("registration accepts any six-character password without complexity rules", () => {
  assert(RegistrationSchema.safeParse(registration("aaaaaa")).success);
});

Deno.test("registration rejects passwords shorter than six characters", () => {
  const result = RegistrationSchema.safeParse(registration("aaaaa"));
  assert(!result.success);
  assertEquals(result.error.issues[0]?.message, "Use at least 6 characters.");
});