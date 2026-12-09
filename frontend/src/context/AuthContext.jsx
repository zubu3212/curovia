
import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import client from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savedPhoto, setSavedPhoto] = useState(null);
  const pendingSignIn = useRef(null);
  const profilePhoto = savedPhoto?.token === token ? savedPhoto?.value ?? null : null;

  useEffect(() => {
    if (!token) return;
    let active = true;
    client.get('/api/profile/photo').then((response) => {
      if (active) setSavedPhoto({ token, value: response.data ?? null });
    }).catch(() => {});
    return () => { active = false; };
  }, [token]);

  const updateProfilePhoto = async (photo) => {
    const response = await client.put('/api/profile/photo', { photo });
    setSavedPhoto({ token, value: response.data ?? null });
  };

  const updateDisplayName = (fullName) => {
    if (!user) return;
    const updated = { ...user, fullName };
    setUser(updated);
    localStorage.setItem('curovia_user', JSON.stringify(updated));
  };

  useEffect(() => {
    const savedToken = localStorage.getItem('curovia_token');
    const savedUser = localStorage.getItem('curovia_user');
    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem('curovia_token');
        localStorage.removeItem('curovia_user');
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const clearInvalidSession = () => {
      pendingSignIn.current = null;
      setSavedPhoto(null);
      setUser(null);
      setToken(null);
    };
    window.addEventListener('curovia:unauthorized', clearInvalidSession);
    return () => window.removeEventListener('curovia:unauthorized', clearInvalidSession);
  }, []);

  const login = async (username, password) => {
    const res = await client.post('/api/auth/login', { username, password });
    return startSession(res, username);
  };

  const loginWithGoogle = async (credential) => {
    const res = await client.post('/api/auth/google', { credential });
    return startSession(res);
  };

  const startSession = (res, username) => {
    
    // Support both wrapped { success: true, data: { token, ... } } and flat { token, ... }
    const authData = (res && res.data) ? res.data : res;
    const jwtToken = authData?.token || res?.token;
    
    if (jwtToken) {
      const userRole = authData?.role || authData?.user?.role || res?.role || 'PATIENT';
      const userObj = {
        ...authData,
        token: jwtToken,
        role: userRole,
        fullName: authData?.fullName || authData?.username || username,
        username: authData?.username || username,
      };

      setToken(jwtToken);
      setUser(userObj);
      localStorage.setItem('curovia_token', jwtToken);
      localStorage.setItem('curovia_user', JSON.stringify(userObj));
      return userObj;
    }
    throw new Error(res?.message || 'Login failed');
  };

  const register = async (userData) => {
    const response = await client.post('/api/auth/register', userData);
    if (!response?.success) throw new Error(response?.message || 'Registration failed');
    pendingSignIn.current = { username: userData.username, password: userData.password };
  };

  const takePendingSignIn = useCallback(() => {
    const credentials = pendingSignIn.current;
    pendingSignIn.current = null;
    return credentials;
  }, []);

  const logout = () => {
    pendingSignIn.current = null;
    setSavedPhoto(null);
    setUser(null);
    setToken(null);
    localStorage.removeItem('curovia_token');
    localStorage.removeItem('curovia_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!token,
        role: user?.role,
        profilePhoto,
        updateProfilePhoto,
        updateDisplayName,
        login,
        loginWithGoogle,
        register,
        takePendingSignIn,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
