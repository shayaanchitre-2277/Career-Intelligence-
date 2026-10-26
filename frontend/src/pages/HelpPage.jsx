import React from 'react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

const HelpPage = () => {
  return (
    <div className="flex flex-col gap-10 font-sans pb-12 w-full max-w-4xl mx-auto">
      <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
        <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Help & Support</h1>
        <p className="font-body-lg text-text-secondary tracking-wide">Find answers and get assistance.</p>
      </div>

      <Card className="border-border-strong rounded-sm bg-surface-card p-8 md:p-12 shadow-xs">
        <div className="flex items-center gap-4 mb-6 pb-4 border-b border-border-strong">
           <span className="material-symbols-outlined text-[28px] text-signal-red">support_agent</span>
           <h2 className="font-display-sm text-[24px] text-text-primary m-0">Institutional IT Support</h2>
        </div>
        <div className="flex flex-col gap-6">
          <p className="font-body-md text-text-secondary tracking-wide leading-relaxed">
             For issues with your Career Intelligence System, including login problems, data synchronization, or system errors, please contact your institution's IT department. 
          </p>
          <Button variant="secondary" className="w-fit uppercase tracking-widest text-xs h-[40px]" onClick={() => window.location.href="mailto:support@institution.edu"}>
             Contact Support
          </Button>
        </div>
      </Card>
      
      <Card className="border-border-strong rounded-sm bg-surface-card p-8 md:p-12 shadow-xs">
        <h2 className="font-display-sm text-[24px] text-text-primary mb-6 pb-4 border-b border-border-strong">Frequently Asked Questions</h2>
        <div className="flex flex-col gap-6">
           <div className="flex flex-col gap-2">
              <h3 className="font-label-md uppercase tracking-widest text-text-primary text-xs">How is my match score calculated?</h3>
              <p className="font-body-sm text-text-secondary tracking-wide">Your match score is determined by comparing your technical skills, GitHub activity, and Codeforces rating against the requirements of each internship. The AI continuously refines this based on your profile completeness.</p>
           </div>
           
           <div className="flex flex-col gap-2 pt-4 border-t border-border-strong/50">
              <h3 className="font-label-md uppercase tracking-widest text-text-primary text-xs">How do I improve my career readiness?</h3>
              <p className="font-body-sm text-text-secondary tracking-wide">Connect your GitHub and Codeforces accounts, upload your latest resume, and complete the skill gaps identified in your Career Roadmap to maximize your readiness score.</p>
           </div>
        </div>
      </Card>
    </div>
  );
};

export default HelpPage;
