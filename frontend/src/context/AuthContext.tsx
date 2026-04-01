import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role?: 'ADMIN' | 'MEMBER';
}

interface AuthContextType {
  user: User | null;
  orgId: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ organizationId: string; role: string }>;
  register: (data: any) => Promise<any>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      api.get('/auth/me')
        .then(res => {
          const userData = res.data.data;
          setUser(userData);
          setOrgId(userData.organizationId);
        })
        .catch(() => {
          localStorage.clear();
          setUser(null);
          setOrgId(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    const { accessToken, refreshToken, user: u, organizationId, role } = res.data.data;
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    setUser({ ...u, role });
    setOrgId(organizationId);
    return { organizationId, role };
  };

  const register = async (data: any) => {
    const res = await api.post('/auth/register', data);
    const { accessToken, refreshToken, user: u, org, role } = res.data.data;
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    setUser({ ...u, role });
    setOrgId(org.id);
    return org;
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem('refreshToken');
    try {
      if (refreshToken) {
        await api.post('/auth/logout', { refreshToken });
      }
    } catch (err) {
      console.error('Logout error', err);
    }
    localStorage.clear();
    setUser(null);
    setOrgId(null);
  };

  return (
    <AuthContext.Provider value={{ user, orgId, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
