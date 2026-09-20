import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Card from '../components/common/Card';
import TextInput from '../components/forms/TextInput';
import PasswordInput from '../components/forms/PasswordInput';
import Button from '../components/common/Button';

const SignInPage = () => {
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    navigate('/dashboard');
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

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <TextInput label="Institutional Email" placeholder="name@college.edu" />
          <PasswordInput label="Password" />
          
          <div className="flex items-center justify-between mt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="rounded text-primary-container focus:ring-primary-container border-border-subtle" />
              <span className="font-body-sm text-text-secondary">Remember me</span>
            </label>
            <a href="#" className="font-body-sm text-primary hover:underline">Forgot password?</a>
          </div>

          <Button type="submit" className="w-full mt-4">Sign In</Button>
          
          <Button variant="secondary" className="w-full" icon="login">
            Continue with Google Workspace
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