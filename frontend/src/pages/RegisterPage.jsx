import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Card from '../components/common/Card';
import TextInput from '../components/forms/TextInput';
import PasswordInput from '../components/forms/PasswordInput';
import Button from '../components/common/Button';
import { registerStudent, loginStudent } from '../services/api';
import { useAuth } from '../context/AuthContext';

const RegisterPage = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setError("Please fill in all fields");
      return;
    }
    
    setLoading(true);
    setError('');
    try {
      await registerStudent({ name, email, password, career_goal: '' });
      const loginResponse = await loginStudent(email, password);
      login(loginResponse.access_token, loginResponse.student_id);
      // Wait, original design goes to /onboarding after register!
      navigate('/onboarding');
    } catch (err) {
      setError(err.message || "Registration failed. Email might be in use.");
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
          <h1 className="font-headline-md text-text-primary">Create Account</h1>
          <p className="font-body-sm text-text-secondary mt-1">Start your career assessment journey</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-semantic-red-light text-semantic-red-dark rounded-radius-md font-body-sm">
            {error}
          </div>
        )}

        <form className="flex flex-col gap-4" onSubmit={handleRegister}>
          <TextInput label="Full Name" placeholder="Aditya Sharma" required value={name} onChange={e => setName(e.target.value)} />
          <TextInput label="Institutional Email" placeholder="name@college.edu" required value={email} onChange={e => setEmail(e.target.value)} />
          <PasswordInput label="Master Password" required value={password} onChange={e => setPassword(e.target.value)} />
          
          <div className="bg-surface-container-low p-3 rounded-lg border border-border-subtle text-left">
            <p className="font-label-sm text-text-primary mb-2 uppercase">Password Requirements</p>
            <ul className="font-body-sm text-text-secondary space-y-1">
              <li className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[14px]">check</span> 6+ characters</li>
            </ul>
          </div>

          <label className="flex items-start gap-2 cursor-pointer mt-2">
            <input type="checkbox" className="mt-1 rounded text-primary-container focus:ring-primary-container border-border-subtle" required />
            <span className="font-body-sm text-text-secondary">I agree to the Terms of Service and Privacy Policy.</span>
          </label>

          <Button type="submit" className="w-full mt-2" disabled={loading}>
            {loading ? 'Creating...' : 'Create Account'}
          </Button>
        </form>

        <p className="font-body-sm text-text-secondary text-center mt-6">
          Already have an account? <Link to="/sign-in" className="text-primary hover:underline font-medium">Log in</Link>
        </p>
      </Card>
    </div>
  );
};

export default RegisterPage;