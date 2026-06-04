import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from "react";
import { api } from "../api/client";
import type { ActiveRole, MeResponse } from "../types";
import { routes } from "../routes";

interface AuthContextValue {
  me: MeResponse | null;
  activeRole: ActiveRole;
  loading: boolean;
  signIn: (email: string, password: string, institutionHint?: string) => Promise<void>;
  startPasswordless: (email: string, returnTo: string) => Promise<string>;
  verifyPasswordless: (challengeId: string, code: string) => Promise<void>;
  signOut: () => Promise<void>;
  setActiveRole: (role: ActiveRole) => void;
  homePath: string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function defaultRole(me: MeResponse | null): ActiveRole {
  return me?.roles[0] ?? "educator";
}

function canUseRole(me: MeResponse, role: ActiveRole) {
  if (role === "reviewer") return me.roles.includes("educator");
  return me.roles.includes(role);
}

function homeForRole(role: ActiveRole) {
  if (role === "student") return routes.student.assignments;
  if (role === "admin") return routes.admin.policy;
  if (role === "reviewer") return routes.educator.reports;
  return routes.educator.assignments;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [activeRole, setActiveRoleState] = useState<ActiveRole>(() => {
    const stored = localStorage.getItem("drafttrace.activeRole");
    return stored === "student" || stored === "admin" || stored === "reviewer" ? stored : "educator";
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!localStorage.getItem("drafttrace.accessToken")) {
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }
    api.me
      .get()
      .then((nextMe) => {
        if (cancelled) return;
        setMe(nextMe);
        setActiveRoleState((role) => (canUseRole(nextMe, role) ? role : defaultRole(nextMe)));
      })
      .catch(() => {
        localStorage.removeItem("drafttrace.accessToken");
        localStorage.removeItem("drafttrace.refreshToken");
        if (!cancelled) setMe(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    localStorage.setItem("drafttrace.activeRole", activeRole);
  }, [activeRole]);

  const signIn = useCallback(async (email: string, password: string, institutionHint?: string) => {
    const response = await api.auth.login(email, password, institutionHint);
    localStorage.setItem("drafttrace.accessToken", response.tokens.access_token);
    if (response.tokens.refresh_token) localStorage.setItem("drafttrace.refreshToken", response.tokens.refresh_token);
    const nextMe = await api.me.get();
    setMe(nextMe);
    setActiveRoleState(nextMe.roles[0]);
  }, []);

  const startPasswordless = useCallback(async (email: string, returnTo: string) => {
    const response = await api.auth.startPasswordless(email, returnTo);
    return response.challenge_id;
  }, []);

  const verifyPasswordless = useCallback(async (challengeId: string, code: string) => {
    const response = await api.auth.verifyPasswordless(challengeId, code);
    localStorage.setItem("drafttrace.accessToken", response.tokens.access_token);
    if (response.tokens.refresh_token) localStorage.setItem("drafttrace.refreshToken", response.tokens.refresh_token);
    const nextMe = await api.me.get();
    setMe(nextMe);
    setActiveRoleState(nextMe.roles[0]);
  }, []);

  const signOut = useCallback(async () => {
    const refreshToken = localStorage.getItem("drafttrace.refreshToken") ?? undefined;
    try {
      await api.auth.logout(refreshToken);
    } finally {
      localStorage.removeItem("drafttrace.accessToken");
      localStorage.removeItem("drafttrace.refreshToken");
      setMe(null);
      setActiveRoleState("educator");
    }
  }, []);

  const setActiveRole = useCallback((role: ActiveRole) => {
    setActiveRoleState(role);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      me,
      activeRole,
      loading,
      signIn,
      startPasswordless,
      verifyPasswordless,
      signOut,
      setActiveRole,
      homePath: homeForRole(activeRole)
    }),
    [activeRole, loading, me, signIn, signOut, startPasswordless, verifyPasswordless, setActiveRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
