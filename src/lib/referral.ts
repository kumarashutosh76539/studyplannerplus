// Referral helpers
const STORAGE_KEY = "pending_referral_code";

export function captureReferralFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("ref");
    if (code && /^[a-z0-9]{4,16}$/i.test(code)) {
      localStorage.setItem(STORAGE_KEY, code.toLowerCase());
    }
  } catch {}
}

export function getPendingReferralCode(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearPendingReferralCode() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

export function buildReferralUrl(code: string | null | undefined) {
  const base = "https://studyplannerplus.online";
  if (!code) return base;
  return `${base}/?ref=${encodeURIComponent(code)}`;
}

export function maskName(name?: string | null): string {
  if (!name) return "A friend";
  const trimmed = name.trim();
  if (!trimmed) return "A friend";
  const parts = trimmed.split(/\s+/);
  const first = parts[0];
  const lastInitial = parts.length > 1 ? parts[parts.length - 1][0] + "." : "";
  return `${first} ${lastInitial}`.trim();
}
