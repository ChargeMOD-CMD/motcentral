"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ExternalLink,
  MessageSquare,
  Minimize2,
  RotateCcw,
  Send,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  modeLabel?: string;
  citations?: Array<{ label: string; url: string }>;
  suggestedAction?: { label: string; href: string };
}

const SUGGESTED_QUESTIONS = [
  "How do I book an MOT?",
  "When is my MOT due?",
  "What happens if my car fails its MOT?",
  "Do you offer vehicle repairs?",
  "What servicing options are available?",
  "How can I contact the workshop?",
  "Where are you located?",
  "Can I request an appointment?",
];

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function createInitialMessages(): ChatMessage[] {
  return [
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hello! Welcome to MOT Central & Repairs. How can we help you today?",
      timestamp: nowTimeLabel(),
      modeLabel: "Verified Guidance Assistant",
    },
  ];
}

export function MotCentralAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false); // Disabled by default
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    createInitialMessages()
  );
  const [sessionId] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : String(Date.now())
  );

  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const audioRefs = useRef<Record<string, HTMLAudioElement>>({});

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, loading, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const playSound = (kind: "open" | "close" | "send" | "receive") => {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const src = `/audio/chat-${kind}.wav`;
      let audio = audioRefs.current[kind];
      if (!audio) {
        audio = new Audio(src);
        audio.volume = 0.25;
        audioRefs.current[kind] = audio;
      }
      audio.currentTime = 0;
      void audio.play().catch(() => {
        // Ignore browser autoplay restrictions safely
      });
    } catch {
      // Ignore audio errors
    }
  };

  const toggleOpen = () => {
    if (!isOpen) {
      setIsOpen(true);
      setIsMinimized(false);
      playSound("open");
      setTimeout(() => inputRef.current?.focus(), 120);
    } else {
      setIsOpen(false);
      playSound("close");
    }
  };

  const handleClear = () => {
    setMessages(createInitialMessages());
  };

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: nowTimeLabel(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!textOverride) setInput("");
    setLoading(true);
    playSound("send");

    try {
      const historyPayload = nextMessages
        .filter((m) => m.id !== "welcome")
        .slice(-8)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          sessionId,
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        error?: string;
        modeLabel?: string;
        citations?: Array<{ label: string; url: string }>;
        suggestedAction?: { label: string; href: string };
      };

      const replyText =
        data.reply ||
        data.error ||
        "Unable to answer right now. Please contact our workshop directly.";

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: replyText,
          timestamp: nowTimeLabel(),
          modeLabel: data.modeLabel,
          citations: data.citations,
          suggestedAction: data.suggestedAction,
        },
      ]);
      playSound("receive");
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          content:
            "Connection interrupted. Please try again or reach us via our Contact page.",
          timestamp: nowTimeLabel(),
          suggestedAction: { label: "Contact Workshop", href: "/contact" },
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Circular Logo Button */}
      <div className="fixed bottom-5 right-5 z-40 md:bottom-6 md:right-6">
        <motion.button
          type="button"
          onClick={toggleOpen}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.96 }}
          aria-expanded={isOpen}
          aria-controls="mot-central-assistant-panel"
          aria-label={
            isOpen
              ? "Close MOT Central Assistant"
              : "Open MOT Central Assistant chat"
          }
          suppressHydrationWarning
          className="group relative flex h-15 w-15 items-center justify-center rounded-full border-2 border-[#004AA3] bg-white p-1.5 shadow-2xl transition hover:border-[#FD6210]"
        >
          <div className="relative h-full w-full overflow-hidden rounded-full bg-white">
            <Image
              src="/images/brand/mot-central-logo.jpg"
              alt="MOT Central Assistant"
              fill
              sizes="60px"
              className="object-contain p-0.5"
            />
          </div>
          {!isOpen && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#FD6210] text-white shadow">
              <MessageSquare className="h-3 w-3" aria-hidden="true" />
            </span>
          )}
        </motion.button>
      </div>

      {/* Chat Drawer / Mobile Bottom Sheet */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            id="mot-central-assistant-panel"
            role="dialog"
            aria-label="MOT Central Assistant"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.22 }}
            className="fixed bottom-24 left-3 right-3 z-50 flex max-h-[calc(100dvh-7rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:left-auto sm:right-6 sm:w-[410px]"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 bg-[#161616] px-4 py-3.5 text-white">
              <div className="flex items-center gap-3">
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-white/20 bg-white p-0.5">
                  <Image
                    src="/images/brand/mot-central-logo.jpg"
                    alt="MOT Central & Repairs Assistant Icon"
                    fill
                    sizes="40px"
                    className="object-contain"
                  />
                </div>
                <div>
                  <h2 className="text-sm font-bold leading-tight text-white">
                    MOT Central Assistant
                  </h2>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-300">
                    <ShieldCheck className="h-3 w-3 text-[#FD6210]" aria-hidden="true" />
                    <span>MOT &amp; Workshop Guidance</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSoundEnabled((s) => !s)}
                  aria-pressed={soundEnabled}
                  aria-label={
                    soundEnabled ? "Mute assistant sound effects" : "Enable assistant sound effects"
                  }
                  title={soundEnabled ? "Sound enabled (click to mute)" : "Sound muted (click to enable)"}
                  className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  {soundEnabled ? (
                    <Volume2 className="h-4 w-4 text-[#FD6210]" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Clear conversation"
                  title="Clear chat"
                  className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsMinimized((m) => !m)}
                  aria-label={isMinimized ? "Expand chat" : "Minimise chat"}
                  className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  <Minimize2 className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={toggleOpen}
                  aria-label="Close assistant"
                  className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {!isMinimized && (
              <>
                {/* Message Feed */}
                <div
                  ref={listRef}
                  aria-live="polite"
                  className="flex max-h-[360px] min-h-[260px] flex-col gap-3.5 overflow-y-auto bg-[#F5F7FA] p-4"
                >
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.role === "user" ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                          msg.role === "user"
                            ? "rounded-br-sm bg-[#004AA3] text-white"
                            : "rounded-bl-sm border border-slate-200 bg-white text-[#161616]"
                        }`}
                      >
                        {msg.modeLabel && msg.role === "assistant" && (
                          <span className="mb-1.5 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                            {msg.modeLabel}
                          </span>
                        )}
                        <div className="whitespace-pre-line">
                          {msg.content.replace(/\*\*(.*?)\*\*/g, "$1")}
                        </div>

                        {msg.citations && msg.citations.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-slate-100 pt-2">
                            {msg.citations.map((c) => {
                              const isExternal = c.url.startsWith("http");
                              return isExternal ? (
                                <a
                                  key={c.url + c.label}
                                  href={c.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-md bg-[#004AA3]/10 px-2 py-1 text-[10px] font-semibold text-[#004AA3] hover:bg-[#004AA3]/20"
                                >
                                  <span>{c.label}</span>
                                  <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                                </a>
                              ) : (
                                <Link
                                  key={c.url + c.label}
                                  href={c.url}
                                  className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-[#161616] hover:bg-slate-200"
                                >
                                  <span>{c.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}

                        {msg.suggestedAction && (
                          <div className="mt-2">
                            <Link
                              href={msg.suggestedAction.href}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FD6210] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#e55306]"
                            >
                              <span>{msg.suggestedAction.label}</span>
                              <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </Link>
                          </div>
                        )}
                      </div>
                      <span className="mt-1 px-1 text-[10px] text-slate-400">
                        {msg.timestamp}
                      </span>
                    </div>
                  ))}

                  {loading && (
                    <div className="flex items-start">
                      <div className="rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-500 shadow-xs">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 animate-pulse rounded-full bg-[#004AA3]" />
                          <span className="h-2 w-2 animate-pulse rounded-full bg-[#004AA3] delay-75" />
                          <span className="h-2 w-2 animate-pulse rounded-full bg-[#FD6210] delay-150" />
                          <span className="ml-1">Checking verified guidance…</span>
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Suggested Questions Chips */}
                  {messages.length <= 2 && !loading && (
                    <div className="pt-1">
                      <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Suggested Questions
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {SUGGESTED_QUESTIONS.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => void sendMessage(q)}
                            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-left text-[11px] font-medium text-[#161616] transition hover:border-[#004AA3] hover:text-[#004AA3]"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Human Handover Strip */}
                <div className="flex items-center justify-between border-t border-slate-200 bg-white px-4 py-2 text-[11px] text-slate-500">
                  <span>Need a human advisor?</span>
                  <div className="flex items-center gap-3">
                    <Link
                      href="/contact"
                      className="font-semibold text-[#004AA3] hover:underline"
                    >
                      Contact Team
                    </Link>
                    <Link
                      href="/book"
                      className="font-semibold text-[#FD6210] hover:underline"
                    >
                      Book Request
                    </Link>
                  </div>
                </div>

                {/* Input Composer */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendMessage();
                  }}
                  className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
                >
                  <label htmlFor="mot-assistant-input" className="sr-only">
                    Ask MOT Central Assistant a question
                  </label>
                  <input
                    id="mot-assistant-input"
                    ref={inputRef}
                    type="text"
                    maxLength={600}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask about MOTs, servicing, repairs..."
                    className="flex-1 rounded-xl border border-slate-200 bg-[#F5F7FA] px-3.5 py-2.5 text-xs text-[#161616] placeholder:text-slate-400 focus:border-[#004AA3] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={loading || !input.trim()}
                    aria-label="Send message"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FD6210] text-white transition hover:bg-[#e55306] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
