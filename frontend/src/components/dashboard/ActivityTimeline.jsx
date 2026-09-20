import React from 'react';

const ActivityTimeline = () => {
  const activities = [
    { id: 1, title: "Resume Analyzed", time: "2 hours ago", type: "success" },
    { id: 2, title: "Applied to Razorpay", time: "1 day ago", type: "neutral" },
    { id: 3, title: "GitHub Synced", time: "3 days ago", type: "success" }
  ];

  return (
    <div className="relative border-l border-border-subtle ml-3 space-y-6 mt-4">
      {activities.map((act) => (
        <div key={act.id} className="relative pl-6">
          <span className={`absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-surface-card ${act.type === 'success' ? 'bg-semantic-teal-dark' : 'bg-primary-container'}`}></span>
          <div className="flex flex-col">
            <span className="font-title-sm text-title-sm text-text-primary">{act.title}</span>
            <span className="font-label-sm text-label-sm text-text-tertiary">{act.time}</span>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ActivityTimeline;