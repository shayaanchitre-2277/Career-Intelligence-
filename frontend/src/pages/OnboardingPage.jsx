import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

const steps = ["Basics", "Education", "Skills", "Projects", "Certs", "Goal", "Resume", "GitHub", "Review"];

const OnboardingPage = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const navigate = useNavigate();

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(curr => curr + 1);
    } else {
      navigate('/dashboard');
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(curr => curr - 1);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center py-12 px-4 font-sans">
      <div className="w-full max-w-3xl mb-12 flex justify-between items-center border-b border-border-strong pb-6">
        <h1 className="font-display-sm text-[24px] text-text-primary m-0">Career Intelligence Onboarding</h1>
        <Button variant="ghost" className="uppercase tracking-widest text-xs" onClick={() => navigate('/dashboard')}>Save & Exit</Button>
      </div>

      <div className="w-full max-w-3xl flex gap-2 mb-10">
        {steps.map((step, idx) => (
          <div key={step} className={`flex-1 h-[2px] rounded-sm ${idx <= currentStep ? 'bg-primary' : 'bg-border-strong'}`}></div>
        ))}
      </div>

      <Card className="w-full max-w-3xl border-border-strong rounded-sm bg-surface p-8 md:p-12">
        <div className="mb-8 border-b border-border-strong pb-6">
          <span className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary block mb-2">Step {currentStep + 1} of {steps.length}</span>
          <h2 className="font-display-md text-[32px] text-text-primary m-0">{steps[currentStep]}</h2>
        </div>

        <div className="py-6 min-h-[250px] flex flex-col gap-6">
          <p className="font-body-lg text-text-secondary tracking-wide">
             Complete your {steps[currentStep].toLowerCase()} profile information.
          </p>
          
          <div className="flex flex-col gap-2">
             <label className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Sample Field</label>
             <input 
               type="text"
               placeholder="Enter data..."
               className="w-full max-w-md bg-surface-container-low border border-border-strong rounded-sm px-4 py-3 font-body-md text-text-primary focus:outline-none focus:border-primary transition-colors"
             />
          </div>
        </div>

        <div className="flex justify-between mt-8 pt-6 border-t border-border-strong">
          <Button variant="secondary" onClick={handlePrev} disabled={currentStep === 0} className="uppercase tracking-widest text-xs h-[45px] w-32 justify-center">
             &larr; Back
          </Button>
          <Button onClick={handleNext} className="uppercase tracking-widest text-xs h-[45px] px-8 justify-center flex items-center gap-2">
            {currentStep === steps.length - 1 ? 'Generate Profile' : 'Continue'}
            {currentStep === steps.length - 1 ? <span className="material-symbols-outlined text-[16px]">auto_awesome</span> : <span>&rarr;</span>}
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default OnboardingPage;