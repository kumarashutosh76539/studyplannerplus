export class AiRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiRequestError";
  }
}

type ErrorPayload = {
  error?: string;
  message?: string;
};

export async function readOpenAIStream(
  response: Response,
  onContent: (content: string) => void,
): Promise<string> {
  const contentType = response.headers.get("content-type") || "";

  if (!response.ok || contentType.includes("application/json")) {
    const payload = await response.json().catch(() => ({})) as ErrorPayload;
    throw new AiRequestError(
      payload.error || payload.message || "Study material could not be generated. Please try again later.",
    );
  }

  if (!response.body) {
    throw new AiRequestError("Study material could not be generated. Please try again later.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let content = "";

  const processLine = (line: string) => {
    const normalized = line.endsWith("\r") ? line.slice(0, -1) : line;
    if (!normalized.startsWith("data: ")) return;
    const data = normalized.slice(6).trim();
    if (!data || data === "[DONE]") return;

    try {
      const parsed = JSON.parse(data);
      const streamError = parsed.error?.message || parsed.error;
      if (streamError) throw new AiRequestError(String(streamError));
      const delta = parsed.choices?.[0]?.delta?.content;
      if (typeof delta === "string" && delta.length > 0) {
        content += delta;
        onContent(content);
      }
    } catch (error) {
      if (error instanceof AiRequestError) throw error;
      console.warn("Ignored malformed study-material stream event");
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    lines.forEach(processLine);
  }

  buffer += decoder.decode();
  if (buffer.trim()) processLine(buffer);

  if (!content.trim()) {
    throw new AiRequestError("No study material was returned. Please try again later.");
  }

  return content;
}