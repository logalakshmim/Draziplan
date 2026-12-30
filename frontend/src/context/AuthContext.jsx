import { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService.js';
import { changeAppLanguage } from '../i18n/i18n.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = async () => {
    try {
      const data = await authService.getMe();
      setUser(data.user);
      if (data.user?.languagePreference) {
        changeAppLanguage(data.user.languagePreference);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    setUser(data.user);
    if (data.user?.languagePreference) {
      changeAppLanguage(data.user.languagePreference);
    }
    return data;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    setUser(data.user);
    if (data.user?.languagePreference) {
      changeAppLanguage(data.user.languagePreference);
    }
    return data;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  };

  const switchLanguage = async (lang) => {
    changeAppLanguage(lang);
    if (user) {
      try {
        await authService.updateLanguage(lang);
        setUser((prev) => (prev ? { ...prev, languagePreference: lang } : null));
      } catch {
        // LocalStorage already saved
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        switchLanguage,
        refreshUser: fetchCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
