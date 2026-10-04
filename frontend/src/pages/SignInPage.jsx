import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import TextInput from '../components/forms/TextInput';
import PasswordInput from '../components/forms/PasswordInput';
import Button from '../components/common/Button';
import { loginStudent } from '../services/api';
import { useAuth } from '../context/AuthContext';

const SignInPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please enter email and password");
      return;
    }
    
    setLoading(true);
    setError('');
    try {
      const response = await loginStudent(email, password);
      login(response.access_token, response.student_id, rememberMe);
    } catch (err) {
      setError(err.message || "Failed to login. Please check credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 md:p-8 font-sans">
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
          
          <div className="flex items-center justify-between mt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="rounded-sm w-4 h-4 text-primary focus:ring-primary border-border-strong" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
              <span className="font-label-md text-text-secondary tracking-wide">Remember me</span>
            </label>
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