import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";

interface GoogleUserData {
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  email?: string;
  sub?: string;
  [key: string]: unknown;
}

interface User {
  id: string;
  email: string;
  google_user_data: GoogleUserData;
}

interface AuthContextType {
  user: User | null;
  isPending: boolean;
  redirectToLogin: () => void;
  exchangeCodeForSessionToken: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isPending: true,
  redirectToLogin: () => {},
  exchangeCodeForSessionToken: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isPending, setIsPending] = useState(true);

  useEffect(() => {
    fetchUser();
  }, []);

  const fetchUser = async () => {
    try {
      const response = await fetch("/api/users/me");
      if (response.ok) {
        const data = await response.json();
        setUser(data);
      }
    } catch {
      // Not authenticated
    } finally {
      setIsPending(false);
    }
  };

  const redirectToLogin = useCallback(async () => {
    try {
      const response = await fetch("/api/oauth/google/redirect_url");
      const data = await response.json();
      window.location.href = data.redirectUrl;
    } catch (error) {
      console.error("Failed to get login URL:", error);
    }
  }, []);

  const exchangeCodeForSessionToken = useCallback(async () => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");

    if (!code) {
      throw new Error("No authorization code found");
    }

    const response = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });

    if (!response.ok) {
      throw new Error("Authentication failed");
    }

    await fetchUser();
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/logout");
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isPending, redirectToLogin, exchangeCodeForSessionToken, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
