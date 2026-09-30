import os

path = 'frontend/src/context/AuthContext.jsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

new_content = """import React, { createContext, useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null); // { token, student_id }
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // Check local storage and session storage for existing session
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const student_id = localStorage.getItem('student_id') || sessionStorage.getItem('student_id');
    
    if (token && student_id) {
      setUser({ token, student_id: parseInt(student_id) });
    }
    setLoading(false);
  }, []);

  const login = (token, student_id, rememberMe = false) => {
    if (rememberMe) {
      localStorage.setItem('token', token);
      localStorage.setItem('student_id', student_id);
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('student_id');
    } else {
      sessionStorage.setItem('token', token);
      sessionStorage.setItem('student_id', student_id);
      localStorage.removeItem('token');
      localStorage.removeItem('student_id');
    }
    setUser({ token, student_id: parseInt(student_id) });
    navigate('/dashboard');
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('student_id');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('student_id');
    setUser(null);
    navigate('/sign-in');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
"""

with open(path, 'w', encoding='utf-8') as f:
    f.write(new_content)
