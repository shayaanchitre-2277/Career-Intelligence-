import React, { createContext, useState, useEffect, useContext } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [appUser, setAppUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;

    async function loadUserSession(currentSession) {
      if (currentSession?.user) {
        setSession(currentSession);
        setUser(currentSession.user);
        try {
          const { getCurrentStudent } = await import('../services/api');
          const studentData = await getCurrentStudent();
          if (mounted) {
            setAppUser({ ...studentData, student_id: studentData.id });
          }
        } catch (err) {
          console.error("Failed to load application student profile", err);
          if (mounted) setAppUser(null);
        }
      } else {
        if (mounted) {
          setSession(null);
          setUser(null);
          setAppUser(null);
        }
      }
      if (mounted) setLoading(false);
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      loadUserSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setLoading(true); // Re-trigger loading on auth state change to fetch fresh profile
        loadUserSession(session);
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email, password) => {
    return supabase.auth.signInWithPassword({ email, password });
  };

  const signUp = async (email, password) => {
    return supabase.auth.signUp({ email, password });
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const value = {
    session,
    user,
    appUser,
    loading,
    signIn,
    signUp,
    signOut,
    login: signIn,
    logout: signOut
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
