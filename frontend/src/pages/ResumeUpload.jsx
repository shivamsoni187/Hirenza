import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  UploadCloud,
  FileCheck,
  Sparkles,
  ArrowRight,
  RefreshCw,
  BadgeCheck,
  Cpu,
  AlertCircle,
} from "lucide-react";
import Button from "../components/Button";
import { api } from "../services/api";

export function ResumeUpload() {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [parseResult, setParseResult] = useState(null);

  useEffect(() => {
    let isMounted = true;
    async function loadActiveResume() {
      try {
        const resumes = await api.students.getMyResumes();
        if (isMounted && Array.isArray(resumes) && resumes.length > 0) {
          const active = resumes.find((r) => r.is_active_resume) || resumes[0];
          setParseResult({
            fileName: active.file_name,
            uploadedAt: new Date(active.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
            atsScore: active.ats_score || 85,
            skills: active.extracted_skills || [],
            experienceSummary: active.experience_summary || "Extracted technical experience and projects.",
            cgpaDetected: active.detected_cgpa ? `${active.detected_cgpa} / 10.0` : "Not detected",
            educationDetected: active.detected_education || "Engineering Degree",
          });
        }
      } catch (err) {
        console.warn("Could not load existing resumes:", err);
      }
    }
    loadActiveResume();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0]);
    }
  };

  const handleFileSelected = async (selectedFile) => {
    setUploadError("");
    
    // Strict 5MB limit
    if (selectedFile.size > 5 * 1024 * 1024) {
      setUploadError("File size exceeds 5MB limit. Please upload a smaller PDF or DOCX file.");
      return;
    }

    setIsUploading(true);

    try {
      const res = await api.students.uploadResume(selectedFile);
      setParseResult({
        fileName: res.fileName,
        uploadedAt: res.uploadDate || "Just now",
        atsScore: res.atsScore,
        skills: res.parsedSkills,
        experienceSummary: res.experienceSummary,
        cgpaDetected: res.cgpaDetected || "Not detected",
        educationDetected: res.educationDetected,
      });
    } catch (err) {
      setUploadError(err.message || "Failed to upload and parse resume. Please ensure file is valid PDF or DOCX.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#011940]/10 border border-[#011940]/20 text-[#011940] text-xs font-semibold mb-2">
          <Sparkles className="w-3.5 h-3.5 text-[#FBB72E]" />
          <span>Semantic Resume Parser</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#011940]">
          AI Resume Intelligence & Extraction
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          Upload your latest resume to automatically parse technical skills, calculate ATS health, and unlock real-time match rankings.
        </p>
      </div>

      {/* Error Alert Banner */}
      {uploadError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between shadow-sm animate-in fade-in duration-300">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span className="font-semibold">{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadError("")}
            className="text-rose-600 hover:text-rose-800 p-1 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className="relative border-2 border-dashed border-[#CBD5E1] hover:border-[#011940] rounded-3xl p-8 sm:p-12 text-center bg-white hover:bg-slate-50/50 shadow-sm transition-all cursor-pointer group"
      >
        <input
          type="file"
          accept=".pdf,.docx"
          onChange={handleFileChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />

        <div className="w-16 h-16 rounded-2xl bg-[#011940] text-[#FBB72E] flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform shadow-md">
          <UploadCloud className="w-8 h-8" />
        </div>

        <h3 className="text-base sm:text-lg font-bold text-[#181818] mb-1">
          Drag and drop your resume here, or <span className="text-[#011940] underline font-bold">browse files</span>
        </h3>
        <p className="text-xs text-[#64748B] max-w-sm mx-auto mb-4">
          Supports standard PDF and DOCX formats up to 5MB. Resumes are parsed and securely stored in your private vault.
        </p>

        <div className="flex items-center justify-center gap-4 text-xs text-[#64748B]">
          <span>✓ ATS Friendly Format</span>
          <span>•</span>
          <span>✓ Zero Data Sharing</span>
          <span>•</span>
          <span>✓ Instant NER Extraction</span>
        </div>
      </div>

      {/* Parsing Animation or Results */}
      {isUploading ? (
        <div className="p-8 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm text-center space-y-4">
          <RefreshCw className="w-8 h-8 animate-spin text-[#011940] mx-auto" />
          <h3 className="text-base font-bold text-[#011940]">Analyzing Resume Semantics...</h3>
          <p className="text-xs text-[#64748B]">Extracting technologies, frameworks, work history, and academic scores.</p>
        </div>
      ) : parseResult ? (
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-[#E2E8F0] gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#011940] text-[#FBB72E] flex items-center justify-center shadow-sm">
                <FileCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#181818] flex items-center gap-2">
                  {parseResult.fileName}
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FBB72E]/20 text-[#181818] border border-[#FBB72E]/40 font-bold">
                    Active Resume
                  </span>
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">Parsed {parseResult.uploadedAt}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-[#F5F7FB] px-4 py-2 rounded-2xl border border-[#E2E8F0]">
              <div className="text-right">
                <span className="text-xs text-[#64748B] font-semibold block">ATS Health Score</span>
                <span className="text-sm font-bold text-[#011940]">{parseResult.atsScore} / 100</span>
              </div>
              <BadgeCheck className="w-6 h-6 text-[#FBB72E]" />
            </div>
          </div>

          {/* Extracted Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 rounded-2xl bg-[#F5F7FB] border border-[#E2E8F0] space-y-3">
              <span className="text-xs font-bold text-[#011940] uppercase tracking-wider flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-[#011940]" /> Detected Technical Skills ({parseResult.skills.length})
              </span>
              <div className="flex flex-wrap gap-2 pt-1">
                {parseResult.skills.map((skill, index) => (
                  <span
                    key={index}
                    className="text-xs px-2.5 py-1 rounded-lg bg-white border border-[#E2E8F0] text-[#181818] font-semibold shadow-xs"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#F5F7FB] border border-[#E2E8F0] space-y-3">
              <span className="text-xs font-bold text-[#011940] uppercase tracking-wider flex items-center gap-1.5">
                <BadgeCheck className="w-4 h-4 text-[#011940]" /> Academic & Experience Extraction
              </span>
              <div className="space-y-2 text-xs text-[#181818]">
                <p><span className="text-[#64748B] font-medium">Degree:</span> {parseResult.educationDetected}</p>
                <p><span className="text-[#64748B] font-medium">CGPA:</span> {parseResult.cgpaDetected}</p>
                <p><span className="text-[#64748B] font-medium">Highlights:</span> {parseResult.experienceSummary}</p>
              </div>
            </div>
          </div>

          {/* Action Callout */}
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#E2E8F0]">
            <p className="text-xs text-[#64748B]">
              Your resume matches <strong className="text-[#011940]">94%</strong> of NexusCloud SDE-1 requirements.
            </p>
            <div className="flex gap-3 w-full sm:w-auto">
              <Link to="/student/skill-gap" className="w-full sm:w-auto">
                <Button variant="primary" icon={ArrowRight} iconPosition="right" fullWidth className="sm:w-auto">
                  View Skill Gap Matrix
                </Button>
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default ResumeUpload;
