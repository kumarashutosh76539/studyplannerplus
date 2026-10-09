// Logic failures arrive with HTTP 200, so inspect the body before starting a test.
export function readQuestionResponse<T>(
  data: { error?: string; questions?: T[] } | null | undefined,
  fallbackMessage: string,
): T[] {
  if (data?.error) throw new Error(data.error);
  if (!Array.isArray(data?.questions) || data.questions.length === 0) {
    throw new Error(fallbackMessage);
  }
  return data.questions;
}