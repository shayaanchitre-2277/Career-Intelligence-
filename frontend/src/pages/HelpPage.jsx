import React from 'react';
import Card from '../components/common/Card';

const HelpPage = () => {
  return (
    <div className="flex flex-col gap-space-lg max-w-4xl mx-auto w-full">
      <h1 className="font-headline-lg text-text-primary">Help & Support</h1>
      <Card title="FAQ">
        <p className="font-body-md text-text-secondary mt-4">For issues with your Career Intelligence System, please contact your institution's IT department.</p>
      </Card>
    </div>
  );
};

export default HelpPage;
