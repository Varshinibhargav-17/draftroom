"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { HISTORY_KEY, parseHistory, serializeHistory, type Conversation } from "@/lib/agent/history";

export function useConversationHistory() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const dataRef = useRef<Conversation[]>([]);
  const writableRef = useRef(false);
  useEffect(() => {
    let mounted = true;
    Promise.resolve().then(() => {
      if (!mounted) return;
      try {
        dataRef.current = parseHistory(localStorage.getItem(HISTORY_KEY));
        writableRef.current = true;
        setConversations(dataRef.current);
      } catch { setStorageError("Saved history is unavailable or invalid. New chats will stay in memory for this session."); }
      setReady(true);
    });
    return () => { mounted = false; };
  }, []);
  const commit = useCallback((next: Conversation[]) => {
    dataRef.current = [...next].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    setConversations(dataRef.current);
    if (writableRef.current) {
      try { localStorage.setItem(HISTORY_KEY, serializeHistory(dataRef.current)); }
      catch { writableRef.current = false; setStorageError("Could not save history to this browser. New changes will stay in memory for this session."); }
    }
  }, []);
  const save = useCallback((conversation: Conversation) => commit([conversation, ...dataRef.current.filter((item) => item.id !== conversation.id)]), [commit]);
  const remove = useCallback((id: string) => commit(dataRef.current.filter((item) => item.id !== id)), [commit]);
  const find = useCallback((id: string) => dataRef.current.find((item) => item.id === id), []);
  return { conversations, ready, storageError, save, remove, find };
}
