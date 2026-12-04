"use client";

import { useState } from "react";
import { usePortfolioChat } from "@/hooks/usePortfolioChat";
import { ChatFloatingButton } from "./ChatFloatingButton";
import { ChatWindow } from "./ChatWindow";

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const {
    messages,
    isLoading,
    isStreaming,
    isBusy,
    error,
    canRetry,
    sendMessage,
    retryLastMessage,
    clearChat,
  } = usePortfolioChat();

  return (
    <>
      <ChatWindow
        isOpen={isOpen}
        messages={messages}
        isLoading={isLoading}
        isStreaming={isStreaming}
        isBusy={isBusy}
        error={error}
        canRetry={canRetry}
        onClose={() => setIsOpen(false)}
        onSendMessage={sendMessage}
        onRetry={retryLastMessage}
        onClearChat={clearChat}
      />
      <ChatFloatingButton
        isOpen={isOpen}
        onToggle={() => setIsOpen((prev) => !prev)}
      />
    </>
  );
}

