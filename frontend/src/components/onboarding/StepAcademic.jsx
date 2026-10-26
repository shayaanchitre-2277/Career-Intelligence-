import React from 'react';
import TextInput from '../forms/TextInput';
import AutocompleteInput from '../common/AutocompleteInput';
import { POPULAR_COLLEGES, POPULAR_DEGREES, POPULAR_LOCATIONS } from './onboardingData';

const ACADEMIC_YEARS = [
  { value: 1, label: '1st Year', sub: 'Freshman' },
  { value: 2, label: '2nd Year', sub: 'Sophomore' },
  { value: 3, label: '3rd Year', sub: 'Junior' },
  { value: 4, label: '4th Year', sub: 'Senior' },
  { value: 5, label: '5th / PG', sub: 'Postgraduate' },
];

const StepAcademic = ({ data = {}, onChange, errors = {} }) => {
  const handleTextChange = (field, eOrVal) => {
    const val = (eOrVal && typeof eOrVal === 'object' && 'target' in eOrVal)
      ? eOrVal.target.value
      : (typeof eOrVal === 'string' ? eOrVal : (eOrVal ?? ''));
    onChange(field, val);
  };

  return (
    <div className="flex flex-col gap-6 animate-fadeIn">
      <div>
        <h3 className="font-display-sm text-[22px] text-charcoal font-semibold mb-1">Personal & Academic Profile</h3>
        <p className="font-body-md text-slate-muted text-sm leading-relaxed">
          Tell us about your educational background so we can match you with eligible internships and evaluate semester timelines.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="md:col-span-2">
          <TextInput
            id="onboarding-name"
            label="Full Name"
            placeholder="e.g. Alex Morgan"
            value={typeof data.name === 'string' ? data.name : ''}
            onChange={(e) => handleTextChange('name', e)}
            error={errors.name}
            required
            icon="badge"
          />
        </div>

        <div className="flex flex-col gap-1.5 w-full">
          <label className="font-label-md text-label-md text-charcoal font-medium">
            College / Institution <span className="text-signal-red">*</span>
          </label>
          <AutocompleteInput
            id="onboarding-college"
            staticSuggestions={POPULAR_COLLEGES}
            options={POPULAR_COLLEGES}
            value={typeof data.college === 'string' ? data.college : ''}
            onChange={(e) => handleTextChange('college', e)}
            onSelect={(item, val) => handleTextChange('college', val)}
            placeholder="Search or enter your college"
            className="w-full"
            error={errors.college}
          />
        </div>

        <div className="flex flex-col gap-1.5 w-full">
          <label className="font-label-md text-label-md text-charcoal font-medium">
            Degree / Program <span className="text-signal-red">*</span>
          </label>
          <AutocompleteInput
            id="onboarding-degree"
            staticSuggestions={POPULAR_DEGREES}
            options={POPULAR_DEGREES}
            value={typeof data.degree === 'string' ? data.degree : ''}
            onChange={(e) => handleTextChange('degree', e)}
            onSelect={(item, val) => handleTextChange('degree', val)}
            placeholder="e.g. B.Tech Computer Science and Engineering"
            className="w-full"
            error={errors.degree}
          />
        </div>

        <div className="md:col-span-2 flex flex-col gap-2">
          <label className="font-label-md text-label-md text-charcoal font-medium">
            Current Academic Year <span className="text-signal-red">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {ACADEMIC_YEARS.map((yr) => {
              const isSelected = data.year === yr.value;
              return (
                <button
                  key={yr.value}
                  type="button"
                  onClick={() => onChange('year', yr.value)}
                  className={`p-3 rounded-sm border text-left transition-all ${
                    isSelected
                      ? 'border-charcoal bg-charcoal text-white shadow-xs'
                      : 'border-silver-gray bg-white hover:border-slate-muted text-charcoal'
                  }`}
                >
                  <div className={`font-semibold text-sm ${isSelected ? 'text-white' : 'text-charcoal'}`}>{yr.label}</div>
                  <div className={`text-[11px] ${isSelected ? 'text-silver-gray' : 'text-slate-muted'}`}>{yr.sub}</div>
                </button>
              );
            })}
          </div>
          {errors.year && <span className="font-body-sm text-[12px] text-signal-red">{errors.year}</span>}
        </div>

        <div className="md:col-span-2 flex flex-col gap-1.5 w-full">
          <label className="font-label-md text-label-md text-charcoal font-medium">
            Location / Target City
          </label>
          <AutocompleteInput
            id="onboarding-location"
            staticSuggestions={POPULAR_LOCATIONS}
            options={POPULAR_LOCATIONS}
            value={typeof data.location === 'string' ? data.location : ''}
            onChange={(e) => handleTextChange('location', e)}
            onSelect={(item, val) => handleTextChange('location', val)}
            placeholder="e.g. Bengaluru, Hyderabad, or Remote"
            className="w-full"
          />
          <span className="font-body-sm text-[11px] text-slate-muted">
            Used to suggest relevant regional opportunities and in-person internships.
          </span>
        </div>
      </div>
    </div>
  );
};

export default StepAcademic;
