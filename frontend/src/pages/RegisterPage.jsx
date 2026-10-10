import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import TextInput from '../components/forms/TextInput';
import PasswordInput from '../components/forms/PasswordInput';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { registerStudent } from '../services/api';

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
      setError(signUpError.message || "Registration failed. Email might be in use.");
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
    <div className="min-h-screen flex items-center justify-center bg-background p-4 md:p-8 font-sans relative">
      <Link
        to="/"
        className="absolute top-6 left-6 md:top-10 md:left-10 flex items-center gap-2 text-text-secondary hover:text-text-primary transition-colors font-label-md tracking-wide uppercase"
      >
        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
        Back to Landing Page
      </Link>
      <div className="w-full max-w-[480px] bg-surface border border-border-strong rounded-sm p-10 md:p-12 shadow-sm">
        <div className="flex flex-col items-center text-center mb-10">
          <div className="w-12 h-12 rounded-sm bg-primary flex items-center justify-center text-on-primary mb-6">
            <span className="material-symbols-outlined text-[24px]">terminal</span>
          </div>
          <h1 className="font-display-lg text-[36px] text-text-primary leading-tight mb-2">Create Account</h1>
          <p className="font-body-md text-text-secondary tracking-wide">Start your career assessment journey</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-error-container text-on-error-container border border-[#e8c8c8] rounded-sm font-body-sm text-center">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-[#e8f5e9] text-[#1b5e20] border border-[#c8e6c9] rounded-sm font-body-sm text-center">
            {success}
          </div>
        )}

        <form className="flex flex-col gap-6" onSubmit={handleRegister}>
          <TextInput label="Full Name" placeholder="Aditya Sharma" required value={name} onChange={e => setName(e.target.value)} />
          <TextInput label="Institutional Email" placeholder="name@college.edu" required value={email} onChange={e => setEmail(e.target.value)} />
          <PasswordInput label="Master Password" required value={password} onChange={e => setPassword(e.target.value)} />

          <div className="bg-surface-container-low p-4 rounded-sm border border-border-subtle text-left">
            <p className="font-label-sm text-text-primary mb-3 uppercase tracking-wider">Password Requirements</p>
            <ul className="font-body-sm text-text-secondary space-y-2">
              <li className="flex items-center gap-2"><span className="material-symbols-outlined text-[16px] text-secondary">check</span> 6+ characters</li>
            </ul>
          </div>

          <label className="flex items-start gap-3 cursor-pointer mt-2">
            <input type="checkbox" className="mt-1 rounded-sm w-4 h-4 text-primary focus:ring-primary border-border-strong" required />
            <span className="font-body-sm text-text-secondary tracking-wide">I agree to the Terms of Service and Privacy Policy.</span>
          </label>

          <Button type="submit" className="w-full mt-2 py-3 uppercase tracking-widest text-sm" disabled={loading}>
            {loading ? 'Creating...' : 'Create Account'}
          </Button>
        </form>

        <div className="mt-10 pt-6 border-t border-border-subtle text-center">
          <p className="font-body-sm text-text-secondary tracking-wide">
            Already have an account? <Link to="/sign-in" className="text-primary border-b border-primary hover:text-text-secondary hover:border-text-secondary transition-colors font-medium ml-2 pb-0.5">Log in</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
