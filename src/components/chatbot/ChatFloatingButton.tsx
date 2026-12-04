"use client";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { bricolage_grotesque } from "@/utils/fonts";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle, X } from "lucide-react";

interface ChatFloatingButtonProps {
  isOpen: boolean;
  onToggle: () => void;
}

export function ChatFloatingButton({
  isOpen,
  onToggle,
}: ChatFloatingButtonProps) {
  const button = (
    <motion.button
      type="button"
      onClick={onToggle}
      aria-label={isOpen ? "Close AI chat" : "Chat with AI"}
      aria-expanded={isOpen}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.94 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex h-13 w-13 sm:h-14 sm:w-14 items-center justify-center rounded-full border border-neutral-800/80 dark:border-white/20 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-950 shadow-lg hover:shadow-xl dark:shadow-[0_8px_30px_rgba(255,255,255,0.12)] transition-shadow duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500 dark:focus-visible:ring-white/60 lg:cursor-none"
    >
      <AnimatePresence mode="wait" initial={false}>
        {isOpen ? (
          <motion.span
            key="close-icon"
            initial={{ opacity: 0, rotate: -90, scale: 0.7 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 90, scale: 0.7 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="flex items-center justify-center"
          >
            <X className="h-5 w-5" />
          </motion.span>
        ) : (
          <motion.span
            key="chat-icon"
            initial={{ opacity: 0, rotate: 90, scale: 0.7 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: -90, scale: 0.7 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="relative flex items-center justify-center"
          >
            <MessageCircle className="h-5 w-5 sm:h-[22px] sm:w-[22px]" />
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-neutral-900 dark:ring-neutral-100"
            />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );

  if (isOpen) {
    return button;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent
        side="left"
        sideOffset={10}
        className={`rounded-full px-3 py-1.5 text-xs font-medium ${bricolage_grotesque}`}
      >
        Chat with AI
      </TooltipContent>
    </Tooltip>
  );
}

