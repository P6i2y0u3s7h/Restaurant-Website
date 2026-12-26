import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Phone,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { useToast } from '../ui/ToastProvider';
import { Logo } from '../ui/Logo';
import { DiamondDivider } from '../ui/Ornament';

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.27-.96 2.34-2.04 3.06l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.06-1.42-.19-2.04H12z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.75 0 5.06-.91 6.75-2.48l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.66 0-4.91-1.8-5.72-4.21H2.87v2.64A10 10 0 0 0 12 22z"
      />
      <path
        fill="#4A90E2"
        d="M6.28 13.73A6 6 0 0 1 5.96 12c0-.6.11-1.18.32-1.73V7.63H2.87A10 10 0 0 0 2 12c0 1.61.39 3.14 1.07 4.37l3.21-2.64z"
      />
      <path
        fill="#FBBC05"
        d="M12 6.06c1.5 0 2.84.52 3.9 1.53l2.93-2.93C17.05 2.99 14.74 2 12 2A10 10 0 0 0 2.87 7.63l3.41 2.64C7.09 7.86 9.34 6.06 12 6.06z"
      />
    </svg>
  );
}

/**
 * Unified Login, Create Account, Forgot Password & Recovery Page.
 * Both Customers and Admins authenticate through this SINGLE form;
 * role is checked securely from the database after authentication.
 */
