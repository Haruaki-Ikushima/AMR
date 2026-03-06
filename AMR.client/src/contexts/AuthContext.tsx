import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type UserRole = 'user' | 'admin';

interface AuthUser {
  username: string;
  role: UserRole;
}

interface AuthContextType {
  user: AuthUser | null;
  login: (username: string, password: string) => boolean;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);

  const login = useCallback((username: string, password: string): boolean => {
    // 認証チェック
    if (username === 'user' && password === 'user') {
      setUser({ username: 'user', role: 'user' });
      return true;
    } else if (username === 'admin' && password === 'admin') {
      setUser({ username: 'admin', role: 'admin' });
      return true;
    }
    return false;
  }, []);

  const logout = useCallback(() => {
    setUser(null);
  }, []);

  const isAuthenticated = user !== null;

  const value = useMemo(() => ({ user, login, logout, isAuthenticated }), [user, login, logout, isAuthenticated]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
