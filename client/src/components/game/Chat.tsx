"use client";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChatMessage } from "@/store/gameStore";

interface Props {
  messages: ChatMessage[];
  onSend: (text: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

const EMOJIS = ["😂", "❤️", "🎉", "🔥", "👍", "😮", "🤔", "💀"];

export default function Chat({ messages, onSend, placeholder = "Type a message…", disabled = false }: Props) {
  const [text, setText] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = () => {
    if (!text.trim() || disabled) return;
    onSend(text.trim());
    setText("");
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-2 border-b border-dark-600">
        <p className="text-gray-500 text-xs font-display uppercase tracking-widest">Chat</p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        <AnimatePresence initial={false}>
          {messages.map((msg, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15 }}>
              {msg.type === "system" ? (
                <div className="text-center">
                  <span className="text-xs text-gray-600 font-display bg-dark-700 px-2 py-0.5 rounded-full">{msg.text}</span>
                </div>
              ) : (
                <div className="flex gap-2 items-start">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-dark-900 flex-shrink-0 mt-0.5"
                    style={{ background: msg.avatar?.color || "#666" }}>
                    {msg.avatar?.initials || "??"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-display font-bold" style={{ color: msg.avatar?.color || "#fff" }}>
                      {msg.playerName}
                    </span>
                    <p className="text-gray-300 text-sm font-display break-words leading-snug">{msg.text}</p>
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-dark-600">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              className="input-neon pr-8 py-2 text-sm"
              placeholder={disabled ? "Not your turn to guess" : placeholder}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              disabled={disabled}
              maxLength={200}
            />
            <button onClick={() => setShowEmoji(!showEmoji)} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors text-sm">
              😊
            </button>
            {showEmoji && (
              <div className="absolute bottom-full left-0 mb-1 bg-dark-700 border border-dark-500 rounded-lg p-2 flex gap-1 shadow-xl">
                {EMOJIS.map((e) => (
                  <button key={e} onClick={() => { setText(t => t + e); setShowEmoji(false); }}
                    className="text-xl hover:scale-125 transition-transform p-0.5">{e}</button>
                ))}
              </div>
            )}
          </div>
          <button onClick={send} disabled={disabled || !text.trim()}
            className="arcade-btn-primary px-3 py-2 font-display font-bold text-sm disabled:opacity-40">
            →
          </button>
        </div>
      </div>
    </div>
  );
}
