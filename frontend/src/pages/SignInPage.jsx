import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import TextInput from '../components/forms/TextInput';
import PasswordInput from '../components/forms/PasswordInput';
import AutocompleteInput from '../components/common/AutocompleteInput';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';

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

const SignInPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please enter email and password");
      return;
    }

    setLoading(true);
    setError('');

    const { data, error: signInError } = await signIn(email, password);

    setLoading(false);

    if (signInError) {
      const msg = signInError.message || "";
      if (msg.toLowerCase().includes("invalid login credentials") || msg.toLowerCase().includes("invalid credentials")) {
        setError("Invalid email or password. Please verify your credentials or reset your password.");
      } else {
        setError(msg || "Failed to login. Please check credentials.");
      }
    } else {
      navigate('/dashboard');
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
      <div className="w-full max-w-[440px] bg-white border border-silver-gray rounded-sm p-10 md:p-12 shadow-sm">
        <div className="flex flex-col items-center text-center mb-10">
          <div className="w-12 h-12 rounded-sm bg-charcoal text-signal-red border border-charcoal-border flex items-center justify-center shadow-xs mb-6">
            <span className="material-symbols-outlined text-[24px]">terminal</span>
          </div>
          <h1 className="font-display-lg text-[36px] text-charcoal leading-tight mb-2 font-semibold">Sign In</h1>
          <p className="font-body-md text-slate-muted tracking-wide text-sm">Enter your credentials to access the system.</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-subtle text-signal-red border border-red-muted-border rounded-sm font-body-sm text-center text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="flex flex-col gap-6">
          <AutocompleteInput
            label="Institutional Email"
            placeholder="name@college.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            fetchSuggestions={getEmailDomainSuggestions}
            minChars={2}
            debounceMs={50}
          />
          <PasswordInput
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <div className="flex items-center justify-end mt-1">
            <button type="button" onClick={(e) => { e.preventDefault(); e.currentTarget.textContent = 'Please contact support'; e.currentTarget.disabled = true; }} className="font-label-md text-slate-muted hover:text-charcoal transition-colors cursor-pointer bg-transparent border-0 tracking-wide text-xs">Forgot password?</button>
          </div>

          <Button type="submit" variant="primary" className="w-full mt-2 py-3 uppercase tracking-widest text-xs font-semibold" disabled={loading}>
            {loading ? "Authenticating..." : "Sign In"}
          </Button>

        </form>

        <div className="mt-10 pt-6 border-t border-silver-gray text-center">
          <p className="font-body-sm text-slate-muted tracking-wide text-xs">
            Don't have an account? <Link to="/register" className="text-charcoal border-b border-charcoal hover:text-signal-red hover:border-signal-red transition-colors font-medium ml-2 pb-0.5">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignInPage;
