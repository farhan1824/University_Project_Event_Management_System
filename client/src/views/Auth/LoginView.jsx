import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { 
  auth, 
  googleProvider, 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  updateProfile
} from '../../firebase/firebaseConfig';
import { LogIn, UserPlus, AlertCircle, Mail, Lock, User, Phone, CheckCircle2 } from 'lucide-react';

export const LoginView = () => {
  const { login } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Warm up backend server while user is on the login screen
  useEffect(() => {
    api.get('/health').catch(() => {});
  }, []);

  // Friendly translation of Firebase Auth Error Codes
  const getFirebaseErrorMessage = (err) => {
    switch (err.code) {
      case 'auth/email-already-in-use':
        return 'This email address is already registered. Please sign in instead.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/weak-password':
        return 'Password must be at least 6 characters long.';
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Invalid email or password. Please check and try again.';
      case 'auth/popup-closed-by-user':
        return 'Google sign-in popup was closed before completing.';
      case 'auth/popup-blocked':
        return 'Google sign-in popup was blocked by your browser. Please allow popups.';
      default:
        return err.message || 'Authentication failed. Please try again.';
    }
  };

  // Email & Password Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) return;
    setError(null);
    setSuccessMessage(null);
    setLoading(true);

    try {
      let firebaseUser = null;

      if (isRegister) {
        // 1. Create User in Firebase Auth
        const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        firebaseUser = userCredential.user;

        // 2. Persist Display Name in Firebase User Profile
        if (name && name.trim()) {
          try {
            await updateProfile(firebaseUser, { displayName: name.trim() });
          } catch (profErr) {
            console.warn('Failed to update Firebase profile displayName:', profErr);
          }
        }
      } else {
        // 1. Sign In with Firebase Auth
        const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
        firebaseUser = userCredential.user;
      }

      // 3. Save / Sync user in backend database and activate session directly
      await login({
        email: firebaseUser.email,
        name: isRegister ? name.trim() : (firebaseUser.displayName || email.split('@')[0]),
        phone: phone.trim() || null,
        avatar: firebaseUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name || email)}`,
        uid: firebaseUser.uid
      });

      setSuccessMessage('Authenticated successfully!');

    } catch (err) {
      console.error('Firebase Auth Error:', err);
      setError(getFirebaseErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Google Sign-In with Firebase
  const handleGoogleSignIn = async () => {
    setError(null);
    setSuccessMessage(null);
    setLoading(true);

    try {
      // 1. Trigger Google Sign-In Popup
      const result = await signInWithPopup(auth, googleProvider);
      const fbUser = result.user;

      // 2. Save / Sync user in backend database
      await login({
        email: fbUser.email,
        name: fbUser.displayName || fbUser.email.split('@')[0],
        phone: fbUser.phoneNumber || null,
        avatar: fbUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(fbUser.displayName || fbUser.email)}`,
        uid: fbUser.uid
      });

      setSuccessMessage('Signed in with Google successfully!');

    } catch (err) {
      console.error('Google Sign-In Error:', err);
      setError(getFirebaseErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFCF8] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-3xl bg-[#101010] mx-auto flex items-center justify-center text-[#FDFCF8] font-black text-2xl shadow-xl shadow-black/10 mb-3">
            ⚡
          </div>
          <h1 className="font-display font-black text-2xl sm:text-3xl text-[#101010] tracking-tight">
            EventOps
          </h1>
          <p className="text-xs sm:text-sm text-[#101010]/60 mt-1">
            Real-time Event Operations & Escalation Platform
          </p>
        </div>

        {/* Auth Card */}
        <div className="bg-[#FDFCF8] border border-[#101010]/15 rounded-3xl p-6 sm:p-8 shadow-spatial space-y-5">
          
          {/* Toggle Sign In / Sign Up */}
          <div className="flex bg-[#101010]/5 p-1 rounded-2xl border border-[#101010]/10">
            <button
              type="button"
              onClick={() => { setIsRegister(false); setError(null); setSuccessMessage(null); }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                !isRegister ? 'bg-[#101010] text-[#FDFCF8] shadow-xs' : 'text-[#101010]/60 hover:text-[#101010]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setIsRegister(true); setError(null); setSuccessMessage(null); }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
                isRegister ? 'bg-[#101010] text-[#FDFCF8] shadow-xs' : 'text-[#101010]/60 hover:text-[#101010]'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-2xl bg-[#101010]/5 border border-[#101010]/20 text-xs text-[#101010] font-semibold flex items-center gap-2 animate-in fade-in">
              <AlertCircle size={16} className="shrink-0 text-[#101010]" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3 rounded-2xl bg-[#101010]/5 border border-[#101010]/20 text-xs text-[#101010] font-semibold flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 size={16} className="shrink-0 text-[#101010]" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {isRegister && (
              <>
                <div>
                  <label className="label-text text-xs font-bold text-[#101010] mb-1 flex items-center gap-1">
                    <User size={13} className="text-[#101010]" /> Full Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input input-sm input-bordered w-full bg-[#FDFCF8] focus:bg-[#FDFCF8] rounded-xl border-[#101010]/20 focus:border-[#101010] text-[#101010]"
                  />
                </div>

                <div>
                  <label className="label-text text-xs font-bold text-[#101010] mb-1 flex items-center gap-1">
                    <Phone size={13} className="text-[#101010]" /> Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    placeholder="+880 1700-000000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="input input-sm input-bordered w-full bg-[#FDFCF8] focus:bg-[#FDFCF8] rounded-xl border-[#101010]/20 focus:border-[#101010] font-mono text-[#101010]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="label-text text-xs font-bold text-[#101010] mb-1 flex items-center gap-1">
                <Mail size={13} className="text-[#101010]" /> Email Address
              </label>
              <input
                type="email"
                required
                placeholder="your.email@events.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input input-sm input-bordered w-full bg-[#FDFCF8] focus:bg-[#FDFCF8] rounded-xl border-[#101010]/20 focus:border-[#101010] text-[#101010]"
              />
            </div>

            <div>
              <label className="label-text text-xs font-bold text-[#101010] mb-1 flex items-center gap-1">
                <Lock size={13} className="text-[#101010]" /> Password
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input input-sm input-bordered w-full bg-[#FDFCF8] focus:bg-[#FDFCF8] rounded-xl border-[#101010]/20 focus:border-[#101010] text-[#101010]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-sm bg-[#101010] hover:bg-[#101010]/90 text-[#FDFCF8] w-full rounded-xl font-bold mt-2 shadow-md gap-1.5 border-none touch-active"
            >
              {loading ? (
                <span className="loading loading-spinner loading-xs text-[#FDFCF8]"></span>
              ) : isRegister ? (
                <>
                  <UserPlus size={15} /> Register Account
                </>
              ) : (
                <>
                  <LogIn size={15} /> Sign In
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="divider text-[10px] text-[#101010]/40 uppercase tracking-widest my-2">
            Or continue with
          </div>

          {/* Google Sign In via Firebase */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="btn btn-sm bg-[#FDFCF8] hover:bg-[#101010]/5 border border-[#101010]/20 text-[#101010] w-full rounded-xl gap-2 text-xs normal-case shadow-xs touch-active font-semibold"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#EA4335"
                d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.3 9 5 12 5z"
              />
              <path
                fill="#4285F4"
                d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
              />
              <path
                fill="#FBBC05"
                d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.8s.2-2.1.4-2.8L1.9 6.3C.7 8.7 0 10.3 0 12s.7 3.3 1.9 5.7l3.7-2.9z"
              />
              <path
                fill="#34A853"
                d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.3-6.4-5.2L1.9 16C3.7 19.7 7.5 23 12 23z"
              />
            </svg>
            Sign in with Google
          </button>

        </div>

        {/* Footer Role Notice */}
        <p className="text-center text-[11px] text-slate-500 mt-4 max-w-xs mx-auto">
          The first user to register becomes the <strong>Event Creator (Admin)</strong>. Subsequent users register as <strong>Workers</strong> and can be promoted to Team Leaders.
        </p>

      </div>
    </div>
  );
};

export default LoginView;
