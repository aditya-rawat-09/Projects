import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

const API_URL = '/api';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    axios.get(`${API_URL}/auth/me`)
      .then((res) => setUser(res.data.user))
      .catch((error) => {
        if (error.response?.status !== 401) {
          setAuthError('Could not verify your session. Check your connection and refresh.');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await axios.post(`${API_URL}/auth/login`, { email, password });
    setUser(res.data.user);
    setAuthError('');
  };

  const register = async (userData) => {
    const res = await axios.post(`${API_URL}/auth/register`, userData);
    setUser(res.data.user);
    setAuthError('');
  };

  const logout = async () => {
    try {
      await axios.post(`${API_URL}/auth/logout`);
    } catch (error) {
      setAuthError('Could not end the session. Check your connection and try again.');
      throw error;
    }
    setUser(null);
    setAuthError('');
  };

  const deleteAccount = async () => {
    await axios.delete(`${API_URL}/auth/me`);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, deleteAccount, loading, authError }}>
      {children}
    </AuthContext.Provider>
  );
};
