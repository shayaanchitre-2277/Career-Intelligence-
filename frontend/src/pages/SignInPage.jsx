import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import TextInput from '../components/forms/TextInput';
import PasswordInput from '../components/forms/PasswordInput';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';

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
      setError(signInError.message || "Failed to login. Please check credentials.");
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 md:p-8 font-sans relative">
      <Link
        to="/"
        className="absolute top-6 left-6 md:top-10 md:left-10 flex items-center gap-2 text-text-secondary hover:text-text-primary transition-colors font-label-md tracking-wide uppercase"
      >
        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
        Back to Landing Page
      </Link>
      <div className="w-full max-w-[440px] bg-surface border border-border-strong rounded-sm p-10 md:p-12 shadow-sm">
        <div className="flex flex-col items-center text-center mb-10">
          <div className="w-12 h-12 rounded-sm bg-primary flex items-center justify-center text-on-primary mb-6">
            <span className="material-symbols-outlined text-[24px]">terminal</span>
          </div>
          <h1 className="font-display-lg text-[36px] text-text-primary leading-tight mb-2">Sign In</h1>
          <p className="font-body-md text-text-secondary tracking-wide">Enter your credentials to access the system.</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-error-container text-on-error-container border border-[#e8c8c8] rounded-sm font-body-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="flex flex-col gap-6">
          <TextInput
            label="Institutional Email"
            placeholder="name@college.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <PasswordInput
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <div className="flex items-center justify-end mt-1">
            <button type="button" onClick={(e) => { e.preventDefault(); e.currentTarget.textContent = 'Please contact support'; e.currentTarget.disabled = true; }} className="font-label-md text-primary hover:text-text-secondary transition-colors cursor-pointer bg-transparent border-0 tracking-wide">Forgot password?</button>
          </div>

          <Button type="submit" className="w-full mt-2 py-3 uppercase tracking-widest text-sm" disabled={loading}>
            {loading ? "Authenticating..." : "Sign In"}
          </Button>

        </form>

        <div className="mt-10 pt-6 border-t border-border-subtle text-center">
          <p className="font-body-sm text-text-secondary tracking-wide">
            Don't have an account? <Link to="/register" className="text-primary border-b border-primary hover:text-text-secondary hover:border-text-secondary transition-colors font-medium ml-2 pb-0.5">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignInPage;
