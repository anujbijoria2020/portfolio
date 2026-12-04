"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowUp,
  Bot,
  Minus,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  CHATBOT_MAX_MESSAGE_LENGTH,
  CHATBOT_SUGGESTED_QUESTIONS,
} from "@/lib/chatbot/config";
import type { ChatMessage } from "@/lib/chatbot/types";
import { bricolage_grotesque, inter } from "@/utils/fonts";
import { ChatMarkdown } from "./ChatMarkdown";

interface ChatWindowProps {
  isOpen: boolean;
  messages: ChatMessage[];
  isLoading: boolean;
  isStreaming: boolean;
  isBusy: boolean;
  error: string | null;
  canRetry: boolean;
  onClose: () => void;
  onSendMessage: (message: string) => Promise<void>;
  onRetry: () => Promise<void>;
  onClearChat: () => void;
}

function formatMessageTime(timestamp: number): string {
  if (!timestamp) return "";
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    return "";
  }
}

export function ChatWindow({
  isOpen,
  messages,
  isLoading,
  isStreaming,
  isBusy,
  error,
  canRetry,
  onClose,
  onSendMessage,
  onRetry,
  onClearChat,
}: ChatWindowProps) {
  const [input, setInput] = useState("");
  const [viewportMaxHeight, setViewportMaxHeight] = useState<number | null>(
    null
  );

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const shouldAutoScrollRef = useRef(true);

  const showSuggestions =
    messages.length === 1 && !isLoading && !isStreaming && !error;

  const trimmedInput = input.trim();
  const canSend = trimmedInput.length > 0 && !isBusy;

  // Track visualViewport height so mobile keyboards never hide the input
  useEffect(() => {
    if (!isOpen || typeof window === "undefined") {
      setViewportMaxHeight(null);
      return;
    }

    const updateViewportHeight = () => {
      const vv = window.visualViewport;
      if (!vv) {
        setViewportMaxHeight(null);
        return;
      }
      // Leave room for bottom floating button / safe spacing
      const isMobile = window.innerWidth < 640;
      const offset = isMobile ? 96 : 112;
      setViewportMaxHeight(Math.max(280, Math.floor(vv.height - offset)));
    };

    updateViewportHeight();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", updateViewportHeight);
    window.addEventListener("resize", updateViewportHeight);

    return () => {
      vv?.removeEventListener("resize", updateViewportHeight);
      window.removeEventListener("resize", updateViewportHeight);
    };
  }, [isOpen]);

  // Focus textarea gently on desktop when opened
  useEffect(() => {
    if (!isOpen) return;
    if (typeof window !== "undefined" && window.innerWidth >= 640) {
      const timer = setTimeout(() => {
        textareaRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Auto-scroll conversation area when messages update or streaming progresses
  useEffect(() => {
    if (!isOpen) return;
    const container = scrollContainerRef.current;
    if (!container) return;

    if (shouldAutoScrollRef.current) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: isStreaming ? "auto" : "smooth",
      });
    }
  }, [isOpen, messages, isLoading, isStreaming, error]);

  // Auto-resize textarea height
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
  }, [input]);

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom < 72;
  };

  const handleSubmit = async () => {
    if (!canSend) return;
    const messageToSend = trimmedInput;
    shouldAutoScrollRef.current = true;
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    await onSendMessage(messageToSend);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const handleSuggestionClick = (question: string) => {
    if (isBusy) return;
    shouldAutoScrollRef.current = true;
    void onSendMessage(question);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.section
          aria-label="Chat with Anuj's AI"
          role="dialog"
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.96 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          style={
            viewportMaxHeight ? { maxHeight: `${viewportMaxHeight}px` } : undefined
          }
          className={`fixed bottom-20 left-3 right-3 sm:left-auto sm:bottom-24 sm:right-6 z-50 flex flex-col w-auto sm:w-[385px] h-[520px] max-h-[calc(100dvh-6.5rem)] sm:max-h-[calc(100dvh-7rem)] rounded-2xl border border-neutral-200 dark:border-white/15 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-xl shadow-2xl dark:shadow-[0_20px_60px_rgba(0,0,0,0.8)] overflow-hidden ${inter}`}
        >
          {/* Header */}
          <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-neutral-200/80 dark:border-white/10 bg-neutral-50/80 dark:bg-white/[0.03] shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-950 border border-neutral-800/10 dark:border-white/20">
                <Bot className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h2
                  className={`text-sm font-semibold tracking-tight text-neutral-950 dark:text-white truncate ${bricolage_grotesque}`}
                >
                  Chat with Anuj&apos;s AI
                </h2>
                <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  <span>
                    {isLoading || isStreaming ? "Responding..." : "Online"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 1 && (
                <button
                  type="button"
                  onClick={onClearChat}
                  title="New conversation"
                  aria-label="Start a new conversation"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white transition-colors lg:cursor-none"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                title="Minimize chat"
                aria-label="Minimize chat"
                className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white transition-colors lg:cursor-none"
              >
                <Minus className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Messages Area */}
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 py-3.5 space-y-3.5"
          >
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              const isActiveStreamBubble =
                isStreaming && !isUser && idx === messages.length - 1;
              const timestamp = formatMessageTime(msg.createdAt);

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                      isUser
                        ? "rounded-br-sm bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-950 shadow-xs"
                        : "rounded-bl-sm bg-neutral-100 text-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 border border-neutral-200/80 dark:border-white/10"
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap break-words">
                        {msg.content}
                      </p>
                    ) : (
                      <div>
                        <ChatMarkdown content={msg.content} />
                        {isActiveStreamBubble && (
                          <span
                            aria-hidden="true"
                            className="inline-block ml-1 h-3.5 w-1.5 align-middle rounded-xs bg-neutral-500 dark:bg-[#FFC83D] animate-pulse"
                          />
                        )}
                      </div>
                    )}
                  </div>

                  {timestamp && (
                    <span className="mt-1 px-1 text-[10px] text-neutral-400 dark:text-neutral-500">
                      {timestamp}
                    </span>
                  )}
                </div>
              );
            })}

            {/* Suggested Questions directly below welcome message */}
            {showSuggestions && (
              <div className="pt-1 space-y-2">
                <div className="flex items-center gap-1.5 px-0.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                  <Sparkles className="h-3 w-3 text-[#cc9e2b] dark:text-[#FFC83D]" />
                  <span>Suggested questions</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CHATBOT_SUGGESTED_QUESTIONS.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => handleSuggestionClick(question)}
                      className={`text-left text-xs px-3 py-1.5 rounded-full border border-neutral-200 dark:border-white/15 bg-neutral-50 dark:bg-neutral-900/80 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-900 hover:text-white hover:border-neutral-900 dark:hover:bg-neutral-100 dark:hover:text-neutral-950 dark:hover:border-neutral-100 transition-colors duration-200 lg:cursor-none ${bricolage_grotesque}`}
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Typing indicator while waiting for first streamed token */}
            {isLoading && (
              <div className="flex items-start">
                <div
                  aria-label="Assistant is typing"
                  className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-neutral-200/80 dark:border-white/10 bg-neutral-100 dark:bg-neutral-900 px-4 py-3"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-neutral-500 dark:bg-neutral-400 animate-bounce [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-neutral-500 dark:bg-neutral-400 animate-bounce [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-neutral-500 dark:bg-neutral-400 animate-bounce" />
                </div>
              </div>
            )}

            {/* Graceful error banner */}
            {error && (
              <div
                role="alert"
                className="flex items-start justify-between gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/90 dark:bg-red-950/40 px-3 py-2.5 text-xs text-red-700 dark:text-red-300"
              >
                <div className="flex items-start gap-2 min-w-0">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{error}</p>
                </div>
                {canRetry && (
                  <button
                    type="button"
                    onClick={() => void onRetry()}
                    disabled={isBusy}
                    className="shrink-0 rounded-md border border-red-300 dark:border-red-800 px-2 py-1 text-[11px] font-medium hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors disabled:opacity-50 lg:cursor-none"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Input Footer */}
          <footer className="border-t border-neutral-200/80 dark:border-white/10 bg-neutral-50/70 dark:bg-white/[0.02] p-3 shrink-0">
            <div className="flex items-end gap-2 rounded-xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-neutral-900/90 px-3 py-2 focus-within:border-neutral-400 dark:focus-within:border-white/35 transition-colors">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                onFocus={() => {
                  const container = scrollContainerRef.current;
                  if (container) {
                    setTimeout(() => {
                      container.scrollTo({
                        top: container.scrollHeight,
                        behavior: "smooth",
                      });
                    }, 150);
                  }
                }}
                maxLength={CHATBOT_MAX_MESSAGE_LENGTH}
                placeholder="Ask anything about Anuj..."
                aria-label="Message input"
                className="flex-1 resize-none bg-transparent text-sm sm:text-[13px] leading-5 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none max-h-24 overflow-y-auto"
              />

              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={!canSend}
                aria-label="Send message"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-950 hover:opacity-90 disabled:opacity-35 disabled:pointer-events-none transition-all lg:cursor-none"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-neutral-400 dark:text-neutral-500">
              <span>Enter to send · Shift+Enter for new line</span>
              {input.length > CHATBOT_MAX_MESSAGE_LENGTH - 400 && (
                <span>
                  {input.length}/{CHATBOT_MAX_MESSAGE_LENGTH}
                </span>
              )}
            </div>
          </footer>
        </motion.section>
      )}
    </AnimatePresence>
  );
}

