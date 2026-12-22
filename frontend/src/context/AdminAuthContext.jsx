import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiFetch, setToken, clearToken } from '../services/api';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setTokenState] = useState(
    typeof localStorage !== 'undefined' ? localStorage.getItem('ondeck_admin_token') : null
  );
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);

  const verify = useCallback(async () => {
    setLoading(true);
    try {
      const tok =
        typeof localStorage !== 'undefined' ? localStorage.getItem('ondeck_admin_token') : null;
      if (!tok) {
        setUser(null);
        setTokenState(null);
        setVerified(true);
        return { ok: false };
      }
      const data = await apiFetch('/auth/me');
      let me = data && data.data && data.data.user
        ? data.data.user
        : (data && data.data ? data.data : data);
      if (!me || me.role !== 'admin') {
        clearToken();
        setUser(null);
        setTokenState(null);
        setVerified(true);
        return { ok: false };
      }
      setUser(me);
      setTokenState(tok);
      setVerified(true);
      return { ok: true, user: me };
    } catch (e) {
      clearToken();
      setUser(null);
      setTokenState(null);
      setVerified(true);
      return { ok: false, error: e };
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    verify();
  }, [verify]);

  const login = useCallback(async (email, password) => {
    setLoading(true);
    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      const resData = data && data.data ? data.data : data;
      const tok = resData.token;
      const usr = resData.user;
      if (!tok) {
        return { ok: false, errors: { _: 'Invalid response from server' } };
      }
      setToken(tok);
      setTokenState(tok);
      if (usr && usr.role === 'admin') {
        setUser(usr);
        setVerified(true);
        return { ok: true, user: usr };
      }
      const verifyRes = await verify();
      if (!verifyRes.ok) {
        return { ok: false, errors: { _: 'Account is not an administrator' } };
      }
      return { ok: true, user: verifyRes.user };
    } catch (e) {
      if (e.status === 422 || e.status === 401) {
        const errs = {};
        const data = e.data || {};
        if (data.errors) {
          for (const k of Object.keys(data.errors)) {
            const arr = data.errors[k];
            errs[k] = Array.isArray(arr) ? arr[0] : String(arr);
          }
        }
        if (!Object.keys(errs).length) {
          errs._ = data.message || e.message || 'Invalid credentials';
        }
        return { ok: false, errors: errs };
      }
      return { ok: false, errors: { _: e.message || 'Login failed' } };
    } finally {
      setLoading(false);
    }
  }, [verify]);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
    } finally {
      clearToken();
      setUser(null);
      setTokenState(null);
      setVerified(false);
    }
  }, []);

  const value = useMemo(
    () => ({ user, token, loading, verified, login, logout, verify }),
    [user, token, loading, verified, login, logout, verify]
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  }
  return ctx;
}
