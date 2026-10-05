export const MIN_PASSWORD_LENGTH = 6;

export const getPasswordError = (password: string): string | null =>
  password.length < MIN_PASSWORD_LENGTH ? "Use at least 6 characters." : null;