import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import TextInput from '../components/forms/TextInput';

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
    <div className="min-h-screen bg-canvas-bg flex flex-col items-center py-10 px-4">
      <div className="w-full max-w-3xl mb-8 flex justify-between items-center">
        <h1 className="font-headline-sm text-text-primary">Career Intelligence Onboarding</h1>
        <Button variant="ghost" onClick={() => navigate('/dashboard')}>Save & Exit</Button>
      </div>

      <div className="w-full max-w-3xl flex gap-2 mb-8">
        {steps.map((step, idx) => (
          <div key={step} className={`flex-1 h-2 rounded-full ${idx <= currentStep ? 'bg-primary-container' : 'bg-surface-container'}`}></div>
        ))}
      </div>

      <Card className="w-full max-w-3xl">
        <div className="mb-6">
          <span className="font-label-sm text-text-tertiary uppercase tracking-wider">Step {currentStep + 1} of {steps.length}</span>
          <h2 className="font-headline-md text-text-primary">{steps[currentStep]}</h2>
        </div>

        <div className="py-6 min-h-[300px]">
          {/* Simple placeholder for steps */}
          <p className="font-body-md text-text-secondary mb-4">Complete your {steps[currentStep].toLowerCase()} profile information.</p>
          <TextInput label="Sample Field" placeholder="Enter data..." />
        </div>

        <div className="flex justify-between mt-6 pt-6 border-t border-border-subtle">
          <Button variant="secondary" onClick={handlePrev} disabled={currentStep === 0}>← Back</Button>
          <Button onClick={handleNext}>
            {currentStep === steps.length - 1 ? 'Generate Profile ⚡' : 'Continue →'}
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default OnboardingPage;