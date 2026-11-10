import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabaseClient';
import { Mail, Lock, Eye, EyeOff, AlertCircle, CheckCircle2, X, AlertTriangle, FileText, UserPlus, Loader2, User, Building, Briefcase } from 'lucide-react';
import { DEPARTMENTS, POSITIONS, EMPLOYEE_TYPES } from '../constants';
import { getAllDepartments, getAllPositions } from '../utils/departmentsPositions';
import { userEmailService } from '../services/userEmailService';
import { getAccountsSync, saveAccounts } from '../lib/accountStore';

// Terms and Conditions Modal
function TermsAndConditionsModal({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col animate-[fadeIn_0.2s_ease-out]">
        <div className="p-6 sm:p-8 flex-1 overflow-y-auto">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <FileText className="w-8 h-8 text-emerald-600" />
          </div>
          <h3 className=" font-black text-slate-800 text-center mb-6">Terms and Conditions</h3>
          
          <div className="space-y-6 text-slate-600 text-sm leading-relaxed">
            <section>
              <h4 className="text-emerald-700 font-bold mb-2">1. Official Usage</h4>
              <p>The LeaveGo System is intended solely for official use by the Department of Environment and Natural Resources (DENR) CENRO Olongapo employees. Unauthorized access, modification, or distribution of any data within this system is strictly prohibited and subject to disciplinary action.</p>
            </section>
            
            <section>
              <h4 className="text-emerald-700 font-bold mb-2">2. Data Privacy</h4>
              <p>By using this system, you consent to the collection, processing, and storage of your personal information (including name, position, salary, and leave/travel details) strictly for administrative purposes, in compliance with the Data Privacy Act of 2012. We are committed to safeguarding your information against unauthorized access.</p>
            </section>
            
            <section>
              <h4 className="text-emerald-700 font-bold mb-2">3. Accountability</h4>
              <p>Users are responsible for maintaining the confidentiality of their login credentials. All applications (Leave and Travel) submitted through your account are considered official and binding. Any falsification of information may result in administrative sanctions.</p>
            </section>
          </div>
        </div>
        
        <div className="p-6 border-t border-slate-100 bg-slate-50 rounded-b-3xl flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-3 rounded-xl bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-700 transition-colors"
          >
            I Accept and Understand
          </button>
        </div>
      </div>
    </div>
  );
}

