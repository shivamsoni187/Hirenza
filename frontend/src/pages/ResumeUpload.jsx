import { useState, useEffect, useCallback } from "react";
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
  FileText,
  Download,
  Trash2,
  CheckCircle2,
  History,
  ShieldCheck,
  Star,
} from "lucide-react";
import Button from "../components/Button";
import { api } from "../services/api";

export function ResumeUpload() {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [actionError, setActionError] = useState("");
  const [parseResult, setParseResult] = useState(null);
  const [resumeHistory, setResumeHistory] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const formatFileSize = (bytes) => {
    if (!bytes || isNaN(bytes)) return "—";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const formatDate = (isoString) => {
    if (!isoString) return "—";
    try {
      return new Date(isoString).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return isoString;
    }
  };

  const applyResumesData = useCallback((resumes) => {
    if (Array.isArray(resumes)) {
      const sorted = [...resumes].sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      );
      setResumeHistory(sorted);

      const active = sorted.find((r) => r.is_active_resume) || sorted[0];
      if (active) {
        setParseResult({
          id: active.id,
          fileName: active.file_name,
          uploadedAt: formatDate(active.created_at),
          atsScore: active.ats_score || 85,
          skills: active.extracted_skills || [],
          experienceSummary:
            active.experience_summary ||
            "Extracted technical experience and projects.",
          cgpaDetected: active.detected_cgpa
            ? `${active.detected_cgpa} / 10.0`
            : "Not detected",
          educationDetected: active.detected_education || "Engineering Degree",
          isActive: active.is_active_resume,
          fileType: active.file_type,
          fileSize: formatFileSize(active.file_size_bytes),
          processingStatus: active.processing_status || "completed",
          cloudinaryUrl: active.cloudinary_url,
        });
      } else {
        setParseResult(null);
      }
    }
  }, []);

  const refreshResumes = useCallback(async () => {
    try {
      const resumes = await api.students.getMyResumes();
      applyResumesData(resumes);
    } catch (err) {
      console.warn("Could not reload resumes:", err);
    }
  }, [applyResumesData]);

  useEffect(() => {
    let isMounted = true;
    async function loadInitial() {
      try {
        const resumes = await api.students.getMyResumes();
        if (isMounted) {
          applyResumesData(resumes);
        }
      } catch (err) {
        console.warn("Could not load existing resumes:", err);
      } finally {
        if (isMounted) {
          setIsLoadingHistory(false);
        }
      }
    }
    loadInitial();
    return () => {
      isMounted = false;
    };
  }, [applyResumesData]);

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
    setActionSuccess("");
    setActionError("");

    // Strict 5MB limit
    if (selectedFile.size > 5 * 1024 * 1024) {
      setUploadError("File size exceeds 5MB limit. Please upload a smaller PDF or DOCX file.");
      return;
    }

    setIsUploading(true);

    try {
      await api.students.uploadResume(selectedFile);
      setActionSuccess(`"${selectedFile.name}" uploaded and parsed successfully.`);
      setTimeout(() => setActionSuccess(""), 5000);
      await refreshResumes();

    } catch (err) {
      setUploadError(
        err.message || "Failed to upload and parse resume. Please ensure file is valid PDF or DOCX."
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleActivateResume = async (resumeId) => {
    setActionError("");
    setActionSuccess("");
    setActionLoadingId(resumeId);
    try {
      await api.students.activateResume(resumeId);
      setActionSuccess("Resume activated successfully! Live matching and readiness updated.");
      setTimeout(() => setActionSuccess(""), 4500);
      await refreshResumes();
    } catch (err) {
      setActionError(err.message || "Failed to activate resume.");
      setTimeout(() => setActionError(""), 5000);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDownloadResume = async (resumeId, fileName) => {
    setActionError("");
    setActionLoadingId(resumeId);
    try {
      const res = await api.students.getResumeDownloadUrl(resumeId);
      if (res && res.download_url) {
        window.open(res.download_url, "_blank", "noopener,noreferrer");
      } else {
        throw new Error("Download link could not be generated.");
      }
    } catch (err) {
      setActionError(err.message || `Failed to download "${fileName}".`);
      setTimeout(() => setActionError(""), 5000);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteResume = async (resumeId, fileName) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${fileName}"? This will remove the Cloudinary file and record.`
    );
    if (!confirmed) return;

    setActionError("");
    setActionSuccess("");
    setActionLoadingId(resumeId);
    try {
      await api.students.deleteResume(resumeId);
      setActionSuccess(`"${fileName}" deleted successfully.`);
      setTimeout(() => setActionSuccess(""), 4500);
      await refreshResumes();
    } catch (err) {
      setActionError(err.message || `Failed to delete "${fileName}".`);
      setTimeout(() => setActionError(""), 5000);
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#011940]/10 border border-[#011940]/20 text-[#011940] text-xs font-semibold mb-2">
          <Sparkles className="w-3.5 h-3.5 text-[#FBB72E]" />
          <span>Semantic Resume Parser & Vault</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#011940]">
          AI Resume Intelligence & Extraction
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          Upload your latest resume to automatically parse technical skills, calculate ATS health, manage historical versions, and unlock real-time match rankings.
        </p>
      </div>

      {/* Success Notification Banner */}
      {actionSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between shadow-sm animate-in fade-in duration-300">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="font-semibold">{actionSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionSuccess("")}
            className="text-emerald-600 hover:text-emerald-800 p-1 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Action Error Banner */}
      {actionError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between shadow-sm animate-in fade-in duration-300">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span className="font-semibold">{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError("")}
            className="text-rose-600 hover:text-rose-800 p-1 font-bold"
          >
            ✕
          </button>
        </div>
      )}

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
          Supports standard PDF and DOCX formats up to 5MB. Resumes are parsed, encrypted, and securely stored in your private Cloudinary vault.
        </p>

        <div className="flex items-center justify-center gap-4 text-xs text-[#64748B]">
          <span>✓ Private Cloudinary Vault</span>
          <span>•</span>
          <span>✓ ATS Friendly Format</span>
          <span>•</span>
          <span>✓ Instant NER Extraction</span>
        </div>
      </div>

      {/* Parsing Animation or Active Resume Card */}
      {isUploading ? (
        <div className="p-8 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm text-center space-y-4">
          <RefreshCw className="w-8 h-8 animate-spin text-[#011940] mx-auto" />
          <h3 className="text-base font-bold text-[#011940]">Analyzing Resume Semantics & Uploading...</h3>
          <p className="text-xs text-[#64748B]">Storing securely in Cloudinary vault and extracting technologies, frameworks, and academic scores.</p>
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
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold flex items-center gap-1">
                    <Star className="w-3 h-3 fill-emerald-600 text-emerald-600" />
                    Active Resume
                  </span>
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Uploaded {parseResult.uploadedAt} • {parseResult.fileSize}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleDownloadResume(parseResult.id, parseResult.fileName)}
                disabled={actionLoadingId === parseResult.id}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#F5F7FB] border border-[#E2E8F0] text-[#011940] hover:bg-slate-200 transition-colors cursor-pointer"
              >
                {actionLoadingId === parseResult.id ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>Download Secure Copy</span>
              </button>

              <div className="flex items-center gap-3 bg-[#F5F7FB] px-4 py-2 rounded-2xl border border-[#E2E8F0]">
                <div className="text-right">
                  <span className="text-xs text-[#64748B] font-semibold block">ATS Health Score</span>
                  <span className="text-sm font-bold text-[#011940]">{parseResult.atsScore} / 100</span>
                </div>
                <BadgeCheck className="w-6 h-6 text-[#FBB72E]" />
              </div>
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
              Your active resume powers your skill-gap matrix, matching score, and placement readiness.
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

      {/* Resume Upload History Section */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
          <div>
            <div className="flex items-center gap-2">
              <History className="w-5 h-5 text-[#011940]" />
              <h2 className="text-lg font-bold text-[#011940]">Resume Upload History</h2>
              <span className="text-xs px-2 py-0.5 rounded-full bg-[#011940]/10 text-[#011940] font-bold">
                {resumeHistory.length} {resumeHistory.length === 1 ? "Version" : "Versions"}
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-1">
              All uploaded versions are archived in your private Cloudinary vault. You can toggle your active resume at any time.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
            <span className="font-semibold">Authenticated Access Only</span>
          </div>
        </div>

        {isLoadingHistory ? (
          <div className="py-8 text-center text-[#64748B]">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-[#011940]" />
            <p className="text-xs font-semibold">Loading resume version history...</p>
          </div>
        ) : resumeHistory.length === 0 ? (
          <div className="py-8 text-center text-[#64748B] space-y-2">
            <FileText className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-[#181818]">No resume history found</p>
            <p className="text-xs">Upload your first resume using the box above to begin tracking versions.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] font-bold text-[#64748B] uppercase tracking-wider">
                  <th className="py-3 px-3">File Name</th>
                  <th className="py-3 px-3">Uploaded Date</th>
                  <th className="py-3 px-3">File Size</th>
                  <th className="py-3 px-3">ATS Score</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {resumeHistory.map((item) => {
                  const isItemActive = Boolean(item.is_active_resume);
                  const isDocx =
                    (item.file_name && item.file_name.toLowerCase().endsWith(".docx")) ||
                    (item.file_type && item.file_type.includes("word"));
                  const isProcessing = item.processing_status === "pending";
                  const isFailed = item.processing_status === "failed";
                  const isLoadingThis = actionLoadingId === item.id;

                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-[#F5F7FB] transition-colors ${
                        isItemActive ? "bg-[#F5F7FB]/50" : ""
                      }`}
                    >
                      {/* File Name & Format Badge */}
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5 min-w-[200px]">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 font-bold text-[10px] ${
                              isDocx
                                ? "bg-blue-50 text-blue-700 border border-blue-200"
                                : "bg-rose-50 text-rose-700 border border-rose-200"
                            }`}
                          >
                            {isDocx ? "DOCX" : "PDF"}
                          </div>
                          <div className="min-w-0">
                            <span
                              className="font-bold text-[#181818] block truncate max-w-xs"
                              title={item.file_name}
                            >
                              {item.file_name}
                            </span>
                            <span className="text-[10px] text-[#64748B] flex items-center gap-1">
                              {item.cloudinary_public_id ? "Cloudinary Vault" : "Secure Storage"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Upload Date */}
                      <td className="py-3.5 px-3 text-[#64748B] whitespace-nowrap">
                        {formatDate(item.created_at)}
                      </td>

                      {/* File Size */}
                      <td className="py-3.5 px-3 text-[#181818] font-medium whitespace-nowrap">
                        {formatFileSize(item.file_size_bytes)}
                      </td>

                      {/* ATS Score */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {item.ats_score ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#011940]/5 font-bold text-[#011940]">
                            {item.ats_score} / 100
                          </span>
                        ) : (
                          <span className="text-[#64748B]">—</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {isItemActive ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                            <Star className="w-3 h-3 fill-emerald-600 text-emerald-600" />
                            Active
                          </span>
                        ) : isProcessing ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-medium text-[10px]">
                            <RefreshCw className="w-3 h-3 animate-spin" />
                            Parsing...
                          </span>
                        ) : isFailed ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-medium text-[10px]">
                            Failed
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium text-[10px]">
                            Archived
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Make Active Button */}
                          {!isItemActive && (
                            <button
                              type="button"
                              onClick={() => handleActivateResume(item.id)}
                              disabled={isLoadingThis}
                              title="Set as your active resume for job drives and match ranking"
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#011940] text-white hover:bg-[#022868] transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {isLoadingThis ? "..." : "Make Active"}
                            </button>
                          )}

                          {/* Download / View Button */}
                          <button
                            type="button"
                            onClick={() => handleDownloadResume(item.id, item.file_name)}
                            disabled={isLoadingThis}
                            title="Download secure copy via authenticated link"
                            className="p-1.5 rounded-lg text-[#011940] hover:bg-slate-200 bg-[#F5F7FB] border border-[#E2E8F0] transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isLoadingThis ? (
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {/* Delete Button */}
                          <button
                            type="button"
                            onClick={() => handleDeleteResume(item.id, item.file_name)}
                            disabled={isLoadingThis}
                            title="Permanently delete this resume"
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default ResumeUpload;
