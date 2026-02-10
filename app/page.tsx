"use client";

import { useState, useRef, useEffect } from "react";
import { useSessionManager } from "./hooks/useSessionManager";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
};

type SessionMessages = {
  [sessionId: string]: Message[];
};

export default function ChatPage() {
  const {
    sessions,
    currentSessionId,
    setCurrentSessionId,
    createSession,
    deleteSession,
    updateSessionTitle,
    updateSessionTimestamp,
    getCurrentSession,
  } = useSessionManager();

  const [sessionMessages, setSessionMessages] = useState<SessionMessages>({});
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentMessages = currentSessionId
    ? sessionMessages[currentSessionId] || []
    : [];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [currentMessages]);

  // Create initial session if none exist
  useEffect(() => {
    if (sessions.length === 0 && !currentSessionId) {
      createSession();
    }
  }, [sessions.length, currentSessionId, createSession]);

  const handleNewChat = () => {
    createSession();
  };

  const handleDeleteChat = (sessionId: string) => {
    // Clear messages for this session
    setSessionMessages((prev) => {
      const newMessages = { ...prev };
      delete newMessages[sessionId];
      return newMessages;
    });
    deleteSession(sessionId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !currentSessionId) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    setSessionMessages((prev) => ({
      ...prev,
      [currentSessionId]: [...(prev[currentSessionId] || []), userMessage],
    }));

    // Update session title based on first message
    const isFirstMessage = !sessionMessages[currentSessionId]?.length;
    if (isFirstMessage) {
      const title =
        input.trim().slice(0, 30) + (input.trim().length > 30 ? "..." : "");
      updateSessionTitle(currentSessionId, title);
    }

    setInput("");
    setIsLoading(true);
    updateSessionTimestamp(currentSessionId);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: input.trim(),
          sessionId: currentSessionId,
        }),
      });

      const data = await response.json();

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.message || "Sorry, I couldn't process that.",
        timestamp: new Date(),
      };

      setSessionMessages((prev) => ({
        ...prev,
        [currentSessionId]: [
          ...(prev[currentSessionId] || []),
          assistantMessage,
        ],
      }));
      updateSessionTimestamp(currentSessionId);
    } catch (error) {
      console.error("Error sending message:", error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "Sorry, there was an error processing your request.",
        timestamp: new Date(),
      };
      setSessionMessages((prev) => ({
        ...prev,
        [currentSessionId]: [...(prev[currentSessionId] || []), errorMessage],
      }));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      {/* Sidebar */}
      <div
        className={`${
          isSidebarOpen ? "w-64" : "w-0"
        } flex flex-col border-r border-gray-200 bg-white transition-all duration-300 dark:border-gray-800 dark:bg-gray-950`}
      >
        {isSidebarOpen && (
          <>
            {/* Sidebar Header */}
            <div className="flex items-center justify-between border-b border-gray-200 p-4 dark:border-gray-800">
              <h2 className="font-semibold text-gray-900 dark:text-gray-100">
                Chats
              </h2>
              <button
                onClick={handleNewChat}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
              >
                New Chat
              </button>
            </div>

            {/* Chat List */}
            <div className="flex-1 overflow-y-auto p-2">
              {sessions.length === 0 ? (
                <div className="px-2 py-4 text-center text-sm text-gray-500 dark:text-gray-400">
                  No chats yet
                </div>
              ) : (
                <div className="space-y-1">
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      className={`group flex items-center justify-between rounded-lg px-3 py-2 transition-colors ${
                        currentSessionId === session.id
                          ? "bg-blue-50 dark:bg-blue-900/20"
                          : "hover:bg-gray-100 dark:hover:bg-gray-800"
                      }`}
                    >
                      <button
                        onClick={() => setCurrentSessionId(session.id)}
                        className="flex-1 truncate text-left text-sm text-gray-900 dark:text-gray-100"
                      >
                        {session.title}
                      </button>
                      <button
                        onClick={() => handleDeleteChat(session.id)}
                        className="ml-2 opacity-0 transition-opacity hover:text-red-600 group-hover:opacity-100 dark:hover:text-red-400"
                        title="Delete chat"
                      >
                        <svg
                          className="h-4 w-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Main Chat Area */}
      <div className="flex flex-1 flex-col">
        {/* Header */}
        <header className="flex items-center border-b border-gray-200 bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-950">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="mr-4 rounded-lg p-2 transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <svg
              className="h-5 w-5 text-gray-600 dark:text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            {getCurrentSession()?.title || "Chatbot"}
          </h1>
        </header>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <div className="mx-auto max-w-3xl space-y-4">
            {currentMessages.length === 0 && (
              <div className="flex h-full items-center justify-center">
                <div className="text-center">
                  <p className="text-lg text-gray-500 dark:text-gray-400">
                    Start a conversation
                  </p>
                  <p className="mt-2 text-sm text-gray-400 dark:text-gray-500">
                    Type a message below to begin
                  </p>
                </div>
              </div>
            )}

            {currentMessages.map((message) => (
              <div
                key={message.id}
                className={`flex ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                    message.role === "user"
                      ? "bg-blue-600 text-white"
                      : "bg-white text-gray-900 shadow-sm dark:bg-gray-800 dark:text-gray-100"
                  }`}
                >
                  <p className="whitespace-pre-wrap wrap-break-words">
                    {message.content}
                  </p>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="max-w-[80%] rounded-2xl bg-white px-4 py-3 shadow-sm dark:bg-gray-800">
                  <div className="flex space-x-2">
                    <div className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:-0.3s]"></div>
                    <div className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:-0.15s]"></div>
                    <div className="h-2 w-2 animate-bounce rounded-full bg-gray-400"></div>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="border-t border-gray-200 bg-white px-4 py-4 dark:border-gray-800 dark:bg-gray-950">
          <form
            onSubmit={handleSubmit}
            className="mx-auto flex max-w-3xl gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message..."
              disabled={isLoading || !currentSessionId}
              className="flex-1 rounded-full border border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-400"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading || !currentSessionId}
              className="rounded-full bg-blue-600 px-6 py-3 font-medium text-white transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus:ring-offset-gray-950"
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
