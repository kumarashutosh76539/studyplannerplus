import { z } from "npm:zod@3.23.8";

const COMMON_PASSWORDS = new Set([
  "password",
  "password1",
  "password123",
  "qwerty123",
  "admin123",
  "welcome123",
  "letmein123",
  "12345678",
  "123456789",
]);

export const RegistrationSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(255),
  fullName: z.string().trim().min(1, "Enter your full name.").max(100),
  password: z.string()
    .min(8, "Use at least 8 characters.")
    .max(128, "Password must be 128 characters or fewer.")
    .regex(/[a-z]/, "Add at least one lowercase letter.")
    .regex(/[A-Z]/, "Add at least one uppercase letter.")
    .regex(/[0-9]/, "Add at least one number.")
    .regex(/[^A-Za-z0-9]/, "Add at least one symbol.")
    .refine((value) => !COMMON_PASSWORDS.has(value.toLowerCase()), "Choose a less common password."),
});

export const OtpVerificationSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(255),
  otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit verification code."),
  referralCode: z.string().trim().max(64).optional().nullable(),
});

export const firstValidationError = (error: z.ZodError) =>
  error.issues[0]?.message ?? "Please check the information entered.";