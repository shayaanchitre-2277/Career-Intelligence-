import React, { useState } from 'react';
import TextInput from '../forms/TextInput';
import { PROJECT_TYPES } from './onboardingData';

const StepProjects = ({ projects = [], onChange, errors = {} }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectType, setProjectType] = useState(PROJECT_TYPES[0]);
  const [link, setLink] = useState('');
  const [techStackStr, setTechStackStr] = useState('');
  const [formError, setFormError] = useState('');

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setProjectType(PROJECT_TYPES[0]);
    setLink('');
    setTechStackStr('');
    setFormError('');
    setIsAdding(false);
    setEditingIndex(null);
  };

  const handleStartAdd = () => {
    resetForm();
    setIsAdding(true);
  };

  const handleStartEdit = (index) => {
    const p = projects[index];
    setTitle(p.title || '');
    setDescription(p.description || '');
    setProjectType(p.project_type || PROJECT_TYPES[0]);
    setLink(p.link || '');
    const stack = Array.isArray(p.tech_stack) ? p.tech_stack.join(', ') : (p.tech_stack || '');
    setTechStackStr(stack);
    setEditingIndex(index);
    setIsAdding(true);
  };

  const handleSaveProject = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Please enter a project title');
      return;
    }

    const techArray = techStackStr
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);

    const newProject = {
      title: title.trim(),
      description: description.trim(),
      project_type: projectType,
      link: link.trim(),
      tech_stack: techArray,
    };

    if (editingIndex !== null) {
      const updated = [...projects];
      updated[editingIndex] = { ...updated[editingIndex], ...newProject };
      onChange(updated);
    } else {
      onChange([...projects, newProject]);
    }

    resetForm();
  };

  const handleDelete = (index) => {
    onChange(projects.filter((_, idx) => idx !== index));
  };

  return (
    <div className="flex flex-col gap-6 animate-fadeIn">
      <div>
        <div className="flex justify-between items-baseline mb-1">
          <h3 className="font-display-sm text-[22px] text-charcoal font-semibold">Projects & Practical Experience</h3>
          <span className="text-xs font-semibold px-2.5 py-1 bg-charcoal text-white rounded-full">
            {projects.length} project{projects.length === 1 ? '' : 's'}
          </span>
        </div>
        <p className="font-body-md text-slate-muted text-sm leading-relaxed">
          Projects demonstrate verified hands-on competency and strengthen your profile completeness score.
        </p>
      </div>

      {/* Existing projects list */}
      {projects.length > 0 && !isAdding && (
        <div className="flex flex-col gap-3">
          {projects.map((p, idx) => (
            <div
              key={idx}
              className="p-4 bg-white border border-silver-gray rounded-sm shadow-2xs flex flex-col sm:flex-row justify-between sm:items-center gap-3 transition-all hover:border-slate-muted"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="font-semibold text-charcoal text-sm">{p.title}</span>
                  <span className="text-[11px] px-2 py-0.5 bg-silver-light border border-silver-gray rounded text-slate-muted font-medium">
                    {p.project_type || 'Project'}
                  </span>
                </div>
                {p.description && (
                  <p className="text-xs text-slate-muted line-clamp-2 mb-2 leading-relaxed">
                    {p.description}
                  </p>
                )}
                <div className="flex items-center gap-2 flex-wrap">
                  {Array.isArray(p.tech_stack) && p.tech_stack.map((tech, tIdx) => (
                    <span key={tIdx} className="text-[10px] bg-charcoal text-white px-2 py-0.5 rounded-full font-medium">
                      {tech}
                    </span>
                  ))}
                  {p.link && (
                    <a
                      href={p.link.startsWith('http') ? p.link : `https://${p.link}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-signal-red hover:underline inline-flex items-center gap-0.5 ml-2 font-medium"
                    >
                      <span>Visit Link</span>
                      <span className="material-symbols-outlined text-[12px]">open_in_new</span>
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                <button
                  type="button"
                  onClick={() => handleStartEdit(idx)}
                  className="px-2.5 py-1 text-xs border border-silver-gray hover:bg-silver-light text-charcoal rounded-sm transition-colors"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(idx)}
                  className="px-2.5 py-1 text-xs border border-red-muted-border hover:bg-red-subtle text-signal-red rounded-sm transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={handleStartAdd}
            className="p-3 border border-dashed border-charcoal/40 hover:border-charcoal bg-silver-light hover:bg-white text-charcoal font-semibold text-xs rounded-sm transition-all flex items-center justify-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            Add Another Project
          </button>
        </div>
      )}

      {/* Empty State when no projects and not adding */}
      {projects.length === 0 && !isAdding && (
        <div className="p-8 bg-silver-light border border-silver-gray rounded-sm text-center flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-white border border-silver-gray flex items-center justify-center text-slate-muted">
            <span className="material-symbols-outlined text-[24px]">rocket_launch</span>
          </div>
          <div>
            <h4 className="font-semibold text-charcoal text-sm">Haven't built a project yet?</h4>
            <p className="text-xs text-slate-muted mt-1 max-w-md mx-auto leading-relaxed">
              No problem! Adding projects is completely optional. You can continue to the next step, and your personalized career roadmap will recommend initial starter projects.
            </p>
          </div>
          <button
            type="button"
            onClick={handleStartAdd}
            className="mt-2 px-4 py-2 bg-charcoal text-white hover:bg-charcoal-dark font-semibold text-xs rounded-sm transition-all shadow-xs flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            Add a Project
          </button>
        </div>
      )}

      {/* Add / Edit Form */}
      {isAdding && (
        <form onSubmit={handleSaveProject} className="p-5 bg-silver-light border border-silver-gray rounded-sm flex flex-col gap-4">
          <div className="flex justify-between items-center border-b border-silver-gray pb-2">
            <h4 className="font-semibold text-charcoal text-sm">
              {editingIndex !== null ? 'Edit Project' : 'Add New Project'}
            </h4>
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-muted hover:text-charcoal"
            >
              Cancel
            </button>
          </div>

          <TextInput
            id="proj-title"
            label="Project Title"
            placeholder="e.g. Real-Time Chat & Collaboration Engine"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={formError}
            required
          />

          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-charcoal font-medium">Project Type</label>
            <select
              value={projectType}
              onChange={(e) => setProjectType(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-silver-gray rounded-sm text-charcoal focus:outline-none focus:border-charcoal"
            >
              {PROJECT_TYPES.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-charcoal font-medium">Description</label>
            <textarea
              rows={3}
              placeholder="What does it do? What problems did you solve?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-silver-gray rounded-sm text-charcoal placeholder:text-slate-muted focus:outline-none focus:border-charcoal"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextInput
              id="proj-link"
              label="Demo or GitHub URL (Optional)"
              placeholder="https://github.com/..."
              value={link}
              onChange={(e) => setLink(e.target.value)}
              icon="link"
            />

            <TextInput
              id="proj-tech"
              label="Tech Stack (comma separated)"
              placeholder="React, FastAPI, PostgreSQL"
              value={techStackStr}
              onChange={(e) => setTechStackStr(e.target.value)}
              icon="code"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-silver-gray">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 text-xs border border-silver-gray hover:bg-white text-charcoal rounded-sm transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-charcoal text-white hover:bg-charcoal-dark rounded-sm transition-all shadow-xs"
            >
              {editingIndex !== null ? 'Save Changes' : 'Add Project'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default StepProjects;