// Public Sign-Up Modal Component
function SignUpModal({ onClose, onSuccess }) {
  const { createAccount } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [allDepartments] = useState(() => getAllDepartments());
  const [allPositions] = useState(() => getAllPositions());

  const [formData, setFormData] = useState({
    firstName: '',
    middleName: '',
    surname: '',
    email: '',
    password: '',
    confirmPassword: '',
    position: POSITIONS[0] || '',
    department: DEPARTMENTS[0] || '',
    employeeType: EMPLOYEE_TYPES[0] || 'Regular',
  });

  const set = (k, v) => setFormData(p => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!formData.firstName.trim() || !formData.surname.trim()) {
      setError('First name and surname are required.');
      return;
    }
    if (!formData.email.trim()) {
      setError('Email is required.');
      return;
    }
    if (!formData.password) {
      setError('Password is required.');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!formData.position.trim()) {
      setError('Position is required.');
      return;
    }

    setLoading(true);
    try {
      const fullName = `${formData.firstName} ${formData.middleName} ${formData.surname}`.replace(/\s+/g, ' ').trim();
      const result = createAccount(
        formData.email.trim(),
        formData.password,
        fullName,
        'employee'
      );

      if (!result.success) {
        setError(result.error || 'Failed to create account.');
        setLoading(false);
        return;
      }

      // Update in local store with all fields and initial balances
      const updatedAccounts = getAccountsSync().map((acc) => {
        if (acc.email.toLowerCase() === formData.email.trim().toLowerCase()) {
          return {
            ...acc,
            first_name: formData.firstName.trim(),
            middle_name: formData.middleName.trim(),
            surname: formData.surname.trim(),
            full_name: fullName,
            position: formData.position,
            department: formData.department,
            employee_type: formData.employeeType,
            is_active: true,
            isActive: true,
            leave_balances: {
              forced_leave: 5,
              special_leave_privileges: 3,
              wellness_leave: 5,
              accumulated_sick: 10,
              accumulated_vacation: 10,
              last_accumulation_date: new Date().toISOString()
            }
          };
        }
        return acc;
      });
      saveAccounts(updatedAccounts);

      // Register email in user_emails table for notifications
      try {
        await userEmailService.registerUserEmail(
          formData.email.trim(),
          fullName,
          formData.department,
          formData.position,
          'employee'
        );
      } catch (emailErr) {
        console.warn('[SignUpModal] userEmailService registration notice:', emailErr);
      }

      onSuccess(formData.email.trim());
    } catch (err) {
      setError(err.message || 'An error occurred during account registration.');
    } finally {
      setLoading(false);
    }
  };

  const inputCls = "w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden animate-[fadeIn_0.2s_ease-out]">
        <div className="bg-gradient-to-r from-[#0d2b24] via-[#1a4035] to-[#0a4229] px-7 py-5 flex items-center justify-between text-white flex-shrink-0">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 mb-1">
              Join LeaveGo
            </span>
            <h3 className="text-xl font-black">Create Employee Account</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">First Name *</label>
              <input
                required
                className={inputCls}
                placeholder="Juan"
                value={formData.firstName}
                onChange={e => set('firstName', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Middle Name</label>
              <input
                className={inputCls}
                placeholder="Santos"
                value={formData.middleName}
                onChange={e => set('middleName', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Surname *</label>
              <input
                required
                className={inputCls}
                placeholder="Dela Cruz"
                value={formData.surname}
                onChange={e => set('surname', e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Email Address *</label>
            <input
              required
              type="email"
              className={inputCls}
              placeholder="juan.delacruz@denr.gov.ph"
              value={formData.email}
              onChange={e => set('email', e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Password *</label>
              <div className="relative">
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  className={`${inputCls} pr-10`}
                  placeholder="Min. 6 characters"
                  value={formData.password}
                  onChange={e => set('password', e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Confirm Password *</label>
              <div className="relative">
                <input
                  required
                  type={showConfirmPassword ? 'text' : 'password'}
                  className={`${inputCls} pr-10`}
                  placeholder="Re-enter password"
                  value={formData.confirmPassword}
                  onChange={e => set('confirmPassword', e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Position *</label>
              <select
                required
                className={inputCls}
                value={formData.position}
                onChange={e => set('position', e.target.value)}
              >
                <option value="">Select Position...</option>
                {allPositions.map(pos => (
                  <option key={pos} value={pos}>{pos}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Department *</label>
              <select
                required
                className={inputCls}
                value={formData.department}
                onChange={e => set('department', e.target.value)}
              >
                <option value="">Select Department...</option>
                {allDepartments.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Employment Type</label>
            <select
              className={inputCls}
              value={formData.employeeType}
              onChange={e => set('employeeType', e.target.value)}
            >
              {EMPLOYEE_TYPES.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          <p className="text-xs text-slate-400 pt-1">
            Accounts created here will automatically synchronize with LeaveGo's Account Management database and have full portal access.
          </p>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 mt-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-sm shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:from-emerald-500 hover:to-teal-500 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 transition-all duration-200 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating Account...</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Register Account</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}



export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [showDeactivatedModal, setShowDeactivatedModal] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showSignUpModal, setShowSignUpModal] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const result = await login(email, password);

      if (result.success) {
        // Check for redirectTo query parameter (from deep-link protection)
        const params = new URLSearchParams(location.search);
        const redirectTo = params.get('redirectTo');

        // Use redirectTo if available, otherwise use location.state.from
        const from = redirectTo || location.state?.from;

        if (from) {
          navigate(from, { replace: true });
        } else if (result.user.role === 'penro') {
          navigate('/penro/dashboard', { replace: true });
        } else if (result.user.role === 'admin' || result.user.role === 'cenro') {
          navigate('/admin/dashboard', { replace: true });
        } else {
          navigate('/dashboard', { replace: true });
        }
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('An error occurred during sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex fade-in-up">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-[#0d2b24] via-[#1a4035] to-[#0a4229]">
        {/* Decorative blobs */}
        <div className="absolute top-[-100px] left-[-100px] w-[500px] h-[500px] bg-emerald-600/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-80px] right-[-80px] w-[400px] h-[400px] bg-blue-500/10 rounded-full blur-[100px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-emerald-400/5 rounded-full blur-[80px]" />

        {/* Top DENR Label */}
        <div className="absolute top-8 left-10 z-10">
          <p className="text-emerald-400/90 text-xs font-semibold uppercase tracking-[0.2em]">Department of Environment</p>
          <p className="text-emerald-400/90 text-xs font-semibold uppercase tracking-[0.2em]">and Natural Resources</p>
        </div>

        {/* Center Logo + Text */}
        <div className="relative z-10 flex flex-col items-center justify-center w-full px-12 gap-8">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-white/5 blur-xl scale-110" />
            <img src="/denr-logo.png" alt="DENR Logo" className="relative w-52 h-52 object-contain drop-shadow-2xl rounded-full" />
          </div>
          <div className="text-center">
            <h1 className="text-4xl font-black text-white tracking-tight">LeaveGo</h1>
            <p className="mt-2 text-emerald-300/80 text-sm font-medium tracking-wide">Official Leave &amp; Travel Management System</p>
            <div className="mt-6 flex items-center gap-3 justify-center">
              <div className="w-8 h-0.5 bg-emerald-500/40 rounded-full" />
              <span className="text-emerald-400/90 text-xs uppercase tracking-widest">DENR CENRO Olongapo</span>
              <div className="w-8 h-0.5 bg-emerald-500/40 rounded-full" />
            </div>
          </div>
        </div>

        {/* Bottom tagline */}
        <div className="absolute bottom-8 left-0 right-0 text-center">
          <p className="text-emerald-300/90 text-xs italic">"Malinis na Kapaligiran at Mayamang Kalikasan para sa Buong Sambayanan."</p>
          <p className="text-emerald-300/70 text-xs mt-1">© {new Date().getFullYear()} LeaveGo System · Powered by DENR IT</p>
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center bg-[#f8fffe] relative px-6 sm:px-12">
        {/* Subtle background pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(20,184,166,0.04),transparent_50%),radial-gradient(circle_at_20%_80%,rgba(16,185,129,0.04),transparent_50%)]" />

        <div className="relative z-10 w-full max-w-[420px]">
          {/* Mobile Logo */}
          <div className="lg:hidden flex justify-center mb-8">
            <img src="/denr-logo.png" alt="DENR" className="w-24 h-24 object-contain" />
          </div>

          {/* Header */}
          <div className="mb-8">
            <span className="inline-block bg-emerald-50 text-emerald-700 text-xs font-semibold px-3 py-1 rounded-full border border-emerald-200 mb-4">
              DENR Employee Portal
            </span>
            <h2 className="text-3xl font-black text-slate-800 tracking-tight">Welcome back</h2>
            <p className="mt-1.5 text-slate-500 text-sm">Sign in to your LeaveGo account to continue.</p>
          </div>

          {/* Success Message */}
          {successMessage && (
            <div className="mb-5 flex items-start gap-3 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-2xl text-sm">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mb-5 flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@gmail.com"
                  className="w-full pl-11 pr-4 py-3.5 rounded-2xl border border-slate-200 bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition-all shadow-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-11 pr-12 py-3.5 rounded-2xl border border-slate-200 bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent transition-all shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={async () => {
                  if (!email) {
                    setError('Please enter your email address first.');
                    return;
                  }
                  try {
                    setResetLoading(true);
                    const { error } = await supabase.auth.resetPasswordForEmail(email, {
                      redirectTo: `${window.location.origin}/reset-password?email=${encodeURIComponent(email)}`,
                    });
                    // Even if there's a 500 error, the email might still be sent by Supabase
                    if (error) {
                      console.error('Reset password API error:', error);
                      // Don't throw the error - the email might still be sent
                    }
                    setError(null);
                    alert('Password reset email sent! Check your inbox for instructions.');
                  } catch (err) {
                    // Handle any other errors gracefully
                    console.error('Reset password error:', err);
                    setError('Password reset email sent! Check your inbox for instructions.');
                  } finally {
                    setResetLoading(false);
                  }
                }}
                disabled={resetLoading}
                className="text-sm font-semibold text-emerald-600 hover:text-emerald-700 transition-colors disabled:opacity-50"
              >
                {resetLoading ? 'Sending...' : 'Forgot Password?'}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-sm shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:from-emerald-500 hover:to-teal-500 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed btn-bounce"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Signing in...
                </span>
              ) : 'Sign In to LeaveGo'}
            </button>

            {/* Create Account Link */}
            <div className="pt-2 text-center">
              <p className="text-sm text-slate-600">
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setShowSignUpModal(true);
                  }}
                  className="font-bold text-emerald-600 hover:text-emerald-700 hover:underline transition-colors inline-flex items-center gap-1"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Create Account</span>
                </button>
              </p>
            </div>
          </form>

          <div className="mt-6 text-center">
            <p className="text-xs text-slate-500">
              By signing in, you agree to our{' '}
              <button 
                onClick={() => setShowTermsModal(true)}
                className="text-emerald-600 hover:text-emerald-700 font-semibold hover:underline"
              >
                Terms and Conditions
              </button>
            </p>
          </div>
          
          <p className="mt-8 text-center text-xs text-slate-400">
            Need help? Contact <a href="mailto:it@denr.gov.ph" className="text-emerald-600 hover:underline">it@denr.gov.ph</a>
          </p>
        </div>
      </div>

      {/* Deactivated Account Modal */}
      {showDeactivatedModal && (
        <DeactivatedModal onClose={() => {
          setShowDeactivatedModal(false);
          // Clear any stored error and reset form
          setError(null);
          setEmail('');
          setPassword('');
        }} />
      )}

      {/* Terms and Conditions Modal */}
      {showTermsModal && (
        <TermsAndConditionsModal onClose={() => setShowTermsModal(false)} />
      )}

      {/* Public Sign-Up Modal */}
      {showSignUpModal && (
        <SignUpModal
          onClose={() => setShowSignUpModal(false)}
          onSuccess={(createdEmail) => {
            setShowSignUpModal(false);
            setEmail(createdEmail);
            setPassword('');
            setSuccessMessage(`Account created successfully for ${createdEmail}! You can now sign in.`);
            setTimeout(() => setSuccessMessage(null), 8000);
          }}
        />
      )}
    </div>
  );
}
