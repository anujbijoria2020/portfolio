"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChatbotApiError, streamChatMessage } from "@/lib/chatbot/api";
import {
  CHATBOT_MAX_MESSAGE_LENGTH,
  CHATBOT_WELCOME_MESSAGE,
} from "@/lib/chatbot/config";
import type { ChatMessage } from "@/lib/chatbot/types";

const SESSION_STORAGE_KEY = "anuj_portfolio_chat_session_id";

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") {
    return generateId("session");
  }
  try {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && existing.trim().length > 0) {
      return existing;
    }
    const created = generateId("session");
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, created);
    return created;
  } catch {
    return generateId("session");
  }
}

function createWelcomeMessage(): ChatMessage {
  return {
    id: "welcome",
    role: "assistant",
    content: CHATBOT_WELCOME_MESSAGE,
    createdAt: 0,
  };
}

export function usePortfolioChat() {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(),
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  const sessionIdRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const isBusyRef = useRef(false);

  useEffect(() => {
    sessionIdRef.current = getOrCreateSessionId();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const executePrompt = useCallback(
    async (trimmedMessage: string, appendUserMessage: boolean) => {
      if (!trimmedMessage || isBusyRef.current) {
        return;
      }

      if (trimmedMessage.length > CHATBOT_MAX_MESSAGE_LENGTH) {
        setError(
          `Message is too long. Please keep it under ${CHATBOT_MAX_MESSAGE_LENGTH} characters.`
        );
        return;
      }

      if (!sessionIdRef.current) {
        sessionIdRef.current = getOrCreateSessionId();
      }

      isBusyRef.current = true;
      setError(null);
      setLastFailedPrompt(null);
      setIsLoading(true);
      setIsStreaming(false);

      if (appendUserMessage) {
        const userMessage: ChatMessage = {
          id: generateId("user"),
          role: "user",
          content: trimmedMessage,
          createdAt: Date.now(),
        };
        setMessages((prev) => [...prev, userMessage]);
      }

      const assistantMessageId = generateId("assistant");
      let assistantCreated = false;

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        await streamChatMessage({
          sessionId: sessionIdRef.current,
          message: trimmedMessage,
          signal: controller.signal,
          onChunk: (chunk) => {
            if (!assistantCreated) {
              assistantCreated = true;
              setIsLoading(false);
              setIsStreaming(true);
              setMessages((prev) => [
                ...prev,
                {
                  id: assistantMessageId,
                  role: "assistant",
                  content: chunk,
                  createdAt: Date.now(),
                },
              ]);
              return;
            }

            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantMessageId
                  ? { ...msg, content: msg.content + chunk }
                  : msg
              )
            );
          },
        });
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        const friendlyError =
          err instanceof ChatbotApiError
            ? err.message
            : "Something went wrong while contacting Anuj's AI assistant. Please try again.";

        setError(friendlyError);
        setLastFailedPrompt(trimmedMessage);
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        isBusyRef.current = false;
        setIsLoading(false);
        setIsStreaming(false);
      }
    },
    []
  );

  const sendMessage = useCallback(
    async (rawMessage: string) => {
      const trimmed = rawMessage.trim();
      if (!trimmed) return;
      await executePrompt(trimmed, true);
    },
    [executePrompt]
  );

  const retryLastMessage = useCallback(async () => {
    if (!lastFailedPrompt || isBusyRef.current) return;
    await executePrompt(lastFailedPrompt, false);
  }, [executePrompt, lastFailedPrompt]);

  const clearChat = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    isBusyRef.current = false;

    const freshSessionId = generateId("session");
    sessionIdRef.current = freshSessionId;
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(SESSION_STORAGE_KEY, freshSessionId);
      } catch {
        // Ignore storage restrictions
      }
    }

    setMessages([createWelcomeMessage()]);
    setIsLoading(false);
    setIsStreaming(false);
    setError(null);
    setLastFailedPrompt(null);
  }, []);

  return {
    messages,
    isLoading,
    isStreaming,
    isBusy: isLoading || isStreaming,
    error,
    canRetry: Boolean(lastFailedPrompt),
    sendMessage,
    retryLastMessage,
    clearChat,
  };
}

