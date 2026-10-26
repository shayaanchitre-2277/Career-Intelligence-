import React, { useState, useRef, useEffect } from 'react';
import TextInput from '../forms/TextInput';
import { analyzeAndUpdateResume } from '../../services/api';

const StepResume = ({ resumeData = {}, studentId, onResumeUploaded, onChangeLinks, errors = {} }) => {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState(resumeData.filename ? `Uploaded: ${resumeData.filename}` : '');
  const [detectedSkills, setDetectedSkills] = useState(resumeData.detected_skills || []);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (resumeData.filename) {
      setUploadSuccess(`Uploaded: ${resumeData.filename}`);
    }
    if (Array.isArray(resumeData.detected_skills) && resumeData.detected_skills.length > 0) {
      setDetectedSkills(resumeData.detected_skills);
    }
  }, [resumeData.filename, resumeData.detected_skills]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Only PDF documents are supported (.pdf).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('File size exceeds the 5MB limit.');
      return;
    }

    setUploading(true);
    setUploadError('');
    setUploadSuccess('');

    try {
      if (!studentId) {
        throw new Error('Student session is not active. Please ensure you are signed in.');
      }

      const res = await analyzeAndUpdateResume(studentId, file);
      setUploadSuccess(`Successfully uploaded and analyzed ${file.name}`);
      const skills = res.detected_skills || [];
      setDetectedSkills(skills);

      if (onResumeUploaded) {
        onResumeUploaded({
          filename: file.name,
          text_length: res.text_length,
          detected_skills: skills,
          storage_path: res.storage_path || `resumes/${file.name}`,
        });
      }
    } catch (err) {
      console.error('Resume upload error:', err);
      setUploadError(err.message || 'Failed to analyze resume. Please try again or skip.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-fadeIn">
      <div>
        <h3 className="font-display-sm text-[22px] text-charcoal font-semibold mb-1">Resume & Professional Links</h3>
        <p className="font-body-md text-slate-muted text-sm leading-relaxed">
          Upload your resume for automated skill extraction and profile verification. You can also provide your professional portfolio links. <span className="font-semibold text-charcoal">Optional.</span>
        </p>
      </div>

      {/* PDF Upload Card */}
      <div className="flex flex-col gap-2">
        <label className="font-label-md text-label-md text-charcoal font-medium">
          Resume Document (PDF, max 5MB)
        </label>

        <div
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-sm p-6 text-center cursor-pointer transition-all ${
            uploading
              ? 'border-charcoal bg-silver-light'
              : 'border-silver-gray hover:border-charcoal bg-silver-light/40 hover:bg-white'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".pdf,application/pdf"
            className="hidden"
          />

          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-full bg-white border border-silver-gray flex items-center justify-center text-charcoal shadow-2xs">
              <span className="material-symbols-outlined text-[24px]">
                {uploading ? 'sync' : 'upload_file'}
              </span>
            </div>

            <div>
              <p className="text-sm font-semibold text-charcoal">
                {uploading ? 'Analyzing and uploading resume...' : 'Click to select or drag and drop your PDF resume'}
              </p>
              <p className="text-xs text-slate-muted mt-0.5">
                PDF documents only up to 5MB. Stored securely in your private vault.
              </p>
            </div>
          </div>
        </div>

        {uploadError && (
          <div className="p-3 bg-red-subtle border border-red-muted-border rounded-sm text-xs text-signal-red font-medium flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px]">error</span>
            {uploadError}
          </div>
        )}

        {uploadSuccess && (
          <div className="p-3 bg-white border border-silver-gray rounded-sm text-xs text-charcoal font-medium flex flex-col gap-2 shadow-2xs">
            <div className="flex items-center gap-1.5 text-charcoal">
              <span className="material-symbols-outlined text-[16px] text-signal-red">check_circle</span>
              {uploadSuccess}
            </div>

            {detectedSkills.length > 0 && (
              <div className="pt-2 border-t border-silver-gray">
                <span className="text-[11px] text-slate-muted block mb-1.5 font-medium">
                  {detectedSkills.length} skills detected and automatically synchronized:
                </span>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {detectedSkills.map((sk, idx) => (
                    <span key={idx} className="text-[10px] bg-charcoal text-white px-2 py-0.5 rounded-full font-medium">
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Professional Links */}
      <div className="flex flex-col gap-3 pt-4 border-t border-silver-gray">
        <label className="font-label-md text-label-md text-charcoal font-medium">
          Professional Profiles & Online Presence (Optional)
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextInput
            id="linkedin-url"
            label="LinkedIn Profile URL"
            placeholder="https://linkedin.com/in/username"
            value={resumeData.linkedin_url || ''}
            onChange={(e) => onChangeLinks('linkedin_url', e.target.value)}
            icon="share"
          />

          <TextInput
            id="portfolio-url"
            label="Personal Portfolio or Blog"
            placeholder="https://yourportfolio.dev"
            value={resumeData.portfolio_url || ''}
            onChange={(e) => onChangeLinks('portfolio_url', e.target.value)}
            icon="language"
          />
        </div>
      </div>

      {/* Skip helper */}
      <div className="p-3.5 bg-silver-light border border-silver-gray rounded-sm flex items-center justify-between text-xs text-slate-muted">
        <span>No resume ready right now?</span>
        <span className="font-semibold text-charcoal">You can continue and upload it anytime from your dashboard.</span>
      </div>
    </div>
  );
};

export default StepResume;
