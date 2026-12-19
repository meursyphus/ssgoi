"use client";
import { createContext, useContext, useState, useRef } from "react";
import { base } from "./orders";
export function useStore() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState("");
  const [origin, setOrigin] = useState<string>(base);
  const [updates, setUpdates] = useState<Record<string, number>>({});
  const scrollRef = useRef<Record<string, number>>({});
  const input = useRef<HTMLInputElement>(null);
  const committedRef = useRef(false);
  return {
    query,
    setQuery,
    results,
    setResults,
    origin,
    setOrigin,
    updates,
    setUpdates,
    scrollRef,
    input,
    committedRef,
  };
}
export const Store = createContext<ReturnType<typeof useStore> | null>(null);
export function useParcel() {
  return useContext(Store)!;
}
