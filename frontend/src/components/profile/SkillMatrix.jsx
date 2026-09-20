import React from 'react';
import { mockSkills } from '../../data/mockSkills';
import Badge from '../common/Badge';

const SkillMatrix = () => {
  const categories = [...new Set(mockSkills.map(s => s.category))];

  return (
    <div className="flex flex-col gap-space-lg">
      {categories.map(cat => (
        <div key={cat} className="flex flex-col gap-space-sm border-t border-border-subtle pt-space-md first:border-0 first:pt-0">
          <h3 className="font-title-sm text-title-sm text-text-secondary">{cat}</h3>
          <div className="flex flex-wrap gap-2">
            {mockSkills.filter(s => s.category === cat).map(skill => (
              <Badge key={skill.id} variant={skill.verified ? "teal" : "neutral"} dot>
                {skill.name}
              </Badge>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default SkillMatrix;