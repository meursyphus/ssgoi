"use client";
import {
  createContext,
  useContext,
  useState,
  useRef,
  type ReactNode,
} from "react";

function useAccount() {
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [origin, setOrigin] = useState("/demo/mango-bank");
  const offset = useRef(0);
  return {
    filter,
    setFilter,
    search,
    setSearch,
    hidden,
    setHidden,
    notes,
    setNotes,
    offset,
    origin,
    setOrigin,
  };
}
const AccountContext = createContext<ReturnType<typeof useAccount> | null>(
  null,
);

export function AccountProvider({ children }: { children: ReactNode }) {
  return (
    <AccountContext.Provider value={useAccount()}>
      {children}
    </AccountContext.Provider>
  );
}

export function useActivity() {
  return useContext(AccountContext)!;
}
