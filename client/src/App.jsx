import React, { createContext, useContext, useState, useEffect } from 'react';
import Login      from './pages/Login';
import AdminApp   from './pages/admin/AdminApp';
import StudentApp from './pages/student/StudentApp';

export const Auth = createContext(null);
export const useAuth = () => useContext(Auth);

export default function App() {
  const [user, setUser]   = useState(null);
  const [token, setToken] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = localStorage.getItem('ep3_token');
    const u = localStorage.getItem('ep3_user');
    if (t && u) { setToken(t); setUser(JSON.parse(u)); }
    setReady(true);
  }, []);

  const login = (u, t) => {
    setUser(u); setToken(t);
    localStorage.setItem('ep3_token', t);
    localStorage.setItem('ep3_user', JSON.stringify(u));
  };
  const logout = () => {
    setUser(null); setToken(null);
    localStorage.removeItem('ep3_token');
    localStorage.removeItem('ep3_user');
  };

  if (!ready) return <div className="splash"><div className="spin" /></div>;

  return (
    <Auth.Provider value={{ user, token, login, logout }}>
      {!user
        ? <Login />
        : user.role === 'admin'
          ? <AdminApp />
          : <StudentApp />}
    </Auth.Provider>
  );
}
