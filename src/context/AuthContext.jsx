import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const AuthContext = createContext(null);

const LS_USERS_KEY = 'aurelia_demo_users_v1';
const LS_SESSION_KEY = 'aurelia_demo_active_session_v1';
const SS_SESSION_KEY = 'aurelia_demo_active_session_v1';

// Local Demo Mode seeded accounts (used ONLY when Supabase env keys are unset)
const INITIAL_DEMO_USERS = [
  {
    id: 'demo-admin-1',
    email: 'admin@aureliadining.com',
    // Stored as simple SHA-256 hex at runtime or verified via Demo helper below
    passwordHash: '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9', // admin123
    full_name: 'Marcus Sterling',
    phone: '+91 98765 43210',
    role: 'admin',
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'demo-customer-1',
    email: 'guest@aureliadining.com',
    passwordHash: '6b93ccba414ac1d0ae1e77f3fac560c748a6701ed6946735a49d463351518e16', // guest123
    full_name: 'Aarav Mehta',
    phone: '+91 98200 11223',
    role: 'customer',
    created_at: '2026-06-15T10:00:00Z',
  },
];

async function sha256Hex(text) {
  const data = new TextEncoder().encode(String(text));
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function readDemoUsers() {
  try {
    const raw = window.localStorage.getItem(LS_USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  try {
    window.localStorage.setItem(LS_USERS_KEY, JSON.stringify(INITIAL_DEMO_USERS));
  } catch {
    // ignore
  }
  return INITIAL_DEMO_USERS;
}

function writeDemoUsers(users) {
  try {
    window.localStorage.setItem(LS_USERS_KEY, JSON.stringify(users));
  } catch {
    // ignore
  }
}

function readDemoSession() {
  try {
    const raw =
      window.localStorage.getItem(LS_SESSION_KEY) ||
      window.sessionStorage.getItem(SS_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeDemoSession(session, rememberMe = true) {
  try {
    window.localStorage.removeItem(LS_SESSION_KEY);
    window.sessionStorage.removeItem(SS_SESSION_KEY);
    if (!session) return;
    if (rememberMe) {
      window.localStorage.setItem(LS_SESSION_KEY, JSON.stringify(session));
    } else {
      window.sessionStorage.setItem(SS_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore
  }
}

async function fetchSupabaseProfile(userId) {
  if (!supabase || !userId) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, phone, role, avatar_url, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) {
    // Safe least-privilege fallback: never assume admin if profile row is unavailable
    return { id: userId, role: 'customer', full_name: '', phone: '' };
  }
  return {
    ...data,
    role: data.role === 'admin' ? 'admin' : 'customer',
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);

  // Initialize session & subscribe to Supabase auth changes
  useEffect(() => {
    let active = true;

    async function init() {
      if (isSupabaseConfigured && supabase) {
        try {
          const { data } = await supabase.auth.getSession();
          const sess = data?.session || null;
          if (!active) return;
          if (sess?.user) {
            setUser(sess.user);
            setAccessToken(sess.access_token || null);
            const prof = await fetchSupabaseProfile(sess.user.id);
            if (active) setProfile(prof);
          }
        } finally {
          if (active) setLoading(false);
        }
        return;
      }

      // Demo Mode session restore
      const demoSess = readDemoSession();
      if (demoSess?.user) {
        const users = readDemoUsers();
        const fresh = users.find((u) => u.id === demoSess.user.id);
        if (fresh) {
          setUser({ id: fresh.id, email: fresh.email });
          setProfile({
            id: fresh.id,
            email: fresh.email,
            full_name: fresh.full_name,
            phone: fresh.phone || '',
            role: fresh.role === 'admin' ? 'admin' : 'customer',
            created_at: fresh.created_at,
          });
        }
      }
      if (active) setLoading(false);
    }

    init();

    if (isSupabaseConfigured && supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange(
        async (event, sess) => {
          if (event === 'PASSWORD_RECOVERY') {
            setIsRecoveryMode(true);
          }
          if (sess?.user) {
            setUser(sess.user);
            setAccessToken(sess.access_token || null);
            const prof = await fetchSupabaseProfile(sess.user.id);
            if (active) setProfile(prof);
          } else {
            setUser(null);
            setProfile(null);
            setAccessToken(null);
          }
          if (active) setLoading(false);
        }
      );
      return () => {
        active = false;
        listener.subscription.unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, []);

  /**
   * Unified Sign In (Customer OR Admin — role fetched securely from DB)
   */
  const signIn = useCallback(async ({ email, password, rememberMe = true }) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !password) {
      throw new Error('Please enter both your email address and password.');
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) throw new Error(error.message || 'Invalid email or password.');

      // Always verify role from secure `profiles` table in Supabase
      const prof = await fetchSupabaseProfile(data.user.id);
      setUser(data.user);
      setAccessToken(data.session?.access_token || null);
      setProfile(prof);

      if (!rememberMe) {
        try {
          window.sessionStorage.setItem('aurelia_non_persistent', '1');
        } catch {
          // ignore
        }
      }

      return { user: data.user, profile: prof, role: prof.role };
    }

    // Demo Mode verification
    const users = readDemoUsers();
    const matched = users.find((u) => u.email.toLowerCase() === cleanEmail);
    const inputHash = await sha256Hex(password);
    if (!matched || matched.passwordHash !== inputHash) {
      throw new Error('Invalid email or password.');
    }

    const safeProfile = {
      id: matched.id,
      email: matched.email,
      full_name: matched.full_name,
      phone: matched.phone || '',
      role: matched.role === 'admin' ? 'admin' : 'customer',
      created_at: matched.created_at,
    };
    const nextUser = { id: matched.id, email: matched.email };
    setUser(nextUser);
    setProfile(safeProfile);
    writeDemoSession({ user: nextUser }, rememberMe);
    return { user: nextUser, profile: safeProfile, role: safeProfile.role };
  }, []);

  /**
   * Customer Sign Up — ALWAYS assigns role = 'customer'.
   * Never accepts or forwards a role field from the UI.
   */
  const signUp = useCallback(async ({ fullName, email, phone = '', password }) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(fullName || '').trim();
    if (cleanName.length < 2) {
      throw new Error('Please enter your full name.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('Please enter a valid email address.');
    }
    if (!password || password.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          // Never send `role` in metadata; DB trigger hardcodes role = 'customer'
          data: {
            full_name: cleanName,
            phone: String(phone || '').trim(),
          },
          emailRedirectTo: `${window.location.origin}/#/login`,
        },
      });
      if (error) throw new Error(error.message || 'Could not create account.');

      if (data.session?.user) {
        const prof = await fetchSupabaseProfile(data.session.user.id);
        setUser(data.session.user);
        setAccessToken(data.session.access_token || null);
        setProfile(prof);
        return { needsEmailConfirmation: false, role: prof.role };
      }

      return { needsEmailConfirmation: true, role: 'customer' };
    }

    // Demo Mode signup — strictly hardcoded to 'customer'
    const users = readDemoUsers();
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email already exists.');
    }
    const passwordHash = await sha256Hex(password);
    const newUser = {
      id: `demo-cust-${Date.now()}`,
      email: cleanEmail,
      passwordHash,
      full_name: cleanName,
      phone: String(phone || '').trim(),
      role: 'customer',
      created_at: new Date().toISOString(),
    };
    writeDemoUsers([...users, newUser]);

    const safeProfile = {
      id: newUser.id,
      email: newUser.email,
      full_name: newUser.full_name,
      phone: newUser.phone,
      role: 'customer',
      created_at: newUser.created_at,
    };
    setUser({ id: newUser.id, email: newUser.email });
    setProfile(safeProfile);
    writeDemoSession({ user: { id: newUser.id, email: newUser.email } }, true);
    return { needsEmailConfirmation: false, role: 'customer' };
  }, []);

  /**
   * Google OAuth Sign-In (Supabase Auth)
   */
  const signInWithGoogle = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error(
        'Google Sign-In requires Supabase Auth to be configured with Google OAuth credentials.'
      );
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/#/login?oauth=callback`,
      },
    });
    if (error) throw new Error(error.message || 'Google Sign-In failed.');
  }, []);

  /**
   * Forgot Password — sends reset link via Supabase
   */
  const requestPasswordReset = useCallback(async (email) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('Enter a valid email address.');
    }

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/#/login?mode=recovery`,
      });
      if (error) throw new Error(error.message || 'Unable to send reset email.');
      return { sent: true, demo: false };
    }

    return { sent: true, demo: true };
  }, []);

  /**
   * Complete Password Reset after opening Supabase recovery link
   */
  const updatePassword = useCallback(async (newPassword) => {
    if (!newPassword || newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters.');
    }
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Password update requires live Supabase Auth.');
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message || 'Failed to update password.');
    setIsRecoveryMode(false);
    return true;
  }, []);

  /**
   * Update editable profile fields (name & phone ONLY — never role)
   */
  const updateProfile = useCallback(
    async ({ fullName, phone }) => {
      if (!user) throw new Error('Not signed in.');
      const cleanName = String(fullName || '').trim();
      const cleanPhone = String(phone || '').trim();
      if (cleanName.length < 2) throw new Error('Full name is required.');

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('profiles')
          .update({ full_name: cleanName, phone: cleanPhone })
          .eq('id', user.id)
          .select('id, email, full_name, phone, role, avatar_url, created_at')
          .single();
        if (error) throw new Error(error.message || 'Could not update profile.');
        setProfile({ ...data, role: data.role === 'admin' ? 'admin' : 'customer' });
        return data;
      }

      const users = readDemoUsers();
      const updated = users.map((u) =>
        u.id === user.id ? { ...u, full_name: cleanName, phone: cleanPhone } : u
      );
      writeDemoUsers(updated);
      const nextProf = { ...profile, full_name: cleanName, phone: cleanPhone };
      setProfile(nextProf);
      return nextProf;
    },
    [user, profile]
  );

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    writeDemoSession(null);
    setUser(null);
    setProfile(null);
    setAccessToken(null);
    setIsRecoveryMode(false);
  }, []);

  const isAuthenticated = Boolean(user && profile);
  const role = profile?.role || null;
  const isAdmin = isAuthenticated && role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role,
        accessToken,
        isAuthenticated,
        isAdmin,
        loading,
        isRecoveryMode,
        signIn,
        signUp,
        signInWithGoogle,
        requestPasswordReset,
        updatePassword,
        updateProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
