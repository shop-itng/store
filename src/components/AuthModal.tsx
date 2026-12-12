import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';
import { LocationPicker, LocationValue } from './LocationPicker';
import { getTrustCopy } from '../../shared/trustAndLegalCopy';
import {
  X,
  ShieldCheck,
  Store,
  User,
  Lock,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  MapPin,
  KeyRound,
  Mail,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import {
  generateEmailOtp,
  verifyEmailOtp,
  isKnownDevice,
  recordKnownDevice,
  getDeviceId,
} from '../utils/emailOtpManager';
import { withCsrfHeaders } from '../utils/csrf';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    closeAuthModal,
    authTab,
    setAuthTab,
    preferredSignupRole,
    currentUser,
    pendingAuthData,
    setPendingAuthData,
    verifyOtp,
    submitSellerRegistration,
    login,
    notify,
    setActiveView,
    paymentsEnabled,
  } = useApp();
  const trustCopy = getTrustCopy(paymentsEnabled);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Signup form state (Email only - no phone number)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('buyer');
  const [signupAge, setSignupAge] = useState<string>('');
  const [guardianConsentGiven, setGuardianConsentGiven] = useState(false);
  const [signupGuardianName, setSignupGuardianName] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // OTP state
  const [otpCode, setOtpCode] = useState('');

  // Cooldown countdown timers (60 seconds)
  const [signupCooldown, setSignupCooldown] = useState(0);
  const [resetCooldown, setResetCooldown] = useState(0);
  const [newDeviceCooldown, setNewDeviceCooldown] = useState(0);

  // New Device Verification State
  const [pendingNewDeviceUser, setPendingNewDeviceUser] = useState<any>(null);
  const [deviceOtpInput, setDeviceOtpInput] = useState('');

  // Forgot Password state
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotStep, setForgotStep] = useState<'email' | 'otp_and_reset'>('email');
  const [forgotOtpInput, setForgotOtpInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSendingResetEmail, setIsSendingResetEmail] = useState(false);

  // Optional location during initial signup (buyer or prefilled for seller)
  const [buyerLocation, setBuyerLocation] = useState<LocationValue>({
    state: '',
    city: '',
    campus: '',
    area: '',
  });

  // Seller registration specifics (youth seller)
  const [shopName, setShopName] = useState('');
  const [sellerLocation, setSellerLocation] = useState<LocationValue>({
    state: 'Lagos',
    city: 'Lagos Mainland',
    campus: '',
    area: '',
  });
  const [bio, setBio] = useState('');
  const [under18, setUnder18] = useState(false);
  const [guardianName, setGuardianName] = useState('');
  const [sellerNin, setSellerNin] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const signupLockRef = useRef(false);
  const [pendingForceChangeUser, setPendingForceChangeUser] = useState<any>(null);
  const [forceNewPassword, setForceNewPassword] = useState('');
  const [forceConfirmPassword, setForceConfirmPassword] = useState('');

  useEffect(() => {
    setModalError(null);
    if (!isAuthModalOpen) {
      setSellerNin('');
    }
  }, [authTab, isAuthModalOpen]);

  // Sync preferredSignupRole when AuthModal opens or switches into signup
  useEffect(() => {
    if (isAuthModalOpen && authTab === 'signup') {
      if (preferredSignupRole === 'seller' || preferredSignupRole === 'buyer') {
        setRole(preferredSignupRole);
      }
    }
  }, [isAuthModalOpen, authTab, preferredSignupRole]);

  // Prevent landing on Step 3 (seller_register) unauthenticated without pending account info
  useEffect(() => {
    if (isAuthModalOpen && authTab === 'seller_register' && !currentUser && !pendingAuthData?.email) {
      setRole('seller');
      setAuthTab('signup');
    }
  }, [isAuthModalOpen, authTab, currentUser, pendingAuthData?.email, setAuthTab]);

  // Sync under-18, guardian, and optional Step-1 location into Seller Setup step
  useEffect(() => {
    if (authTab === 'seller_register' && pendingAuthData) {
      if (typeof pendingAuthData.age === 'number' && pendingAuthData.age < 18) {
        setUnder18(true);
      }
      if (pendingAuthData.guardianName && !guardianName) {
        setGuardianName(String(pendingAuthData.guardianName));
      }
      if (
        pendingAuthData.locationState ||
        pendingAuthData.campus ||
        pendingAuthData.locationArea
      ) {
        setSellerLocation({
          state: pendingAuthData.locationState || 'Lagos',
          city: pendingAuthData.locationCity || '',
          campus: pendingAuthData.campus || '',
          area: pendingAuthData.locationArea || '',
        });
      }
    }
  }, [authTab, pendingAuthData]);

  // Tick 1-second countdown for all active OTP resend cooldowns
  useEffect(() => {
    const timer = setInterval(() => {
      setSignupCooldown(prev => (prev > 0 ? prev - 1 : 0));
      setResetCooldown(prev => (prev > 0 ? prev - 1 : 0));
      setNewDeviceCooldown(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!isAuthModalOpen) return null;

  // 1. Password Reset Flow (Email OTP, 10-min expiry, 3 attempts, 60s cooldown)
  const handleSendResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = forgotEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      notify('Please enter a valid email address.', 'error');
      return;
    }

    setIsSendingResetEmail(true);
    const otpResult = await generateEmailOtp(cleanEmail, 'password_reset', {
      name: cleanEmail.split('@')[0],
    });
    setIsSendingResetEmail(false);

    if (!otpResult.success) {
      notify(otpResult.error || 'Failed to dispatch reset code.', 'error');
      return;
    }

    setForgotStep('otp_and_reset');
    setResetCooldown(60);
    setForgotOtpInput('');
    if (otpResult.devCode) {
      setForgotOtpInput(otpResult.devCode);
      notify(`[Test Mode] Reset code generated & auto-filled: ${otpResult.devCode}`, 'success');
    } else {
      notify(`[Password Reset] 6-digit verification code sent to ${cleanEmail}. Valid for 10 minutes.`, 'success');
    }
  };

  const handleResendResetOtp = async () => {
    const cleanEmail = forgotEmail.trim().toLowerCase();
    const otpResult = await generateEmailOtp(cleanEmail, 'password_reset', {
      name: cleanEmail.split('@')[0],
    });
    if (!otpResult.success) {
      notify(otpResult.error || 'Please wait before requesting a new code.', 'error');
      return;
    }
    setResetCooldown(60);
    if (otpResult.devCode) {
      setForgotOtpInput(otpResult.devCode);
      notify(`[Test Mode] New reset code generated & auto-filled: ${otpResult.devCode}`, 'success');
    } else {
      notify(`[Password Reset] A new 6-digit code was sent to ${cleanEmail}. Valid for 10 minutes.`, 'info');
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = forgotEmail.trim().toLowerCase();
    const cleanCode = forgotOtpInput.trim().replace(/\D/g, '');

    if (cleanCode.length !== 6) {
      notify('Please enter the 6-digit code sent to your email.', 'error');
      return;
    }

    if (newPassword.length < 8) {
      notify('Password must be at least 8 characters long.', 'error');
      return;
    }

    if (newPassword !== confirmPassword) {
      notify('Passwords do not match. Please re-enter carefully.', 'error');
      return;
    }

    // Direct atomic server-side verification and password update in PostgreSQL
    try {
      const resp = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: withCsrfHeaders({ 'Content-Type': 'application/json' }),
        credentials: 'include',
        body: JSON.stringify({
          email: cleanEmail,
          code: cleanCode,
          newPassword,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.status) {
        notify(data.message || 'Error updating password. Please verify your code.', 'error');
        return;
      }

      notify('Password reset successfully in database! You can now sign in with your new password.', 'success');
      setLoginEmail(cleanEmail);
      setLoginPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setForgotOtpInput('');
      setForgotStep('email');
      setAuthTab('login');
    } catch (err: any) {
      notify('Unable to reach server database. Please try again.', 'error');
    }
  };

  // 2. Login Flow (Email & Password verified against PostgreSQL + New Device Challenge)
  const handleLoginFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    const cleanEmail = loginEmail.trim().toLowerCase();
    const cleanPass = loginPassword.trim();
    const currentDeviceId = getDeviceId();

    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      const msg = 'Please enter a valid registered email address.';
      setModalError(msg);
      notify(msg, 'error');
      return;
    }

    if (!cleanPass) {
      const msg = 'Please enter your password.';
      setModalError(msg);
      notify(msg, 'error');
      return;
    }

    let matchedUser: any = null;

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: withCsrfHeaders({ 'Content-Type': 'application/json' }),
        credentials: 'include',
        body: JSON.stringify({ email: cleanEmail, password: cleanPass }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status && data.user) {
        matchedUser = { ...data.user, mustChangePassword: Boolean(data.mustChangePassword ?? data.user?.mustChangePassword) };
      } else {
        const msg = data.message || 'Invalid email or password.';
        setModalError(msg);
        notify(msg, 'error');
        return;
      }

      if (!matchedUser) {
        const msg = 'Invalid email or password.';
        setModalError(msg);
        notify(msg, 'error');
        return;
      }

      // Mandatory initial password change flow (e.g. bootstrapped ADMIN_EMAIL)
      if (matchedUser.mustChangePassword) {
        setPendingForceChangeUser(matchedUser);
        setForceNewPassword('');
        setForceConfirmPassword('');
        setAuthTab('force_change_password' as any);
        notify('Security requirement: please set a permanent password for your administrator account.', 'info');
        return;
      }

      // New Device Security Check (Rule 3)
      const isDeviceKnown = isKnownDevice(cleanEmail, currentDeviceId);
      if (!isDeviceKnown) {
        const otpResult = await generateEmailOtp(cleanEmail, 'new_device_login', { name: matchedUser.name });
        if (!otpResult.success) {
          notify(otpResult.error || 'Could not dispatch device verification code.', 'error');
          return;
        }

        setPendingNewDeviceUser(matchedUser);
        setNewDeviceCooldown(60);
        setDeviceOtpInput('');
        setAuthTab('new_device_otp' as any);
        notify(`[Security Alert] New device detected! A 6-digit authorization code was sent to ${cleanEmail}. Valid for 10 minutes.`, 'info');
        return;
      }

      // Known device - complete login
      login(matchedUser);
      closeAuthModal();
      notify(`Welcome back, ${matchedUser.name}!`, 'success');
    } catch (err: any) {
      notify('Unable to connect to authentication server. Please check your network.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForceChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingForceChangeUser || isSubmitting) return;
    if (forceNewPassword.trim().length < 8) {
      notify('New password must be at least 8 characters long.', 'error');
      return;
    }
    if (forceNewPassword.trim() !== forceConfirmPassword.trim()) {
      notify('Passwords do not match.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const resp = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: withCsrfHeaders({
          'Content-Type': 'application/json',
        }),
        credentials: 'include',
        body: JSON.stringify({ newPassword: forceNewPassword.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.status) {
        notify(data.message || 'Could not update initial password.', 'error');
        return;
      }

      recordKnownDevice(pendingForceChangeUser.email.toLowerCase(), getDeviceId());
      setLoginEmail(pendingForceChangeUser.email);
      setLoginPassword('');
      setPendingForceChangeUser(null);
      setForceNewPassword('');
      setForceConfirmPassword('');
      setAuthTab('login');
      notify('Permanent password updated! All sessions were signed out — please sign in with your new password.', 'success');
    } catch {
      notify('Network error updating password. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNewDeviceOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingNewDeviceUser || isSubmitting) return;
    const cleanEmail = pendingNewDeviceUser.email.toLowerCase();
    setIsSubmitting(true);
    try {
      const result = await verifyEmailOtp(cleanEmail, 'new_device_login', deviceOtpInput);
      if (!result.success) {
        notify(result.error || 'Invalid or expired authorization code. Please request a new code.', 'error');
        return;
      }

      recordKnownDevice(cleanEmail, getDeviceId());
      login(pendingNewDeviceUser);
      closeAuthModal();
      setPendingNewDeviceUser(null);
      notify(`New device authorized! Welcome back, ${pendingNewDeviceUser.name}.`, 'success');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendNewDeviceOtp = async () => {
    if (!pendingNewDeviceUser) return;
    const cleanEmail = pendingNewDeviceUser.email.toLowerCase();
    const otpResult = await generateEmailOtp(cleanEmail, 'new_device_login', { name: pendingNewDeviceUser.name });
    if (!otpResult.success) {
      notify(otpResult.error || 'Please wait before requesting a new code.', 'error');
      return;
    }
    setNewDeviceCooldown(60);
    notify(`[Security Alert] A new 6-digit code was sent to ${cleanEmail}. Valid for 10 minutes.`, 'info');
  };

  // 3. Initial Signup Flow (Email only - single atomic send-otp lock + strict OTP verification)
  const handleInitialSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signupLockRef.current || isSubmitting) return;
    setModalError(null);

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      const msg = 'Please enter a valid email address.';
      setModalError(msg);
      notify(msg, 'error');
      return;
    }

    if (password.length < 8) {
      const msg = 'Password should be at least 8 characters.';
      setModalError(msg);
      notify(msg, 'error');
      return;
    }

    const parsedAge = parseInt(signupAge, 10);
    if (!signupAge || isNaN(parsedAge)) {
      const msg = 'Please enter your age.';
      setModalError(msg);
      notify(msg, 'error');
      return;
    }

    if (parsedAge < 10) {
      const msg = 'You must be at least 10 years old to use Shop It.';
      setModalError(msg);
      notify(msg, 'error');
      return;
    }

    if (parsedAge < 18) {
      if (!guardianConsentGiven) {
        const msg = 'Users aged 10 to 17 require parent or guardian consent to register.';
        setModalError(msg);
        notify(msg, 'error');
        return;
      }
      if (!signupGuardianName.trim()) {
        const msg = 'Please enter your parent or guardian name.';
        setModalError(msg);
        notify(msg, 'error');
        return;
      }
    }

    if (!agreedToTerms) {
      const msg = 'You must agree to the Terms of Service and Privacy Policy to create an account.';
      setModalError(msg);
      notify(msg, 'error');
      return;
    }

    signupLockRef.current = true;
    setIsSubmitting(true);
    try {
      const cleanLocState = buyerLocation.state.trim();
      const cleanLocCity = buyerLocation.city.trim();
      const cleanLocCampus = buyerLocation.campus.trim();
      const cleanLocArea = buyerLocation.area.trim();
      const authData = {
        id: `user_${Date.now()}`,
        name: name.trim(),
        email: cleanEmail,
        password,
        role,
        age: parsedAge,
        hasGuardianConsent: parsedAge < 18 ? guardianConsentGiven : true,
        guardianName: parsedAge < 18 ? signupGuardianName.trim() : undefined,
        agreedToTermsDate: new Date().toISOString(),
        ...(cleanLocState ? { locationState: cleanLocState } : {}),
        ...(cleanLocCity ? { locationCity: cleanLocCity } : {}),
        ...(cleanLocCampus ? { campus: cleanLocCampus } : {}),
        ...(cleanLocArea ? { locationArea: cleanLocArea } : {}),
        ...(cleanLocState || cleanLocArea || cleanLocCampus
          ? {
              location: {
                state: cleanLocState || 'Nigeria',
                city: cleanLocCity || cleanLocArea || cleanLocCampus,
                area: cleanLocArea || cleanLocCampus,
              },
            }
          : {}),
      };

      const otpResult = await generateEmailOtp(cleanEmail, 'signup', { name: name.trim() });

      if (!otpResult.success) {
        if (otpResult.waitSeconds && otpResult.waitSeconds > 0) {
          setSignupCooldown(otpResult.waitSeconds);
          const waitMsg = `Please wait ${otpResult.waitSeconds}s before requesting another verification code.`;
          setModalError(waitMsg);
          notify(waitMsg, 'info');
        } else {
          const errMsg = otpResult.error || 'Unable to send verification code. Please try again.';
          setModalError(errMsg);
          notify(errMsg, 'error');
        }
        return;
      }

      if (otpResult.emailDelivered === false) {
        const deliveryMsg = 'We could not deliver the verification email right now. Please try again in a few moments.';
        setModalError(deliveryMsg);
        notify(deliveryMsg, 'error');
        return;
      }

      setPendingAuthData(authData);
      setSignupCooldown(60);
      setOtpCode('');
      setAuthTab('otp');
      notify(`[Email Verification] A 6-digit code was sent to ${cleanEmail}! Valid for 10 minutes.`, 'info');
    } finally {
      signupLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleResendSignupCode = async () => {
    if (!pendingAuthData?.email || signupLockRef.current || signupCooldown > 0) return;
    setModalError(null);
    signupLockRef.current = true;
    try {
      const otpResult = await generateEmailOtp(pendingAuthData.email, 'signup', { name: pendingAuthData.name });
      if (!otpResult.success) {
        if (otpResult.waitSeconds && otpResult.waitSeconds > 0) {
          setSignupCooldown(otpResult.waitSeconds);
        }
        const msg = otpResult.error || 'Please wait before requesting a new code.';
        setModalError(msg);
        notify(msg, 'error');
        return;
      }
      if (otpResult.emailDelivered === false) {
        const msg = 'Email delivery is unavailable right now. Please try again shortly.';
        setModalError(msg);
        notify(msg, 'error');
        return;
      }
      setSignupCooldown(60);
      notify(`[Email Verification] A new 6-digit code was sent to ${pendingAuthData.email}! Valid for 10 minutes.`, 'info');
    } finally {
      signupLockRef.current = false;
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setModalError(null);
    if (!otpCode || otpCode.trim().length !== 6) {
      const msg = 'Please enter the 6-digit code sent to your email.';
      setModalError(msg);
      notify(msg, 'error');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await verifyOtp(otpCode);
      if (!res.success && res.error) {
        setModalError(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // 4. Seller Registration Step (Under-18 Guardian Name, no phone number field)
  const handleSellerFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setModalError(null);
    if (under18 && !guardianName.trim()) {
      const msg = 'Youth sellers under 18 require a verified guardian name for payouts.';
      setModalError(msg);
      notify(msg, 'error');
      return;
    }

    const cleanNin = sellerNin.replace(/\D/g, '');
    if (cleanNin.length !== 11) {
      const msg = 'Please enter your valid 11-digit NIN to register as a seller.';
      setModalError(msg);
      notify(msg, 'error');
      return;
    }

    const cleanCampus = sellerLocation.campus.trim();
    const cleanArea = sellerLocation.area.trim();
    if (!cleanCampus && !cleanArea) {
      const msg = 'Please select a university or enter your town / area.';
      setModalError(msg);
      notify(msg, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const resolvedArea = cleanArea || cleanCampus;
      const res = await submitSellerRegistration({
        shopName,
        campus: cleanCampus,
        location: {
          state: sellerLocation.state || 'Nigeria',
          city: sellerLocation.city || resolvedArea,
          area: resolvedArea,
        },
        locationArea: resolvedArea,
        bio,
        under18,
        guardianName: under18 ? guardianName.trim() : undefined,
        nin: cleanNin,
      });
      if (res.success) {
        setSellerNin('');
      } else if (res.error) {
        setModalError(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto animate-backdrop"
      onClick={e => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
    >
      <div className="bg-white dark:bg-[#15161C] rounded-t-[28px] sm:rounded-3xl max-w-md w-full p-5 sm:p-8 space-y-5 shadow-2xl relative my-0 sm:my-8 border border-[#EFEFF2] dark:border-[#27272A] max-h-[92vh] overflow-y-auto animate-sheet-up sm:animate-modal-enter">
        <div className="w-10 h-1 rounded-full bg-neutral-200 dark:bg-zinc-700 mx-auto -mt-1 sm:hidden" />
        {/* Close Button */}
        <button
          onClick={closeAuthModal}
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-700 dark:hover:text-white p-2 rounded-full hover:bg-neutral-100 dark:hover:bg-[#1E2028] min-h-[40px] min-w-[40px] flex items-center justify-center"
          aria-label="Close authentication modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Tab Header: Sign In vs Sign Up */}
        {authTab !== 'seller_register' && authTab !== 'otp' && (authTab as any) !== 'new_device_otp' && (authTab as any) !== 'force_change_password' && (
          <div className="flex border-b border-slate-100 dark:border-[#27272A] pb-3 gap-6">
            <button
              type="button"
              onClick={() => setAuthTab('login')}
              className={`text-sm sm:text-base font-bold pb-1 transition-colors relative ${
                authTab === 'login' || authTab === 'forgot_password'
                  ? 'text-[#111111] dark:text-white font-black'
                  : 'text-slate-400 dark:text-[#A1A1AA] hover:text-slate-600 dark:hover:text-white'
              }`}
            >
              Sign In
              {(authTab === 'login' || authTab === 'forgot_password') && (
                <span className="absolute bottom-[-13px] left-0 w-full h-0.5 bg-[#FF6B00]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setAuthTab('signup')}
              className={`text-sm sm:text-base font-bold pb-1 transition-colors relative ${
                authTab === 'signup'
                  ? 'text-[#111111] dark:text-white font-black'
                  : 'text-slate-400 dark:text-[#A1A1AA] hover:text-slate-600 dark:hover:text-white'
              }`}
            >
              Create Account
              {authTab === 'signup' && (
                <span className="absolute bottom-[-13px] left-0 w-full h-0.5 bg-[#FF6B00]" />
              )}
            </button>
          </div>
        )}

        {modalError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-300 dark:border-rose-800 bg-red-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs font-semibold text-red-800 dark:text-rose-200"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{modalError}</span>
          </div>
        )}

        {/* Tab 1: SIGN IN (Email & Password) */}
        {authTab === 'login' && (
          <form onSubmit={handleLoginFormSubmit} className="space-y-4">
            <div>
              <h2 className="text-xl font-black text-[#111111] dark:text-white">Welcome Back</h2>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-1">
                Enter your email address and password to sign in.
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-neutral-200 block mb-1">Email Address</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={e => setLoginEmail(e.target.value)}
                placeholder="name@gmail.com"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-200">Password</label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(loginEmail);
                    setForgotStep('email');
                    setAuthTab('forgot_password');
                  }}
                  className="text-[11px] font-semibold text-[#FF6B00] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 bg-gradient-to-r from-[#FF6B00] to-[#FF8A33] hover:opacity-95 text-white font-bold rounded-full text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-md shadow-[#FF6B00]/20 active:scale-[0.99] disabled:opacity-60"
            >
              <span>{isSubmitting ? 'Signing In...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* Tab 1b: NEW DEVICE LOGIN OTP CHALLENGE (Rule 3) */}
        {(authTab as any) === 'new_device_otp' && (
          <form onSubmit={handleNewDeviceOtpSubmit} className="space-y-4">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto shadow-xs">
                <Lock className="w-6 h-6 text-amber-600" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">New Device Verification</h2>
              <p className="text-xs text-slate-500 dark:text-[#A1A1AA]">
                A 6-digit authorization code was sent to <strong className="text-slate-800 dark:text-white">{pendingNewDeviceUser?.email}</strong>
              </p>
            </div>

            <div className="py-2">
              <input
                type="text"
                maxLength={6}
                autoFocus
                required
                value={deviceOtpInput}
                onChange={e => setDeviceOtpInput(e.target.value.replace(/\D/g, ''))}
                placeholder="••••••"
                className="w-48 h-12 mx-auto tracking-widest text-center text-2xl font-extrabold rounded-2xl border border-slate-200 dark:border-[#27272A] bg-neutral-50 dark:bg-[#1E2028] text-slate-900 dark:text-white block focus:outline-none focus:ring-2 focus:ring-[#FF6B00] tabular-nums"
              />
              <span className="text-[11px] text-slate-500 text-center block mt-2">
                Code expires in 10 minutes · 3 attempts allowed
              </span>
            </div>

            <button
              type="submit"
              className="w-full h-12 bg-[#9FE870] hover:bg-[#AEF083] text-[#111111] font-extrabold rounded-full text-xs sm:text-sm transition-all shadow-sm active:scale-[0.99]"
            >
              Authorize &amp; Sign In
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => setAuthTab('login')}
                className="text-slate-500 hover:text-slate-800 underline"
              >
                Back to Login
              </button>
              <button
                type="button"
                disabled={newDeviceCooldown > 0}
                onClick={handleResendNewDeviceOtp}
                className={`font-bold ${
                  newDeviceCooldown > 0 ? 'text-slate-400 cursor-not-allowed' : 'text-[#FF6B00] hover:underline'
                }`}
              >
                {newDeviceCooldown > 0 ? `Resend code in ${newDeviceCooldown}s` : 'Resend Email Code'}
              </button>
            </div>
          </form>
        )}

        {/* Tab 1b2: MANDATORY INITIAL PASSWORD CHANGE */}
        {(authTab as any) === 'force_change_password' && (
          <form onSubmit={handleForceChangePasswordSubmit} className="space-y-4">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 border-2 border-[#111111] flex items-center justify-center mx-auto shadow-xs">
                <KeyRound className="w-6 h-6 text-[#FF6B00]" />
              </div>
              <h2 className="text-xl font-black text-slate-900">Set Permanent Password</h2>
              <p className="text-xs text-slate-500">
                Before accessing the Admin Panel for <strong className="text-slate-800">{pendingForceChangeUser?.email}</strong>, please replace the initial password.
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">New Password (Min 8 characters)</label>
              <input
                type="password"
                required
                minLength={8}
                value={forceNewPassword}
                onChange={e => setForceNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={forceConfirmPassword}
                onChange={e => setForceConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 bg-[#9FE870] hover:bg-[#AEF083] text-[#111111] font-extrabold rounded-full text-xs sm:text-sm transition-all shadow-sm active:scale-[0.99] disabled:opacity-60"
            >
              {isSubmitting ? 'Saving Password...' : 'Save Password & Enter Admin Panel'}
            </button>
          </form>
        )}

        {/* Tab 1c: FORGOT PASSWORD FLOW (Email OTP Only) */}
        {authTab === 'forgot_password' && (
          <div className="space-y-4">
            <div>
              <button
                type="button"
                onClick={() => setAuthTab('login')}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 mb-2 font-medium"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to sign in</span>
              </button>
              <h2 className="text-xl font-extrabold text-[#111111] dark:text-white">Reset Password</h2>
              <p className="text-xs text-[#71717A] mt-1">
                {forgotStep === 'email'
                  ? 'Enter your registered email address to receive a 6-digit reset code.'
                  : `Enter the code sent to ${forgotEmail} and choose a new password.`}
              </p>
            </div>

            {forgotStep === 'email' ? (
              <form onSubmit={handleSendResetOtp} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={e => setForgotEmail(e.target.value)}
                    placeholder="name@gmail.com"
                    className="w-full h-11 px-4 rounded-2xl border border-slate-200 dark:border-[#27272A] dark:bg-[#1E2028] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSendingResetEmail}
                  className="w-full h-12 bg-gradient-to-r from-[#FF6B00] to-[#FF8A33] hover:opacity-95 text-white font-bold rounded-full text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-md shadow-[#FF6B00]/20 active:scale-[0.99] disabled:opacity-70"
                >
                  <Mail className="w-4 h-4 text-white" />
                  <span>{isSendingResetEmail ? 'Sending Code...' : 'Send Reset Code to Email'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPasswordSubmit} className="space-y-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">6-Digit Email Code *</label>
                    <button
                      type="button"
                      disabled={resetCooldown > 0}
                      onClick={handleResendResetOtp}
                      className={`text-[11px] font-bold ${
                        resetCooldown > 0 ? 'text-slate-400' : 'text-[#FF6B00] hover:underline'
                      }`}
                    >
                      {resetCooldown > 0 ? `Resend in ${resetCooldown}s` : 'Resend Code'}
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={6}
                    required
                    value={forgotOtpInput}
                    onChange={e => setForgotOtpInput(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••••"
                    className="w-48 mx-auto h-11 px-3.5 tracking-widest text-center text-lg font-black font-mono-numbers rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />
                  <span className="text-[10px] text-slate-500 block text-center mt-1">
                    ⏱ Valid for 10 minutes · 3 wrong attempts max
                  </span>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">New Password (Min 8 chars)</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full h-12 bg-[#9FE870] hover:bg-[#AEF083] text-[#111111] font-extrabold rounded-full text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-sm active:scale-[0.99]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#111111]" />
                  <span>Update Password &amp; Sign In</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* Tab 2: SIGN UP (Email only - no phone number field) */}
        {authTab === 'signup' && (
          <form onSubmit={handleInitialSignup} className="space-y-4">
            <div>
              <h2 className="text-xl font-black text-[#111111] dark:text-white">
                {role === 'seller' ? 'Create Your Seller Account' : 'Join Shop It'}
              </h2>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-1">
                {role === 'seller'
                  ? 'Step 1 of 3: Account details -> Step 2: Email OTP -> Step 3: Shop setup.'
                  : trustCopy.authTagline}
              </p>
            </div>

            {/* Account Type Selector */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-[#1E2028] rounded-xl">
              <button
                type="button"
                onClick={() => setRole('buyer')}
                className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  role === 'buyer'
                    ? 'bg-white dark:bg-[#15161C] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Shopper / Buyer</span>
              </button>
              <button
                type="button"
                onClick={() => setRole('seller')}
                className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  role === 'seller'
                    ? 'bg-white dark:bg-[#15161C] text-[#111111] dark:text-white shadow-xs font-black'
                    : 'text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Store className="w-3.5 h-3.5 text-[#FF6B00]" />
                <span>Youth Seller</span>
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-neutral-200 block mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Damilola Adeyemi"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-neutral-200 block mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => {
                  setEmail(e.target.value);
                  if (signupCooldown > 0) setSignupCooldown(0);
                }}
                placeholder="name@gmail.com"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-neutral-200 block mb-1">
                Create Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-200">Your Age *</label>
                <span className="text-[11px] text-slate-500 dark:text-[#A1A1AA]">Minimum age is 10</span>
              </div>
              <input
                type="number"
                required
                min={10}
                max={120}
                value={signupAge}
                onChange={e => setSignupAge(e.target.value)}
                placeholder="e.g. 16"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              />
              {signupAge && parseInt(signupAge, 10) < 10 && (
                <p className="text-[11px] text-red-600 font-bold mt-1">
                  You must be at least 10 years old to use Shop It.
                </p>
              )}
            </div>

            {signupAge && parseInt(signupAge, 10) >= 10 && parseInt(signupAge, 10) < 18 && (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-2.5">
                <div className="text-[11px] text-amber-900 font-bold">
                  Parent or Guardian Consent Required (Ages 10–17)
                </div>
                <div className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    id="guardian-consent"
                    required
                    checked={guardianConsentGiven}
                    onChange={e => setGuardianConsentGiven(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded text-[#FF6B00] border-amber-300 focus:ring-[#FF6B00]"
                  />
                  <label htmlFor="guardian-consent" className="text-xs text-amber-900 leading-snug">
                    I confirm that I have my parent or guardian&apos;s consent to register and use Shop It.
                  </label>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-amber-900 block mb-1">
                    Parent or Guardian Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={signupGuardianName}
                    onChange={e => setSignupGuardianName(e.target.value)}
                    placeholder="e.g. Mrs. Funke Adeyemi"
                    className="w-full h-9 px-3 rounded-lg border border-amber-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
                  />
                </div>
              </div>
            )}

            {/* Optional Location Picker for all users (University or Town / Area) */}
            <LocationPicker
              value={buyerLocation}
              onChange={setBuyerLocation}
              optional
              compact
              label="Your Location (University, Town or Area)"
              areaPlaceholder="e.g. Enter your town, area or neighborhood"
            />

            {/* Terms and Privacy Policy Agreement */}
            <div className="flex items-start gap-2 pt-1">
              <input
                type="checkbox"
                id="agree-terms"
                required
                checked={agreedToTerms}
                onChange={e => setAgreedToTerms(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded text-[#FF6B00] border-slate-300 focus:ring-[#FF6B00]"
              />
              <label htmlFor="agree-terms" className="text-xs text-slate-600 leading-snug">
                I agree to the{' '}
                <button
                  type="button"
                  onClick={() => {
                    closeAuthModal();
                    setActiveView('terms');
                  }}
                  className="underline font-bold text-[#111111] hover:text-[#FF6B00]"
                >
                  Terms of Service
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={() => {
                    closeAuthModal();
                    setActiveView('privacy');
                  }}
                  className="underline font-bold text-[#111111] hover:text-[#FF6B00]"
                >
                  Privacy Policy
                </button>
                .
              </label>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || signupCooldown > 0}
              className="w-full h-12 bg-gradient-to-r from-[#FF6B00] to-[#FF8A33] hover:opacity-95 text-white font-bold rounded-full text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-md shadow-[#FF6B00]/20 active:scale-[0.99] disabled:opacity-60"
            >
              <span>
                {isSubmitting
                  ? 'Sending Email Code...'
                  : signupCooldown > 0
                    ? `Please wait ${signupCooldown}s before resending`
                    : 'Continue with Email OTP'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {signupCooldown > 0 && pendingAuthData?.email === email.trim().toLowerCase() && (
              <button
                type="button"
                onClick={() => setAuthTab('otp')}
                className="w-full text-center text-xs font-bold text-[#FF6B00] hover:underline"
              >
                Already have your 6-digit code? Enter verification code →
              </button>
            )}
          </form>
        )}

        {/* Tab 3: EMAIL OTP VERIFICATION (Rule 2 & 3) */}
        {authTab === 'otp' && (
          <form onSubmit={handleOtpSubmit} className="space-y-4">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-full bg-[#F0FDF4] text-[#16A34A] border border-emerald-200 flex items-center justify-center mx-auto shadow-xs">
                <Mail className="w-6 h-6 text-[#16A34A]" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Verify Your Email Address</h2>
              <p className="text-xs text-slate-500 dark:text-[#A1A1AA]">
                Enter the 6-digit code sent to your inbox at <strong className="text-slate-800 dark:text-white">{pendingAuthData?.email || email}</strong>
              </p>
            </div>

            <div className="py-2">
              <input
                type="text"
                maxLength={6}
                autoFocus
                required
                value={otpCode}
                onChange={e => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="••••••"
                className="w-48 h-12 mx-auto tracking-widest text-center text-2xl font-extrabold rounded-2xl border border-slate-200 dark:border-[#27272A] bg-neutral-50 dark:bg-[#1E2028] text-slate-900 dark:text-white block focus:outline-none focus:ring-2 focus:ring-[#FF6B00] tabular-nums"
              />
              <span className="text-[11px] text-slate-500 text-center block mt-2">
                Code expires in 10 minutes · 3 attempts allowed
              </span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 bg-[#9FE870] hover:bg-[#AEF083] text-[#111111] font-extrabold rounded-full text-xs sm:text-sm transition-all shadow-sm active:scale-[0.99] disabled:opacity-60"
            >
              {isSubmitting ? 'Verifying Code...' : 'Verify & Complete Registration'}
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => setAuthTab('signup')}
                className="text-slate-500 hover:text-slate-800 underline"
              >
                Change Email Address
              </button>
              <button
                type="button"
                disabled={signupCooldown > 0}
                onClick={handleResendSignupCode}
                className={`font-bold ${
                  signupCooldown > 0 ? 'text-slate-400 cursor-not-allowed' : 'text-[#FF6B00] hover:underline'
                }`}
              >
                {signupCooldown > 0 ? `Resend in ${signupCooldown}s` : 'Resend Email Code'}
              </button>
            </div>
          </form>
        )}

        {/* Tab 4: SELLER ID & UNDER-18 GUARDIAN SETUP */}
        {authTab === 'seller_register' && (
          <form onSubmit={handleSellerFormSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF6B00]" />
                <h2 className="text-xl font-black text-[#111111] dark:text-white">Artisan Shop Setup</h2>
              </div>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-1">
                Tell buyers about your handmade crafts, beads, or fashion brand.
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-neutral-200 block mb-1">
                Shop / Brand Name *
              </label>
              <input
                type="text"
                required
                value={shopName}
                onChange={e => setShopName(e.target.value)}
                placeholder="e.g. Beads By Tiwa"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              />
            </div>

            {/* Location Picker: All Nigerian Universities or Any Custom Area/Town */}
            <LocationPicker
              value={sellerLocation}
              onChange={setSellerLocation}
              compact
              label="Shop Location (University or Town / Area)"
              areaPlaceholder="e.g. Enter your town, area or neighborhood"
            />

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-neutral-200 block mb-1">
                Artisan Bio &amp; Craft Specialty *
              </label>
              <textarea
                required
                rows={2}
                value={bio}
                onChange={e => setBio(e.target.value)}
                placeholder="What handmade products do you make? (crochet, beaded bags, fragrance oils, etc.)"
                className="w-full p-3 rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              />
            </div>

            {/* 11-Digit NIN Required for Seller Registration */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-neutral-200 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#FF6B00]" />
                  <span>11-Digit National Identification Number (NIN) *</span>
                </label>
                <span
                  className={`text-[11px] font-mono font-bold ${
                    sellerNin.length === 11 ? 'text-emerald-600 dark:text-[#9FE870]' : 'text-slate-400'
                  }`}
                >
                  {sellerNin.length} / 11 digits
                </span>
              </div>
              <input
                type="text"
                inputMode="numeric"
                required
                maxLength={11}
                value={sellerNin}
                onChange={e => setSellerNin(e.target.value.replace(/\D/g, '').slice(0, 11))}
                placeholder="Enter your 11-digit NIN"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1E2028] text-xs sm:text-sm font-mono tracking-widest text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B00]"
              />
              <p className="text-[10px] text-slate-500 dark:text-[#A1A1AA] mt-1">
                Stored securely and masked. Never shown publicly or to buyers. Required before listing products.
              </p>
            </div>

            {/* Youth Protection: Under 18 Checkbox */}
            <div className="p-3 bg-amber-50/70 rounded-2xl border border-amber-200 space-y-2">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={under18}
                  onChange={e => setUnder18(e.target.checked)}
                  className="mt-0.5 rounded text-[#FF6B00] focus:ring-[#FF6B00]"
                />
                <span className="text-xs font-bold text-amber-950">
                  I am a youth maker under 18 years old
                </span>
              </label>

              {under18 && (
                <div className="pt-2 border-t border-amber-200/60">
                  <label className="text-[11px] font-semibold text-amber-950 block mb-0.5">
                    Parent / Legal Guardian Full Name *
                  </label>
                  <input
                    type="text"
                    required={under18}
                    value={guardianName}
                    onChange={e => setGuardianName(e.target.value)}
                    placeholder="e.g. Mrs. Folashade Adeyemi"
                    className="w-full h-9 px-3 rounded-xl border border-amber-300 bg-white text-xs text-slate-900"
                  />
                  <p className="text-[10px] text-amber-800 mt-1">
                    Under the Nigeria Data Protection Act, teen artisans under 18 operate with parent/guardian consent.
                  </p>
                </div>
              )}
            </div>

            <div className="p-3 bg-slate-50 dark:bg-[#1E2028] rounded-2xl border border-slate-200 dark:border-[#27272A] text-xs text-slate-600 dark:text-[#A1A1AA] flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>NIN Verification Required:</strong> After shop setup, you&apos;ll upload your ID document &amp; live selfie. Sellers cannot list products until their NIN is verified.
              </span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 bg-gradient-to-r from-[#FF6B00] to-[#FF8A33] hover:opacity-95 text-white font-bold rounded-full text-xs sm:text-sm transition-all shadow-md shadow-[#FF6B00]/20 active:scale-[0.99] disabled:opacity-60"
            >
              {isSubmitting ? 'Creating Seller Shop...' : 'Launch My Shop'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
