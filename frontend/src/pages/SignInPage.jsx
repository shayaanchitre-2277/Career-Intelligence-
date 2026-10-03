import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Card from '../components/common/Card';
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
    <div className="min-h-screen flex items-center justify-center bg-canvas-bg p-4">
      <Card className="w-full max-w-md">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-on-primary mb-4">
            <span className="material-symbols-outlined text-[24px]">terminal</span>
          </div>
          <h1 className="font-headline-md text-text-primary">Welcome Back</h1>
          <p className="font-body-sm text-text-secondary mt-1">Sign in to your Career Intelligence dashboard</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-semantic-red-light text-semantic-red-dark rounded-radius-md font-body-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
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
          
          <div className="flex items-center justify-between mt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="rounded text-primary-container focus:ring-primary-container border-border-subtle" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
              <span className="font-body-sm text-text-secondary">Remember me</span>
            </label>
            <button type="button" onClick={(e) => { e.preventDefault(); e.currentTarget.textContent = 'Please contact support'; e.currentTarget.disabled = true; }} className="font-body-sm text-primary hover:underline cursor-pointer bg-transparent border-0">Forgot password?</button>
          </div>

          <Button type="submit" className="w-full mt-4" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </Button>
          
        </form>

        <p className="font-body-sm text-text-secondary text-center mt-6">
          Don't have an account? <Link to="/register" className="text-primary hover:underline font-medium">Create an account</Link>
        </p>
      </Card>
    </div>
  );
};

export default SignInPage;