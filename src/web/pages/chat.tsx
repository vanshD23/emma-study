import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState, useRef, useEffect, useMemo } from "react";
import { Send, Sparkles, BookOpen, Bot, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useSearch } from "wouter";

export default function ChatPage() {
  const searchStr = useSearch();
  const params = new URLSearchParams(searchStr);
  const noteId = params.get("noteId") || undefined;

  // Recreate transport if noteId changes so the body is always current
  const transport = useMemo(
    () => new DefaultChatTransport({
      api: "/api/agent/messages",
      body: noteId ? { noteId } : {},
    }),
    [noteId]
  );

  const { messages, sendMessage, status } = useChat({ transport });

  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const isLoading = status === "streaming" || status === "submitted";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const submit = () => {
    if (!input.trim() || isLoading) return;
    sendMessage({ text: input });
    setInput("");
  };

  const STARTERS = [
    "Explain binary search trees",
    "Quiz me on operating systems",
    "Difference between TCP and UDP?",
    "Explain Big O notation with examples",
  ];

  return (
    <div className="flex flex-col h-screen max-h-screen">
      {/* Header */}
      <div className="px-6 py-4 border-b border-[#EBEBEB] bg-white flex items-center gap-3 flex-shrink-0">
        <div className="w-9 h-9 bg-[#F7E8EA] rounded-xl flex items-center justify-center">
          <Sparkles size={17} className="text-[#E8B4B8]" />
        </div>
        <div>
          <h1 className="font-semibold text-[#2D2D2D] text-sm" style={{ fontFamily: "Fraunces, serif" }}>
            AI Study Tutor
          </h1>
          <p className="text-xs text-[#7A7A7A]">
            {noteId ? "Chatting with context from your note" : "Ask anything about CS"}
          </p>
        </div>
        {noteId && (
          <div className="ml-auto flex items-center gap-1.5 text-xs text-[#A8C5B5] bg-[#E8F2ED] px-3 py-1.5 rounded-full">
            <BookOpen size={11} /> Note context active
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center pb-20">
            <div className="w-14 h-14 bg-[#F7E8EA] rounded-full flex items-center justify-center mb-4">
              <Sparkles size={24} className="text-[#E8B4B8]" />
            </div>
            <h2 className="text-xl font-medium text-[#2D2D2D] mb-1" style={{ fontFamily: "Fraunces, serif" }}>
              Hey! I'm your AI tutor
            </h2>
            <p className="text-sm text-[#7A7A7A] mb-8 max-w-xs">
              Ask me anything about CS, or let me help you understand your notes better.
            </p>
            <div className="grid grid-cols-2 gap-2 max-w-md w-full">
              {STARTERS.map(s => (
                <button
                  key={s}
                  onClick={() => sendMessage({ text: s })}
                  className="text-left p-3 bg-white rounded-xl border border-[#EBEBEB] text-xs text-[#7A7A7A] hover:border-[#E8B4B8] hover:bg-[#F7E8EA] hover:text-[#D4949A] transition-all"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map(message => {
            const content = message.parts
              ?.filter((p: any) => p.type === "text")
              .map((p: any) => p.text)
              .join("") || (message as any).content || "";

            return (
              <div
                key={message.id}
                className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}
              >
                <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5
                  ${message.role === "user" ? "bg-[#E8B4B8]" : "bg-[#F0EDFB]"}`}>
                  {message.role === "user"
                    ? <User size={13} className="text-white" />
                    : <Bot size={13} className="text-[#8B7EC8]" />
                  }
                </div>
                <div className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed
                  ${message.role === "user"
                    ? "bg-[#E8B4B8] text-white rounded-tr-sm"
                    : "bg-white border border-[#EBEBEB] text-[#2D2D2D] rounded-tl-sm"
                  }`}>
                  <span className="whitespace-pre-wrap">{content}</span>
                </div>
              </div>
            );
          })
        )}

        {isLoading && (
          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-full bg-[#F0EDFB] flex items-center justify-center flex-shrink-0">
              <Bot size={13} className="text-[#8B7EC8]" />
            </div>
            <div className="bg-white border border-[#EBEBEB] rounded-2xl rounded-tl-sm px-4 py-3">
              <div className="flex gap-1 items-center h-4">
                <span className="w-1.5 h-1.5 bg-[#E8B4B8] rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-1.5 h-1.5 bg-[#E8B4B8] rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-1.5 h-1.5 bg-[#E8B4B8] rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-6 py-4 border-t border-[#EBEBEB] bg-white flex-shrink-0">
        <div className="flex gap-2 items-end max-w-3xl mx-auto">
          <Textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder="Ask about CS topics, your notes, or request a mini quiz..."
            className="flex-1 resize-none rounded-xl min-h-10 max-h-32 text-sm border-[#EBEBEB] focus-visible:ring-[#E8B4B8]"
            rows={1}
            disabled={isLoading}
          />
          <Button
            onClick={submit}
            disabled={!input.trim() || isLoading}
            className="rounded-xl w-10 h-10 p-0 flex-shrink-0 bg-[#E8B4B8] hover:bg-[#D4949A] text-white border-0"
          >
            <Send size={15} />
          </Button>
        </div>
        <p className="text-xs text-[#7A7A7A] text-center mt-2">Enter to send · Shift+Enter for new line</p>
      </div>
    </div>
  );
}
