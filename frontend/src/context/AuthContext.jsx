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

  const activeUserIdRef = React.useRef(null);
  const authRequestIdRef = React.useRef(0);

  const refreshProfile = async () => {
    try {
      const { getCurrentStudent } = await import('../services/api');
      const studentData = await getCurrentStudent();
      setAppUser({ ...studentData, student_id: studentData.id });
      return studentData;
    } catch (err) {
      console.error("Failed to refresh student profile", err);
      return null;
    }
  };

  useEffect(() => {
    let mounted = true;

    async function handleAuthChange(event, currentSession) {
      const requestId = ++authRequestIdRef.current;
      const currentUser = currentSession?.user || null;
      const currentUserId = currentUser?.id || null;

      // Update auth token/session synchronously
      setSession(currentSession);
      setUser(currentUser);

      if (!currentUser) {
        activeUserIdRef.current = null;
        if (mounted) {
          setAppUser(null);
          setLoading(false);
        }
        return;
      }

      // If user changed or we don't have a profile yet, load profile
      const isNewUser = activeUserIdRef.current !== currentUserId;
      if (isNewUser) {
        activeUserIdRef.current = currentUserId;
        if (mounted) {
          setLoading(true);
        }
      } else if (event === 'TOKEN_REFRESHED') {
        // Routine token refresh for already established user:
        // Token is updated above; skip redundant profile fetch and avoid blocking UI
        return;
      }

      try {
        const { getCurrentStudent } = await import('../services/api');
        const studentData = await getCurrentStudent();
        // Ignore stale overlapping request responses
        if (mounted && requestId === authRequestIdRef.current) {
          setAppUser({ ...studentData, student_id: studentData.id });
        }
      } catch (err) {
        console.error("Failed to load application student profile", err);
        if (mounted && requestId === authRequestIdRef.current && isNewUser) {
          setAppUser(null);
        }
      } finally {
        if (mounted && requestId === authRequestIdRef.current) {
          setLoading(false);
        }
      }
    }

    // Subscribe to onAuthStateChange as the single source of truth for auth lifecycle
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        handleAuthChange(event, session);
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
    activeUserIdRef.current = null;
    setUser(null);
    setAppUser(null);
    setSession(null);
    try {
      const { clearDashboardCache } = await import('../pages/DashboardPage');
      if (clearDashboardCache) clearDashboardCache();
    } catch (e) {}
    await supabase.auth.signOut();
    navigate('/');
  };

  const value = {
    session,
    user,
    appUser,
    setAppUser,
    refreshProfile,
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
