import React from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import TextInput from '../components/forms/TextInput';

const AccountSettingsPage = () => {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col gap-space-lg max-w-4xl mx-auto w-full">
      <div className="flex items-center justify-between sticky top-16 bg-canvas-bg py-4 z-10 border-b border-border-subtle">
        <h1 className="font-headline-lg text-text-primary">Account Settings</h1>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => navigate(-1)}>Discard</Button>
          <Button onClick={(e) => {
            const btn = e.currentTarget;
            btn.textContent = 'Saved!';
            setTimeout(() => { btn.textContent = 'Save Changes'; }, 2000);
          }}>Save Changes</Button>
        </div>
      </div>

      <Card title="Account & Security" id="account">
        <div className="mt-4 space-y-4">
          <TextInput label="Email Address" value="aditya.sharma@iiitb.ac.in" disabled />
          <Button variant="secondary" className="w-fit" onClick={(e) => { e.currentTarget.textContent = 'Check Email to Reset'; e.currentTarget.disabled = true; }}>Change Password</Button>
        </div>
      </Card>

      <Card title="Danger Zone" className="border-semantic-red-light">
        <div className="mt-4 space-y-4">
          <p className="font-body-sm text-text-secondary">Permanently delete your account and all associated data.</p>
          <Button variant="destructive" onClick={(e) => { e.currentTarget.textContent = 'Contact Support to Delete'; e.currentTarget.disabled = true; }}>Delete Account</Button>
        </div>
      </Card>
    </div>
  );
};

export default AccountSettingsPage;