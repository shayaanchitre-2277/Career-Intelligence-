import React from 'react';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import ProgressBar from '../components/common/ProgressBar';

const GitHubIntelligencePage = () => {
  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex flex-col gap-2 mb-4">
        <h1 className="font-headline-lg text-text-primary">GitHub Intelligence</h1>
        <p className="font-body-md text-text-secondary">Telemetry extracted from github.com/aditya-sharma-ml</p>
      </div>

      <Card>
        <div className="flex justify-between items-center mb-6">
          <div className="flex gap-4">
            <div className="text-center"><span className="block font-display-lg text-text-primary">12</span><span className="font-label-sm text-text-tertiary uppercase">Repos</span></div>
            <div className="text-center"><span className="block font-display-lg text-text-primary">84</span><span className="font-label-sm text-text-tertiary uppercase">Commits</span></div>
          </div>
        </div>
        
        <div>
          <div className="flex justify-between font-label-sm text-text-secondary mb-2">
            <span>Python 64%</span>
            <span>JS 22%</span>
            <span>SQL 14%</span>
          </div>
          <div className="flex w-full h-3 rounded-full overflow-hidden">
            <div className="bg-primary" style={{ width: '64%' }}></div>
            <div className="bg-semantic-amber-dark" style={{ width: '22%' }}></div>
            <div className="bg-semantic-teal-dark" style={{ width: '14%' }}></div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default GitHubIntelligencePage;