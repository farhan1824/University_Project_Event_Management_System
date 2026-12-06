import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { authAPI } from '../services/api';
import { auth, signOut } from '../firebase/firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';

const AuthContext = createContext();

const readCachedUser = () => {
  try {
    const raw = localStorage.getItem('eventops_user');
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => readCachedUser());
  const [loading, setLoading] = useState(() => !readCachedUser());
  const recentLoginRef = useRef({ uid: null, at: 0 });

  // Synchronize Firebase Auth State with Backend Database Session
  useEffect(() => {
    let unsubscribe = () => {};

    if (auth) {
      unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
        if (fbUser) {
          // Skip redundant /api/auth/login call if LoginView just authenticated this exact user
          const isRecentManualLogin =
            recentLoginRef.current.uid === fbUser.uid &&
            Date.now() - recentLoginRef.current.at < 8000;
          if (isRecentManualLogin) {
            setLoading(false);
            return;
          }

          try {
            // Keep phone from cached user if already present
            const cached = readCachedUser();
            const cachedPhone = cached?.phone || null;

            // Sync with backend in background (UI already hydrated if cached)
            const res = await authAPI.login({
              email: fbUser.email,
              name: fbUser.displayName || fbUser.email.split('@')[0],
              avatar: fbUser.photoURL,
              phone: fbUser.phoneNumber || cachedPhone || null,
              uid: fbUser.uid
            });
            if (res.data.success) {
              const syncedUser = {
                ...res.data.data,
                phone: res.data.data.phone || cachedPhone || null
              };
              setUser(syncedUser);
              localStorage.setItem('eventops_user', JSON.stringify(syncedUser));
            }
          } catch (e) {
            console.error('[AuthSync] Error syncing Firebase user:', e);
            // Preserve existing session from localStorage if present instead of kicking to login
            const cached = readCachedUser();
            if (cached) {
              setUser(cached);
            }
          }
        } else {
          // No active Firebase session
          localStorage.removeItem('eventops_user');
          setUser(null);
        }
        setLoading(false);
      });
    } else {
      const stored = readCachedUser();
      setUser(stored);
      setLoading(false);
    }

    return () => unsubscribe();
  }, []);

  // Login handler
  const login = async (userData) => {
    try {
      if (userData?.uid) {
        recentLoginRef.current = { uid: userData.uid, at: Date.now() };
      }
      const res = await authAPI.login(userData);
      if (res.data.success) {
        const loggedUser = {
          ...res.data.data,
          phone: res.data.data.phone || userData.phone || null
        };
        setUser(loggedUser);
        localStorage.setItem('eventops_user', JSON.stringify(loggedUser));
        return loggedUser;
      }
    } catch (err) {
      console.error('Login error:', err);
      throw err;
    }
  };

  // Logout handler
  const logout = async () => {
    try {
      if (auth) {
        await signOut(auth);
      }
    } catch (e) {
      console.warn('Firebase signOut note:', e);
    }
    setUser(null);
    localStorage.removeItem('eventops_user');
  };

  // Update user in state and localStorage
  const updateUser = (updatedData) => {
    setUser(prev => {
      if (!prev) return null;
      const merged = { ...prev, ...updatedData };
      localStorage.setItem('eventops_user', JSON.stringify(merged));
      return merged;
    });
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      login,
      logout,
      updateUser,
      isCreator: user?.role === 'EVENT_CREATOR',
      isLeader: user?.role === 'TEAM_LEADER',
      isWorker: user?.role === 'WORKER'
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
