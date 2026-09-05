import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, getAccessToken, setTokens } from '../api/client';
import type { AuthTokens, Customer } from '../api/types';

interface AuthContextValue {
  customer: Customer | null;
  isLoading: boolean;
  applyAuth: (tokens: AuthTokens) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setIsLoading(false);
      return;
    }
    api
      .get<Customer>('account/me')
      .then(setCustomer)
      .catch(() => setTokens(null))
      .finally(() => setIsLoading(false));
  }, []);

  function applyAuth(tokens: AuthTokens) {
    setTokens({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });
    setCustomer(tokens.customer);
  }

  function logout() {
    setTokens(null);
    setCustomer(null);
  }

  return (
    <AuthContext.Provider value={{ customer, isLoading, applyAuth, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