export function AuthPage({ onBackHome, onAuthenticated }) {
  const {
    signIn,
    signUp,
    signInWithGoogle,
    requestPasswordReset,
    updatePassword,
    isAuthenticated,
    role,
    isRecoveryMode,
    loading,
  } = useAuth();
  const { showToast } = useToast();

  // 'login' | 'signup' | 'forgot' | 'recovery'
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  useEffect(() => {
    if (isRecoveryMode || window.location.hash.includes('mode=recovery')) {
      setMode('recovery');
    }
  }, [isRecoveryMode]);

  // If already signed in (e.g. after Google OAuth redirect), route by role automatically
  useEffect(() => {
    if (!loading && isAuthenticated && !isRecoveryMode && mode !== 'recovery') {
      onAuthenticated(role);
    }
  }, [loading, isAuthenticated, role, isRecoveryMode, mode, onAuthenticated]);

  const clearFeedback = () => {
    setError('');
    setInfoMessage('');
  };

  const switchMode = (next) => {
    clearFeedback();
    setShowPassword(false);
    setPassword('');
    setConfirmPassword('');
    setMode(next);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setError('Please enter a valid email address.');
    }
    if (!password) {
      return setError('Please enter your password.');
    }

    setSubmitting(true);
    try {
      const result = await signIn({ email, password, rememberMe });
      showToast(
        result.role === 'admin'
          ? 'Welcome back. Opening Admin Dashboard...'
          : `Welcome back, ${result.profile?.full_name || 'Guest'}!`
      );
      onAuthenticated(result.role);
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (fullName.trim().length < 2) {
      return setError('Please enter your full name.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setError('Please enter a valid email address.');
    }
    if (password.length < 6) {
      return setError('Password must be at least 6 characters.');
    }
    if (password !== confirmPassword) {
      return setError('Passwords do not match.');
    }

    setSubmitting(true);
    try {
      const res = await signUp({ fullName, email, phone, password });
      if (res.needsEmailConfirmation) {
        setInfoMessage(
          'Account created! Please check your inbox and verify your email before signing in.'
        );
        setMode('login');
        setPassword('');
        setConfirmPassword('');
        return;
      }
      showToast('Welcome to Aurelia! Your account is ready.');
      onAuthenticated('customer');
    } catch (err) {
      setError(err.message || 'Could not create your account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    clearFeedback();
    setSubmitting(true);
    try {
      const res = await requestPasswordReset(email);
      setInfoMessage(
        res.demo
          ? 'Password reset emails activate once Supabase Auth is connected. In Demo Mode, use the sample credentials listed below.'
          : `A password reset link has been sent to ${email.trim()}.`
      );
    } catch (err) {
      setError(err.message || 'Could not send reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecovery = async (e) => {
    e.preventDefault();
    clearFeedback();
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirmPassword) return setError('Passwords do not match.');

    setSubmitting(true);
    try {
      await updatePassword(password);
      showToast('Password updated! Please continue to your account.');
      setMode('login');
      onAuthenticated(role || 'customer');
    } catch (err) {
      setError(err.message || 'Could not update password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    clearFeedback();
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err.message || 'Google Sign-In unavailable.');
      setGoogleLoading(false);
    }
  };

  const headingCopy = {
    login: { title: 'Welcome Back', sub: 'Sign in to continue your Aurelia experience.' },
    signup: { title: 'Create Account', sub: 'Join Aurelia for seamless ordering & reservations.' },
    forgot: { title: 'Reset Password', sub: 'Enter your email and we will send a recovery link.' },
    recovery: { title: 'New Password', sub: 'Choose a secure password for your account.' },
  }[mode];

  return (
    <div className="min-h-screen bg-obsidian-deep flex flex-col items-center justify-center p-5 relative overflow-hidden">
      {/* Subtle candlelit backdrop */}
      <div className="pointer-events-none fixed inset-0 opacity-20">
        <img
          src="/images/hero-interior.jpg"
          alt=""
          className="h-full w-full object-cover"
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-obsidian-deep/85" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md border border-gold/25 bg-obsidian-soft/95 p-7 sm:p-10 shadow-[0_32px_90px_rgba(0,0,0,0.75)] backdrop-blur-md my-8"
      >
        <div className="flex flex-col items-center text-center mb-7">
          <Logo compact onClick={onBackHome} />
          <DiamondDivider className="my-5" />
          <h1 className="font-serif text-3xl sm:text-4xl text-cream">
            {headingCopy.title}
          </h1>
          <p className="mt-2 text-xs text-silver leading-relaxed">
            {headingCopy.sub}
          </p>
        </div>

        {/* Feedback banners */}
        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              key="err"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-5 flex items-start gap-2.5 border border-red-500/40 bg-red-950/30 px-3.5 py-2.5 text-xs text-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </motion.div>
          )}
          {infoMessage && (
            <motion.div
              key="info"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-5 flex items-start gap-2.5 border border-emerald-400/40 bg-emerald-950/25 px-3.5 py-2.5 text-xs text-emerald-200"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{infoMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* LOGIN FORM */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/75" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-luxury !pl-10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/75" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-luxury !pl-10 !pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-silver hover:text-gold transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex cursor-pointer items-center gap-2 text-cream-muted">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#E4C590]"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => switchMode('forgot')}
                className="text-gold hover:text-gold-light transition-colors"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-luxury-solid w-full mt-2 disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing In...
                </>
              ) : (
                'Login'
              )}
            </button>

            <div className="relative my-5 flex items-center justify-center">
              <span className="h-px flex-1 bg-white/10" />
              <span className="px-3 text-[10px] uppercase tracking-[0.22em] text-silver">
                Or
              </span>
              <span className="h-px flex-1 bg-white/10" />
            </div>

            <button
              type="button"
              onClick={handleGoogle}
              disabled={googleLoading}
              className="flex w-full items-center justify-center gap-2.5 border border-white/15 bg-obsidian-card px-4 py-3 text-xs font-medium tracking-wider text-cream transition-colors hover:border-gold/50 hover:bg-obsidian-elevated disabled:opacity-60"
            >
              {googleLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-gold" />
              ) : (
                <GoogleIcon />
              )}
              Continue with Google
            </button>

            <p className="pt-3 text-center text-xs text-silver">
              New to Aurelia?{' '}
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="font-semibold text-gold hover:text-gold-light underline-offset-4 hover:underline"
              >
                Create Account
              </button>
            </p>

            {/* Unobtrusive Demo Mode hint when Supabase keys aren't configured yet */}
            {!isSupabaseConfigured && (
              <div className="mt-4 flex items-start gap-2 border border-gold/20 bg-obsidian-card/70 px-3 py-2.5 text-[11px] text-silver">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                <div className="space-y-0.5">
                  <p className="text-gold-light font-medium">Local Demo Mode</p>
                  <p>Customer: <code className="text-cream">guest@aureliadining.com</code> / <code className="text-cream">guest123</code></p>
                  <p>Admin: <code className="text-cream">admin@aureliadining.com</code> / <code className="text-cream">admin123</code></p>
                </div>
              </div>
            )}
          </form>
        )}

        {/* CREATE ACCOUNT FORM (Customer role enforced by DB trigger) */}
        {mode === 'signup' && (
          <form onSubmit={handleSignup} className="space-y-4" noValidate>
            <div>
              <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                Full Name *
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/75" />
                <input
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Mehta"
                  className="input-luxury !pl-10"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/75" />
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-luxury !pl-10"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                Phone Number (optional)
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/75" />
                <input
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="input-luxury !pl-10"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                Password *
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/75" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="input-luxury !pl-10 !pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-silver hover:text-gold"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                Confirm Password *
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="input-luxury"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-luxury-solid w-full mt-2 disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating Account...
                </>
              ) : (
                'Create Account'
              )}
            </button>

            <button
              type="button"
              onClick={handleGoogle}
              disabled={googleLoading}
              className="flex w-full items-center justify-center gap-2.5 border border-white/15 bg-obsidian-card px-4 py-3 text-xs font-medium tracking-wider text-cream transition-colors hover:border-gold/50 hover:bg-obsidian-elevated"
            >
              <GoogleIcon />
              Sign up with Google
            </button>

            <p className="pt-2 text-center text-xs text-silver">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-semibold text-gold hover:text-gold-light"
              >
                Sign In
              </button>
            </p>
          </form>
        )}

        {/* FORGOT PASSWORD */}
        {mode === 'forgot' && (
          <form onSubmit={handleForgot} className="space-y-4" noValidate>
            <div>
              <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                Account Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold/75" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-luxury !pl-10"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="btn-luxury-solid w-full disabled:opacity-70"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Send Reset Link'}
            </button>
            <p className="text-center text-xs text-silver">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="text-gold hover:text-gold-light"
              >
                Back to Sign In
              </button>
            </p>
          </form>
        )}

        {/* PASSWORD RECOVERY */}
        {mode === 'recovery' && (
          <form onSubmit={handleRecovery} className="space-y-4" noValidate>
            <div>
              <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                New Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="input-luxury"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-cream-muted">
                Confirm New Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="input-luxury"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="btn-luxury-solid w-full"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Update Password'}
            </button>
          </form>
        )}

        <button
          type="button"
          onClick={onBackHome}
          className="mt-7 flex w-full items-center justify-center gap-2 text-xs uppercase tracking-[0.2em] text-silver hover:text-gold transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Return to Restaurant Website
        </button>
      </motion.div>
    </div>
  );
}
