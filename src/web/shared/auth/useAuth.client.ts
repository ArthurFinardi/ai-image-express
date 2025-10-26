import { useCallback, useEffect, useState } from "preact/hooks";

export interface AuthUser {
  id: string;
  email?: string | null;
  roles?: string[]; // Optional roles for feature gating (e.g., 'service')
}

export interface UseAuthState {
  user: AuthUser | null;
  status: "loading" | "authenticated" | "unauthenticated";
  error: string | null;
  refresh: () => Promise<void>;
}

type SessionResponse = { user: AuthUser | null };

const fetchSession = async (): Promise<AuthUser | null> => {
  try {
    const res = await fetch("/session", { credentials: "include" });
    if (!res.ok) return null;
    const data = (await res.json()) as SessionResponse;
    return data?.user ?? null;
  } catch {
    return null;
  }
};

export const useAuth = (): UseAuthState => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<UseAuthState["status"]>("loading");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const u = await fetchSession();
    setUser(u);
    setStatus(u ? "authenticated" : "unauthenticated");
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { user, status, error, refresh: load };
};
