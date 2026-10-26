import React, { useState } from 'react';
import TextInput from '../forms/TextInput';

const EXP_TYPES = ['Internship', 'Certification', 'Hackathon', 'Research', 'Technical Achievement'];

const StepExperience = ({ experience = [], onChange, errors = {} }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);

  const [expType, setExpType] = useState(EXP_TYPES[0]);
  const [title, setTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [yearOrDate, setYearOrDate] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  const resetForm = () => {
    setExpType(EXP_TYPES[0]);
    setTitle('');
    setOrganization('');
    setYearOrDate('');
    setDescription('');
    setFormError('');
    setIsAdding(false);
    setEditingIndex(null);
  };

  const handleStartAdd = () => {
    resetForm();
    setIsAdding(true);
  };

  const handleStartEdit = (index) => {
    const item = experience[index];
    setExpType(item.type || EXP_TYPES[0]);
    setTitle(item.title || '');
    setOrganization(item.organization || '');
    setYearOrDate(item.year || '');
    setDescription(item.description || '');
    setEditingIndex(index);
    setIsAdding(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Please enter a title or role');
      return;
    }

    const newItem = {
      type: expType,
      title: title.trim(),
      organization: organization.trim(),
      year: yearOrDate.trim(),
      description: description.trim(),
    };

    if (editingIndex !== null) {
      const updated = [...experience];
      updated[editingIndex] = { ...updated[editingIndex], ...newItem };
      onChange(updated);
    } else {
      onChange([...experience, newItem]);
    }

    resetForm();
  };

  const handleDelete = (index) => {
    onChange(experience.filter((_, idx) => idx !== index));
  };

  return (
    <div className="flex flex-col gap-6 animate-fadeIn">
      <div>
        <div className="flex justify-between items-baseline mb-1">
          <h3 className="font-display-sm text-[22px] text-charcoal font-semibold">Experience & Achievements</h3>
          <span className="text-xs font-semibold px-2.5 py-1 bg-charcoal text-white rounded-full">
            {experience.length} recorded
          </span>
        </div>
        <p className="font-body-md text-slate-muted text-sm leading-relaxed">
          Record past internships, recognized certifications, hackathon awards, or technical achievements. <span className="font-semibold text-charcoal">Completely optional.</span>
        </p>
      </div>

      {/* List of items */}
      {experience.length > 0 && !isAdding && (
        <div className="flex flex-col gap-3">
          {experience.map((item, idx) => (
            <div
              key={idx}
              className="p-4 bg-white border border-silver-gray rounded-sm shadow-2xs flex flex-col sm:flex-row justify-between sm:items-center gap-3 transition-all hover:border-slate-muted"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="font-semibold text-charcoal text-sm">{item.title}</span>
                  <span className="text-[11px] px-2 py-0.5 bg-silver-light border border-silver-gray rounded text-slate-muted font-medium">
                    {item.type}
                  </span>
                  {item.year && (
                    <span className="text-[11px] text-slate-muted font-normal">• {item.year}</span>
                  )}
                </div>
                {item.organization && (
                  <div className="text-xs font-medium text-slate-muted mb-1">
                    {item.organization}
                  </div>
                )}
                {item.description && (
                  <p className="text-xs text-slate-muted line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                )}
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
            Add Another Experience or Award
          </button>
        </div>
      )}

      {/* Empty State */}
      {experience.length === 0 && !isAdding && (
        <div className="p-8 bg-silver-light border border-silver-gray rounded-sm text-center flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-white border border-silver-gray flex items-center justify-center text-slate-muted">
            <span className="material-symbols-outlined text-[24px]">military_tech</span>
          </div>
          <div>
            <h4 className="font-semibold text-charcoal text-sm">No prior experience or awards yet?</h4>
            <p className="text-xs text-slate-muted mt-1 max-w-md mx-auto leading-relaxed">
              That is completely expected for college students! You do not need past internships or formal certifications to finish onboarding.
            </p>
          </div>
          <button
            type="button"
            onClick={handleStartAdd}
            className="mt-2 px-4 py-2 bg-charcoal text-white hover:bg-charcoal-dark font-semibold text-xs rounded-sm transition-all shadow-xs flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            Add Experience / Award
          </button>
        </div>
      )}

      {/* Form */}
      {isAdding && (
        <form onSubmit={handleSave} className="p-5 bg-silver-light border border-silver-gray rounded-sm flex flex-col gap-4">
          <div className="flex justify-between items-center border-b border-silver-gray pb-2">
            <h4 className="font-semibold text-charcoal text-sm">
              {editingIndex !== null ? 'Edit Entry' : 'Add Experience or Achievement'}
            </h4>
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-slate-muted hover:text-charcoal"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="font-label-md text-label-md text-charcoal font-medium">Category</label>
              <select
                value={expType}
                onChange={(e) => setExpType(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-silver-gray rounded-sm text-charcoal focus:outline-none focus:border-charcoal"
              >
                {EXP_TYPES.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <TextInput
              id="exp-date"
              label="Year or Period"
              placeholder="e.g. Summer 2024 or 2023"
              value={yearOrDate}
              onChange={(e) => setYearOrDate(e.target.value)}
              icon="calendar_month"
            />
          </div>

          <TextInput
            id="exp-title"
            label="Title / Role / Award Name"
            placeholder="e.g. Web Development Intern, Smart India Hackathon Finalist, AWS Certified"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={formError}
            required
          />

          <TextInput
            id="exp-org"
            label="Organization / Company / Issuer"
            placeholder="e.g. TechCorp Solutions, Ministry of Education, Amazon Web Services"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            icon="business"
          />

          <div className="flex flex-col gap-1.5">
            <label className="font-label-md text-label-md text-charcoal font-medium">Key Highlights (Optional)</label>
            <textarea
              rows={2}
              placeholder="What did you achieve, build, or learn?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-silver-gray rounded-sm text-charcoal placeholder:text-slate-muted focus:outline-none focus:border-charcoal"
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
              {editingIndex !== null ? 'Save Changes' : 'Add Entry'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default StepExperience;
