import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import TextInput from '../components/forms/TextInput';
import PasswordInput from '../components/forms/PasswordInput';
import AutocompleteInput from '../components/common/AutocompleteInput';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { registerStudent } from '../services/api';

const EMAIL_DOMAINS = [
  'gmail.com',
  'outlook.com',
  'iiitb.ac.in',
  'iitb.ac.in',
  'iitd.ac.in',
  'bits-pilani.ac.in',
  'college.edu',
];

const getEmailDomainSuggestions = (query) => {
  if (!query || query.length < 2) return [];
  const atIndex = query.indexOf('@');
  if (atIndex === -1) {
    return EMAIL_DOMAINS.slice(0, 4).map((d) => ({
      id: `email-${query}@${d}`,
      label: `${query}@${d}`,
      badge: 'Domain',
    }));
  }
  const prefix = query.substring(0, atIndex);
  const domainPart = query.substring(atIndex + 1).toLowerCase();
  return EMAIL_DOMAINS
    .filter((d) => d.startsWith(domainPart))
    .map((d) => ({
      id: `email-${prefix}@${d}`,
      label: `${prefix}@${d}`,
      badge: 'Domain',
    }));
};

const RegisterPage = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const { signUp } = useAuth();
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setError("Please fill in all fields");
      return;
    }

    setLoading(true);
    setError('');

    // First register with Supabase Auth
    const { data, error: signUpError } = await signUp(email, password);

    if (signUpError) {
      setLoading(false);
      const msg = signUpError.message || "";
      if (msg.toLowerCase().includes("already registered") || msg.toLowerCase().includes("already in use") || msg.toLowerCase().includes("user already")) {
        setError(
          <span>
            An account with this email already exists. Please{" "}
            <Link to="/sign-in" className="underline font-semibold text-primary hover:text-text-secondary">
              sign in with your password
            </Link>
            .
          </span>
        );
      } else {
        setError(msg || "Registration failed. Email might be in use.");
      }
      return;
    }

    // Then create the student record in our backend
    try {
      await registerStudent({ name, email, password, career_goal: '', supabase_user_id: data.user.id });

      setLoading(false);

      // If email confirmation is required, session will be null
      if (data.session) {
        navigate('/onboarding');
      } else {
        setSuccess("Registration successful! Please check your email to verify your account.");
      }
    } catch (err) {
      setLoading(false);
      setError(err.message || "Failed to create student profile.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-silver p-4 md:p-8 font-sans relative text-charcoal">
      <Link
        to="/"
        className="absolute top-6 left-6 md:top-10 md:left-10 flex items-center gap-2 text-slate-muted hover:text-charcoal transition-colors font-label-md tracking-wide uppercase text-xs"
      >
        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
        Back to Landing Page
      </Link>
      <div className="w-full max-w-[480px] bg-white border border-silver-gray rounded-sm p-10 md:p-12 shadow-sm">
        <div className="flex flex-col items-center text-center mb-10">
          <div className="w-12 h-12 rounded-sm bg-charcoal text-signal-red border border-charcoal-border flex items-center justify-center shadow-xs mb-6">
            <span className="material-symbols-outlined text-[24px]">terminal</span>
          </div>
          <h1 className="font-display-lg text-[36px] text-charcoal leading-tight mb-2 font-semibold">Create Account</h1>
          <p className="font-body-md text-slate-muted tracking-wide text-sm">Start your career assessment journey</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-subtle text-signal-red border border-red-muted-border rounded-sm font-body-sm text-center text-xs">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-silver-light text-charcoal border border-silver-gray rounded-sm font-body-sm text-center text-xs">
            {success}
          </div>
        )}

        <form className="flex flex-col gap-6" onSubmit={handleRegister}>
          <TextInput label="Full Name" placeholder="Aditya Sharma" required value={name} onChange={e => setName(e.target.value)} />
          <AutocompleteInput
            label="Institutional Email"
            placeholder="name@college.edu"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            fetchSuggestions={getEmailDomainSuggestions}
            minChars={2}
            debounceMs={50}
          />
          <PasswordInput label="Master Password" required value={password} onChange={e => setPassword(e.target.value)} />

          <div className="bg-silver-light p-4 rounded-sm border border-silver-gray text-left">
            <p className="font-label-sm text-charcoal mb-3 uppercase tracking-wider text-xs font-semibold">Password Requirements</p>
            <ul className="font-body-sm text-slate-muted space-y-2 text-xs">
              <li className="flex items-center gap-2"><span className="material-symbols-outlined text-[16px] text-signal-red">check</span> 6+ characters</li>
            </ul>
          </div>

          <label className="flex items-start gap-3 cursor-pointer mt-2">
            <input type="checkbox" className="mt-1 rounded-sm w-4 h-4 text-charcoal focus:ring-charcoal border-silver-gray" required />
            <span className="font-body-sm text-slate-muted tracking-wide text-xs">I agree to the Terms of Service and Privacy Policy.</span>
          </label>

          <Button type="submit" variant="primary" className="w-full mt-2 py-3 uppercase tracking-widest text-xs font-semibold" disabled={loading}>
            {loading ? 'Creating...' : 'Create Account'}
          </Button>
        </form>

        <div className="mt-10 pt-6 border-t border-silver-gray text-center">
          <p className="font-body-sm text-slate-muted tracking-wide text-xs">
            Already have an account? <Link to="/sign-in" className="text-charcoal border-b border-charcoal hover:text-signal-red hover:border-signal-red transition-colors font-medium ml-2 pb-0.5">Log in</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
