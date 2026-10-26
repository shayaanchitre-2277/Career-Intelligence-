import React, { useState, useRef } from 'react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import { analyzeResume, analyzeAndUpdateResume } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Chip = ({ children, variant = 'neutral' }) => {
  const base = "inline-flex items-center gap-2 px-3 py-1 rounded-sm font-label-sm uppercase tracking-widest text-[10px] whitespace-nowrap";
  const variants = {
    neutral: "bg-silver-light text-charcoal border border-silver-gray font-medium",
  };
  return (
    <span className={`${base} ${variants[variant] || variants.neutral}`}>
      {children}
    </span>
  );
};

const ResumeIntelligencePage = () => {
  const { appUser } = useAuth();
  const [selectedFile, setSelectedFile] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        setError('Please upload a valid PDF file.');
        return;
      }
      setSelectedFile(file);
      setAnalysisResult(null);
      setError(null);
      setSuccess(null);
    }
  };

  const studentId = appUser?.student_id || appUser?.id;

  const handleAnalyzeClick = async () => {
    if (!selectedFile) return;
    if (!studentId) {
      setError('Student session not ready. Please wait a moment and try again.');
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await analyzeResume(studentId, selectedFile);
      setAnalysisResult(result);
    } catch (err) {
      setError(err.message || 'Failed to analyze resume. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAddSkillsClick = async () => {
    if (!selectedFile) return;
    if (!studentId) {
      setError('Student session not ready. Please wait a moment and try again.');
      return;
    }

    setIsAdding(true);
    setError(null);

    try {
      const result = await analyzeAndUpdateResume(studentId, selectedFile);
      setAnalysisResult(result);
      setSuccess('Detected skills have been added to your profile successfully!');
    } catch (err) {
      setError(err.message || 'Failed to update skills. Please try again.');
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="flex flex-col gap-10 font-sans pb-12">
      <div className="flex flex-col gap-2 border-b border-silver-gray pb-8">
        <div className="flex items-center gap-2 font-label-sm uppercase tracking-widest text-[10px] text-slate-muted mb-1">
          <span>Parsing</span>
          <span>/</span>
          <span className="text-charcoal font-medium">Document Engine</span>
        </div>
        <h1 className="font-display-lg text-[40px] text-charcoal leading-tight m-0 font-semibold">Resume Intelligence</h1>
        <p className="font-body-lg text-slate-muted tracking-wide">Upload your resume to extract text and detect technical skills.</p>
      </div>

      <Card className="border-silver-gray rounded-sm bg-white p-8 md:p-12 shadow-xs">
        <div className="flex flex-col gap-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-10 border-b border-silver-gray">
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-sm bg-silver-light border border-silver-gray flex items-center justify-center text-charcoal">
                <span className="material-symbols-outlined text-[32px] text-charcoal">picture_as_pdf</span>
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="font-display-sm text-[24px] text-charcoal m-0 font-semibold">
                  {selectedFile ? selectedFile.name : 'No file selected'}
                </h3>
                <p className="font-body-sm text-slate-muted tracking-wide">
                  {selectedFile ? `${(selectedFile.size / 1024).toFixed(1)} KB` : 'Please select a PDF file to analyze.'}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                ref={fileInputRef}
                onChange={handleFileChange}
              />
              <Button
                variant="secondary"
                onClick={() => fileInputRef.current?.click()}
                disabled={isAnalyzing || isAdding}
                className="w-full sm:w-auto uppercase tracking-widest text-xs h-[50px]"
              >
                Select PDF
              </Button>
              <Button
                variant="primary"
                onClick={handleAnalyzeClick}
                disabled={!selectedFile || isAnalyzing || isAdding}
                className="w-full sm:w-auto uppercase tracking-widest text-xs h-[50px] flex items-center gap-2"
              >
                {isAnalyzing ? (
                   <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>
                ) : (
                   <span className="material-symbols-outlined text-[16px] text-signal-red">auto_awesome</span>
                )}
                {isAnalyzing ? 'Analyzing...' : 'Analyze Resume'}
              </Button>
            </div>
          </div>

          {error && (
            <div className="p-4 border border-red-muted-border bg-red-subtle text-signal-red font-body-md tracking-wide rounded-sm flex items-start gap-3">
              <span className="material-symbols-outlined text-[20px] mt-0.5 text-signal-red">error</span>
              {error}
            </div>
          )}

          {success && (
            <div className="p-4 border border-silver-gray bg-silver-light text-charcoal font-body-md tracking-wide rounded-sm flex items-start gap-3">
              <span className="material-symbols-outlined text-[20px] mt-0.5 text-charcoal">check_circle</span>
              {success}
            </div>
          )}
        </div>
      </Card>

      {analysisResult && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Analysis Result - Dark Charcoal Telemetry Focus Card */}
          <Card className="border-charcoal-border rounded-sm bg-charcoal text-white p-8 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-6">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-signal-red animate-pulse" />
                  <h2 className="font-display-sm text-[22px] text-white m-0 font-semibold">Analysis Telemetry</h2>
                </div>
                <span className="font-label-sm uppercase tracking-widest text-[10px] text-signal-red font-mono font-semibold px-2 py-0.5 bg-red-subtle/10 border border-signal-red/30 rounded-xs">
                  PARSED OK
                </span>
              </div>
              <div className="flex flex-col gap-4">
                <div className="p-4 rounded-xs bg-white/5 border border-white/10 flex flex-col gap-1">
                  <span className="font-label-sm uppercase tracking-widest text-[10px] text-slate-light font-mono">Document File</span>
                  <p className="font-body-md text-white tracking-wide font-medium truncate m-0">{analysisResult.filename}</p>
                </div>
                <div className="p-4 rounded-xs bg-white/5 border border-white/10 flex flex-col gap-1">
                  <span className="font-label-sm uppercase tracking-widest text-[10px] text-slate-light font-mono">Payload Extracted</span>
                  <p className="font-display-md text-[36px] text-white font-bold leading-tight m-0">
                    {analysisResult.text_length.toLocaleString()}{' '}
                    <span className="font-body-sm text-signal-red tracking-wide ml-1 font-mono font-normal">characters</span>
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* Detected Technical Skills - Crisp White Card with Silver Borders */}
          <Card className="border-silver-gray rounded-sm bg-white p-8 shadow-xs flex flex-col h-full justify-between">
            <div>
               <div className="flex items-center gap-2 mb-6 pb-4 border-b border-silver-gray">
                 <span className="w-1.5 h-1.5 rounded-full bg-signal-red" />
                 <h2 className="font-display-sm text-[22px] text-charcoal m-0 font-semibold">Detected Technical Skills</h2>
               </div>
               <div className="flex flex-wrap gap-2.5 mt-4 mb-8">
                 {analysisResult.detected_skills && analysisResult.detected_skills.length > 0 ? (
                   analysisResult.detected_skills.map((skill, i) => (
                     <Chip key={i}>{skill}</Chip>
                   ))
                 ) : (
                   <span className="font-body-sm text-slate-muted tracking-wide italic">No recognizable technical skills detected in the text.</span>
                 )}
               </div>
            </div>

            {!success && analysisResult.detected_skills && analysisResult.detected_skills.length > 0 && (
              <div className="mt-auto pt-6 border-t border-silver-gray flex flex-col gap-6">
                <p className="font-body-sm text-slate-muted tracking-wide leading-relaxed m-0">
                  Add these skills to your profile to improve your recommendations and skill gap analysis. This will merge with your existing skills without deleting them.
                </p>
                <Button
                  variant="primary"
                  className="w-full justify-center uppercase tracking-widest text-xs h-[50px] flex items-center gap-2"
                  onClick={handleAddSkillsClick}
                  disabled={isAdding}
                >
                  {isAdding ? (
                     <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>
                  ) : (
                     <span className="material-symbols-outlined text-[16px] text-signal-red">add_circle</span>
                  )}
                  {isAdding ? 'Adding...' : 'Add Detected Skills to Profile'}
                </Button>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};

export default ResumeIntelligencePage;
