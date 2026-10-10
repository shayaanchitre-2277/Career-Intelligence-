import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getStudentSkills } from '../../services/api';
import Badge from '../common/Badge';

const SkillMatrix = () => {
  const { appUser } = useAuth();
  const student_id = appUser?.student_id;
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchSkills = async () => {
      if (!student_id) return;
      try {
        setLoading(true);
        const data = await getStudentSkills(student_id);
        // data.skills is an array of strings e.g. ["Python", "SQL"]
        setSkills(data.skills || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchSkills();
  }, [student_id]);

  if (loading) {
    return <div className="text-text-secondary font-body-md">Loading skills...</div>;
  }

  if (error) {
    return <div className="text-semantic-red font-body-md">Error: {error}</div>;
  }

  if (skills.length === 0) {
    return <div className="text-text-secondary font-body-md">No skills found.</div>;
  }

  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex flex-col gap-space-sm border-t border-border-subtle pt-space-md first:border-0 first:pt-0">
        <h3 className="font-title-sm text-title-sm text-text-secondary">All Skills</h3>
        <div className="flex flex-wrap gap-2">
          {skills.map((skill, index) => (
            <Badge key={index} variant="teal" dot>
              {skill}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SkillMatrix;
