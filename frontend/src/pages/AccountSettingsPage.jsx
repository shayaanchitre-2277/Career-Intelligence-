import React from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

const AccountSettingsPage = () => {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col gap-10 font-sans pb-12 w-full max-w-4xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-border-strong pb-8 sticky top-0 backdrop-blur-md bg-silver/90 z-10 pt-4">
        <div className="flex flex-col gap-2">
          <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Account Settings</h1>
          <p className="font-body-lg text-text-secondary tracking-wide">Manage your preferences and security settings.</p>
        </div>
        <div className="flex gap-4">
          <Button variant="secondary" onClick={() => navigate(-1)} className="uppercase tracking-widest text-xs h-[40px]">Discard</Button>
          <Button onClick={(e) => {
            const btn = e.currentTarget;
            btn.textContent = 'SAVED!';
            setTimeout(() => { btn.textContent = 'SAVE CHANGES'; }, 2000);
          }} className="uppercase tracking-widest text-xs h-[40px]">Save Changes</Button>
        </div>
      </div>

      <Card className="border-border-strong rounded-sm bg-surface-card p-8 md:p-12 shadow-xs" id="account">
        <h2 className="font-display-sm text-[24px] text-text-primary mb-6 pb-4 border-b border-border-strong">Account & Security</h2>
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-2">
             <label className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Email Address</label>
             <input 
               type="email"
               value="aditya.sharma@iiitb.ac.in"
               disabled
               className="w-full max-w-md bg-surface-container-low border border-border-strong rounded-sm px-4 py-3 font-body-md text-text-secondary cursor-not-allowed"
             />
             <p className="font-body-sm text-text-tertiary tracking-wide mt-1">Contact your institution administrator to change your email address.</p>
          </div>
          
          <div className="flex flex-col gap-4 pt-8 border-t border-border-strong/50">
            <div className="flex flex-col gap-1">
              <h3 className="font-label-md text-text-primary tracking-wide">Password</h3>
              <p className="font-body-sm text-text-secondary tracking-wide">Update your password to keep your account secure.</p>
            </div>
            <Button variant="secondary" className="w-fit uppercase tracking-widest text-xs" onClick={(e) => { e.currentTarget.textContent = 'CHECK EMAIL TO RESET'; e.currentTarget.disabled = true; }}>
               Change Password
            </Button>
          </div>
        </div>
      </Card>

      <Card className="border-red-muted-border rounded-sm bg-white p-8 md:p-12 shadow-xs">
        <h2 className="font-display-sm text-[24px] text-signal-red mb-6 pb-4 border-b border-red-muted-border font-semibold">Danger Zone</h2>
        <div className="flex flex-col gap-6">
          <p className="font-body-md text-text-secondary tracking-wide">
            Permanently delete your account and all associated data. This action cannot be undone and you will lose access to all your saved internships and career intelligence data.
          </p>
          <Button variant="secondary" className="w-fit uppercase tracking-widest text-xs border-red-muted-border text-signal-red hover:bg-red-subtle font-medium" onClick={(e) => { e.currentTarget.textContent = 'CONTACT SUPPORT TO DELETE'; e.currentTarget.disabled = true; }}>
             Delete Account
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default AccountSettingsPage;