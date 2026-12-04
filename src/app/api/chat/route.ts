import {
  CHATBOT_API_URL,
  CHATBOT_MAX_MESSAGE_LENGTH,
} from "@/lib/chatbot/config";
import type { ChatRequestPayload } from "@/lib/chatbot/types";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UPSTREAM_TIMEOUT_MS = 45_000;

export async function POST(req: NextRequest) {
  let body: Partial<ChatRequestPayload>;
  try {
    body = (await req.json()) as Partial<ChatRequestPayload>;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const sessionId =
    typeof body.session_id === "string" ? body.session_id.trim() : "";
  const message =
    typeof body.message === "string" ? body.message.trim() : "";

  if (!sessionId) {
    return NextResponse.json(
      { error: "Session ID is required." },
      { status: 422 }
    );
  }

  if (!message || message.length > CHATBOT_MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      {
        error: `Message must be between 1 and ${CHATBOT_MAX_MESSAGE_LENGTH} characters.`,
      },
      { status: 422 }
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  const onClientAbort = () => controller.abort();
  req.signal.addEventListener("abort", onClientAbort, { once: true });

  try {
    const upstream = await fetch(`${CHATBOT_API_URL}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/plain, application/json",
      },
      body: JSON.stringify({
        session_id: sessionId,
        message,
      } satisfies ChatRequestPayload),
      signal: controller.signal,
      cache: "no-store",
    });

    clearTimeout(timeoutId);

    if (!upstream.ok) {
      let errorMessage = "Unable to get a response from the AI assistant.";
      try {
        const errorText = await upstream.text();
        if (errorText) {
          const parsed = JSON.parse(errorText) as {
            detail?: string | Array<{ msg?: string }>;
            error?: string;
          };
          if (typeof parsed.detail === "string") {
            errorMessage = parsed.detail;
          } else if (Array.isArray(parsed.detail) && parsed.detail[0]?.msg) {
            errorMessage = parsed.detail[0].msg;
          } else if (typeof parsed.error === "string") {
            errorMessage = parsed.error;
          }
        }
      } catch {
        // Keep friendly fallback error message when upstream error body isn't JSON
      }

      return NextResponse.json(
        { error: errorMessage },
        { status: upstream.status >= 400 ? upstream.status : 502 }
      );
    }

    if (!upstream.body) {
      return NextResponse.json(
        { error: "Assistant returned an empty response." },
        { status: 502 }
      );
    }

    const upstreamReader = upstream.body.getReader();

    const stream = new ReadableStream<Uint8Array>({
      async pull(streamController) {
        try {
          const { done, value } = await upstreamReader.read();
          if (done) {
            streamController.close();
            return;
          }
          if (value && value.byteLength > 0) {
            streamController.enqueue(value);
          }
        } catch (err) {
          streamController.error(err);
        }
      },
      async cancel() {
        controller.abort();
        try {
          await upstreamReader.cancel();
        } catch {
          // Ignore stream cancellation errors
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type":
          upstream.headers.get("content-type") || "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } catch (err) {
    clearTimeout(timeoutId);

    const isAbort = err instanceof Error && err.name === "AbortError";
    if (isAbort && req.signal.aborted) {
      return new Response(null, { status: 499 });
    }

    return NextResponse.json(
      {
        error: isAbort
          ? "The assistant took too long to respond. Please try again."
          : "Assistant is temporarily unavailable. Please try again in a moment.",
      },
      { status: isAbort ? 504 : 502 }
    );
  } finally {
    req.signal.removeEventListener("abort", onClientAbort);
  }
}

