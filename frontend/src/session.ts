// ログインしている人を、どの画面からでも読めるようにする（App.tsx で値を入れる）
import { createContext, useContext } from "react";
import type { User } from "./api";

export type Session = { user: User | null; setUser: (user: User | null) => void };

export const SessionContext = createContext<Session>({ user: null, setUser: () => {} });

export function useSession(): Session {
  return useContext(SessionContext);
}
