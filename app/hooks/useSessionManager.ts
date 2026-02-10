import { useState, useEffect } from "react";
import { nanoid } from "nanoid";

export type ChatSession = {
  id: string;
  title: string;
  createdAt: Date;
  lastMessageAt: Date;
};

const STORAGE_KEY = "chatbot-sessions";

export function useSessionManager() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  // Load sessions from local storage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        const sessionsWithDates = parsed.map((session: any) => ({
          ...session,
          createdAt: new Date(session.createdAt),
          lastMessageAt: new Date(session.lastMessageAt),
        }));
        setSessions(sessionsWithDates);

        // Set the most recent session as current
        if (sessionsWithDates.length > 0) {
          const mostRecent = sessionsWithDates.sort(
            (a: ChatSession, b: ChatSession) =>
              b.lastMessageAt.getTime() - a.lastMessageAt.getTime()
          )[0];
          setCurrentSessionId(mostRecent.id);
        }
      } catch (error) {
        console.error("Failed to parse sessions from localStorage:", error);
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  }, []);

  // Save sessions to local storage whenever they change
  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    }
  }, [sessions]);

  const createSession = () => {
    const newSession: ChatSession = {
      id: nanoid(),
      title: "New Chat",
      createdAt: new Date(),
      lastMessageAt: new Date(),
    };

    setSessions((prev) => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    return newSession.id;
  };

  const deleteSession = (sessionId: string) => {
    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== sessionId);

      // If we deleted the current session, switch to another one
      if (currentSessionId === sessionId) {
        if (filtered.length > 0) {
          setCurrentSessionId(filtered[0].id);
        } else {
          setCurrentSessionId(null);
        }
      }

      // If no sessions left, clear local storage
      if (filtered.length === 0) {
        localStorage.removeItem(STORAGE_KEY);
      }

      return filtered;
    });
  };

  const updateSessionTitle = (sessionId: string, title: string) => {
    setSessions((prev) =>
      prev.map((session) =>
        session.id === sessionId ? { ...session, title } : session
      )
    );
  };

  const updateSessionTimestamp = (sessionId: string) => {
    setSessions((prev) =>
      prev.map((session) =>
        session.id === sessionId
          ? { ...session, lastMessageAt: new Date() }
          : session
      )
    );
  };

  const getCurrentSession = () => {
    return sessions.find((s) => s.id === currentSessionId);
  };

  return {
    sessions,
    currentSessionId,
    setCurrentSessionId,
    createSession,
    deleteSession,
    updateSessionTitle,
    updateSessionTimestamp,
    getCurrentSession,
  };
}
