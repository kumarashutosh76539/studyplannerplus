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

export const getPasswordError = (password: string): string | null => {
  if (password.length < 8) return "Use at least 8 characters.";
  if (!/[a-z]/.test(password)) return "Add at least one lowercase letter.";
  if (!/[A-Z]/.test(password)) return "Add at least one uppercase letter.";
  if (!/[0-9]/.test(password)) return "Add at least one number.";
  if (!/[^A-Za-z0-9]/.test(password)) return "Add at least one symbol.";
  if (COMMON_PASSWORDS.has(password.toLowerCase())) return "Choose a less common password.";
  return null;
};

export const isRegistrationPasswordValid = (password: string) => getPasswordError(password) === null;