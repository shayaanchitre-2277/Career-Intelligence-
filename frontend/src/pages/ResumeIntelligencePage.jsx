import React, { useState, useRef } from 'react';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Badge from '../components/common/Badge';
import { analyzeResume, analyzeAndUpdateResume } from '../services/api';
import { useAuth } from '../context/AuthContext';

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
    <div className="flex flex-col gap-space-lg">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="font-headline-lg text-text-primary">Resume Intelligence</h1>
          <p className="font-body-md text-text-secondary mt-1">Upload your resume to extract text and detect technical skills.</p>
        </div>
      </div>

      <Card className="mb-4">
        <div className="flex flex-col gap-space-md">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-md border-b border-border-subtle pb-space-md">
            <div className="flex items-center gap-space-md">
              <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-primary-container">
                <span className="material-symbols-outlined text-[24px]">picture_as_pdf</span>
              </div>
              <div>
                <h3 className="font-title-md text-text-primary">
                  {selectedFile ? selectedFile.name : 'No file selected'}
                </h3>
                <p className="font-body-sm text-text-secondary mt-1">
                  {selectedFile ? `${(selectedFile.size / 1024).toFixed(1)} KB` : 'Please select a PDF file to analyze.'}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-space-sm">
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
              >
                Select PDF
              </Button>
              <Button 
                variant="primary" 
                onClick={handleAnalyzeClick}
                disabled={!selectedFile || isAnalyzing || isAdding}
                icon={isAnalyzing ? 'sync' : 'auto_awesome'}
              >
                {isAnalyzing ? 'Analyzing...' : 'Analyze Resume'}
              </Button>
            </div>
          </div>
          
          {error && (
            <div className="p-space-sm bg-semantic-red-light/30 border border-semantic-red-dark/20 text-semantic-red-dark font-body-sm rounded-lg flex items-start gap-2">
              <span className="material-symbols-outlined text-[18px]">error</span>
              {error}
            </div>
          )}
          
          {success && (
            <div className="p-space-sm bg-semantic-teal-light/30 border border-semantic-teal-dark/20 text-semantic-teal-dark font-body-sm rounded-lg flex items-start gap-2">
              <span className="material-symbols-outlined text-[18px]">check_circle</span>
              {success}
            </div>
          )}
        </div>
      </Card>

      {analysisResult && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
          <Card title="Analysis Result">
            <div className="space-y-4 mt-4">
              <div>
                <h4 className="font-title-sm text-text-secondary mb-2">Resume</h4>
                <p className="font-body-md text-text-primary">{analysisResult.filename}</p>
              </div>
              <div>
                <h4 className="font-title-sm text-text-secondary mb-2">Text Extracted</h4>
                <p className="font-body-md text-text-primary">{analysisResult.text_length.toLocaleString()} characters</p>
              </div>
            </div>
          </Card>

          <Card title="Detected Technical Skills">
            <div className="flex flex-col h-full justify-between">
              <div className="flex flex-wrap gap-2 mt-4 mb-6">
                {analysisResult.detected_skills && analysisResult.detected_skills.length > 0 ? (
                  analysisResult.detected_skills.map((skill, i) => (
                    <Badge key={i} variant="teal">{skill}</Badge>
                  ))
                ) : (
                  <span className="font-body-sm text-text-tertiary">No recognizable technical skills detected in the text.</span>
                )}
              </div>
              
              {!success && analysisResult.detected_skills && analysisResult.detected_skills.length > 0 && (
                <div className="mt-auto pt-space-md border-t border-border-subtle flex flex-col gap-2">
                  <p className="font-label-sm text-text-secondary">
                    Add these skills to your profile to improve your recommendations and skill gap analysis. This will merge with your existing skills without deleting them.
                  </p>
                  <Button 
                    variant="primary" 
                    className="w-full justify-center"
                    onClick={handleAddSkillsClick}
                    disabled={isAdding}
                    icon={isAdding ? 'sync' : 'add_circle'}
                  >
                    {isAdding ? 'Adding...' : 'Add Detected Skills to Profile'}
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default ResumeIntelligencePage;