import { CHATBOT_PROXY_ENDPOINT } from "@/lib/chatbot/config";
import type { ChatRequestPayload } from "@/lib/chatbot/types";

export class ChatbotApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ChatbotApiError";
    this.status = status;
  }
}

interface StreamChatParams {
  sessionId: string;
  message: string;
  signal?: AbortSignal;
  onChunk: (chunk: string) => void;
}

export async function streamChatMessage({
  sessionId,
  message,
  signal,
  onChunk,
}: StreamChatParams): Promise<void> {
  let response: Response;

  try {
    response = await fetch(CHATBOT_PROXY_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        session_id: sessionId,
        message,
      } satisfies ChatRequestPayload),
      signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw err;
    }
    throw new ChatbotApiError(
      "Unable to reach Anuj's AI assistant right now. Please check your connection and try again."
    );
  }

  if (!response.ok) {
    let errorMessage =
      "Anuj's AI assistant is temporarily unavailable. Please try again shortly.";

    try {
      const text = await response.text();
      if (text) {
        try {
          const parsed = JSON.parse(text) as { error?: string; detail?: string };
          if (typeof parsed.error === "string" && parsed.error.trim()) {
            errorMessage = parsed.error;
          } else if (typeof parsed.detail === "string" && parsed.detail.trim()) {
            errorMessage = parsed.detail;
          }
        } catch {
          errorMessage = text;
        }
      }
    } catch {
      // Keep default friendly message
    }

    throw new ChatbotApiError(errorMessage, response.status);
  }

  if (!response.body) {
    const fallbackText = await response.text();
    if (!fallbackText) {
      throw new ChatbotApiError(
        "Received an empty response from the assistant. Please try again."
      );
    }
    onChunk(fallbackText);
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let hasReceivedContent = false;

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      if (value) {
        const chunk = decoder.decode(value, { stream: true });
        if (chunk) {
          hasReceivedContent = true;
          onChunk(chunk);
        }
      }
    }

    const trailing = decoder.decode();
    if (trailing) {
      hasReceivedContent = true;
      onChunk(trailing);
    }
  } finally {
    reader.releaseLock();
  }

  if (!hasReceivedContent) {
    throw new ChatbotApiError(
      "Received an empty response from the assistant. Please try again."
    );
  }
}

