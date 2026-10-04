import React, { useState, useRef } from 'react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import { analyzeResume, analyzeAndUpdateResume } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Chip = ({ children, variant = 'neutral' }) => {
  const base = "inline-flex items-center gap-2 px-3 py-1 rounded-sm font-label-sm uppercase tracking-widest text-[10px] whitespace-nowrap";
  const variants = {
    neutral: "bg-surface-container-low text-text-primary border border-border-strong",
  };
  return (
    <span className={`${base} ${variants[variant] || variants.neutral}`}>
      {children}
    </span>
  );
};

const ResumeIntelligencePage = () => {
  const { user } = useAuth();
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

  const handleAnalyzeClick = async () => {
    if (!selectedFile) return;
    
    setIsAnalyzing(true);
    setError(null);
    setSuccess(null);
    
    try {
      const result = await analyzeResume(user.student_id, selectedFile);
      setAnalysisResult(result);
    } catch (err) {
      setError(err.message || 'Failed to analyze resume. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAddSkillsClick = async () => {
    if (!selectedFile) return;
    
    setIsAdding(true);
    setError(null);
    
    try {
      const result = await analyzeAndUpdateResume(user.student_id, selectedFile);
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
      <div className="flex flex-col gap-2 border-b border-border-strong pb-8">
        <h1 className="font-display-lg text-[40px] text-text-primary leading-tight m-0">Resume Intelligence</h1>
        <p className="font-body-lg text-text-secondary tracking-wide">Upload your resume to extract text and detect technical skills.</p>
      </div>

      <Card className="border-border-strong rounded-sm bg-surface p-8 md:p-12">
        <div className="flex flex-col gap-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-10 border-b border-border-subtle">
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-sm bg-surface-container-low border border-border-strong flex items-center justify-center text-text-primary">
                <span className="material-symbols-outlined text-[32px]">picture_as_pdf</span>
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="font-display-sm text-[24px] text-text-primary m-0">
                  {selectedFile ? selectedFile.name : 'No file selected'}
                </h3>
                <p className="font-body-sm text-text-secondary tracking-wide">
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
                   <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
                )}
                {isAnalyzing ? 'Analyzing...' : 'Analyze Resume'}
              </Button>
            </div>
          </div>
          
          {error && (
            <div className="p-4 border border-error/30 bg-error/5 text-error font-body-md tracking-wide rounded-sm flex items-start gap-3">
              <span className="material-symbols-outlined text-[20px] mt-0.5">error</span>
              {error}
            </div>
          )}
          
          {success && (
            <div className="p-4 border border-primary/30 bg-primary/5 text-primary font-body-md tracking-wide rounded-sm flex items-start gap-3">
              <span className="material-symbols-outlined text-[20px] mt-0.5">check_circle</span>
              {success}
            </div>
          )}
        </div>
      </Card>

      {analysisResult && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card className="border-border-strong rounded-sm bg-surface p-8">
            <h2 className="font-display-sm text-[24px] text-text-primary mb-6 pb-4 border-b border-border-strong">Analysis Result</h2>
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-1">
                <h4 className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Document</h4>
                <p className="font-body-md text-text-primary tracking-wide">{analysisResult.filename}</p>
              </div>
              <div className="flex flex-col gap-1">
                <h4 className="font-label-sm uppercase tracking-widest text-[10px] text-text-tertiary">Text Extracted</h4>
                <p className="font-display-md text-[32px] text-text-primary">{analysisResult.text_length.toLocaleString()} <span className="font-body-sm text-text-secondary tracking-wide ml-1">characters</span></p>
              </div>
            </div>
          </Card>

          <Card className="border-border-strong rounded-sm bg-surface p-8 flex flex-col h-full justify-between">
            <div>
               <h2 className="font-display-sm text-[24px] text-text-primary mb-6 pb-4 border-b border-border-strong">Detected Technical Skills</h2>
               <div className="flex flex-wrap gap-3 mt-4 mb-8">
                 {analysisResult.detected_skills && analysisResult.detected_skills.length > 0 ? (
                   analysisResult.detected_skills.map((skill, i) => (
                     <Chip key={i}>{skill}</Chip>
                   ))
                 ) : (
                   <span className="font-body-sm text-text-tertiary tracking-wide italic">No recognizable technical skills detected in the text.</span>
                 )}
               </div>
            </div>
            
            {!success && analysisResult.detected_skills && analysisResult.detected_skills.length > 0 && (
              <div className="mt-auto pt-6 border-t border-border-subtle flex flex-col gap-6">
                <p className="font-body-sm text-text-secondary tracking-wide leading-relaxed">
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
                     <span className="material-symbols-outlined text-[16px]">add_circle</span>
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