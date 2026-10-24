import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  PlusCircle,
  Search,
  Users,
  X,
  MapPin,
  Calendar,
  Sparkles,
  Filter,
  CheckCircle2,
  AlertCircle,
  LayoutList,
  LayoutGrid,
  ExternalLink,
  UploadCloud,
  FileText,
  Trash2,
  RefreshCw,
  Image as ImageIcon,
  Edit2,
} from "lucide-react";
import Button from "../components/Button";
import { api } from "../services/api";

export function JobManagement() {
  const [jobs, setJobs] = useState([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [viewMode, setViewMode] = useState("table"); // 'table' or 'grid'
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [editingJobId, setEditingJobId] = useState(null);

  // New Job Form State
  const initialJobForm = {
    title: "",
    company: "",
    location: "Bengaluru, India",
    salary: "",
    type: "Full-Time",
    category: "Software Development",
    deadline: "2026-12-15",
    minCgpa: "7.0",
    skillsRequired: "",
    description: "",
    logoUrl: "",
    logoPublicId: null,
  };

  const [newJob, setNewJob] = useState(initialJobForm);
  const [formErrors, setFormErrors] = useState({});

  // Company Logo Upload State
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [logoError, setLogoError] = useState("");
  const logoInputRef = useRef(null);

  // Optional JD PDF Upload State
  const [selectedPdf, setSelectedPdf] = useState(null);
  const [pdfError, setPdfError] = useState("");
  const [pdfSuccess, setPdfSuccess] = useState("");
  const [isExtractingPdf, setIsExtractingPdf] = useState(false);
  const [isDraggingPdf, setIsDraggingPdf] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    async function loadJobs() {
      setIsLoadingJobs(true);
      try {
        const liveJobs = await api.jobs.getAll();
        if (isMounted) {
          setJobs(Array.isArray(liveJobs) ? liveJobs : []);
        }
      } catch (err) {
        console.warn("Could not load backend jobs:", err.message);
      } finally {
        if (isMounted) setIsLoadingJobs(false);
      }
    }
    loadJobs();
    return () => {
      isMounted = false;
    };
  }, []);

  const handlePdfSelection = async (file) => {
    setPdfError("");
    setPdfSuccess("");
    if (!file) return;

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setPdfError("Only PDF files are accepted. Please upload a valid .pdf file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setPdfError("JD PDF must be less than 5MB.");
      return;
    }

    setSelectedPdf(file);
    setIsExtractingPdf(true);
    try {
      const extracted = await api.jobs.extractJd(file);
      if (extracted) {
        setNewJob((prev) => ({
          ...prev,
          title: extracted.suggested_title || prev.title,
          company: extracted.suggested_company || prev.company,
          skillsRequired: extracted.suggested_skills && extracted.suggested_skills.length > 0
            ? extracted.suggested_skills.join(", ")
            : prev.skillsRequired,
          description: extracted.extracted_summary || prev.description,
        }));
        setPdfSuccess("Job details auto-extracted from JD PDF!");
      }
    } catch (err) {
      console.warn("JD extraction note:", err.message);
    } finally {
      setIsExtractingPdf(false);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDraggingPdf(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDraggingPdf(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDraggingPdf(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handlePdfSelection(e.dataTransfer.files[0]);
    }
  };

  const handleRemovePdf = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setSelectedPdf(null);
    setPdfError("");
    setPdfSuccess("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleLogoSelected = async (file) => {
    setLogoError("");
    if (!file) return;

    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/svg+xml"];
    if (!validTypes.includes(file.type.toLowerCase())) {
      setLogoError("Please upload a PNG, JPG, WebP, or SVG image.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setLogoError("Company logo must be less than 2MB.");
      return;
    }

    setIsUploadingLogo(true);
    try {
      const res = await api.jobs.uploadLogo(file, newJob.logoPublicId);
      setNewJob((prev) => ({
        ...prev,
        logoUrl: res.url,
        logoPublicId: res.public_id,
      }));
    } catch (err) {
      setLogoError(err.message || "Failed to upload company logo to Cloudinary.");
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleRemoveLogo = () => {
    setNewJob((prev) => ({
      ...prev,
      logoUrl: "",
      logoPublicId: null,
    }));
    setLogoError("");
    if (logoInputRef.current) logoInputRef.current.value = "";
  };

  const handleOpenEditModal = (job) => {
    setEditingJobId(job.id);
    setNewJob({
      title: job.title || "",
      company: job.company || "",
      location: job.location || "Bengaluru, India",
      salary: job.salary || job.salary_range || "",
      type: job.type || job.employment_type || "Full-Time",
      category: job.category || "Software Development",
      deadline: job.deadline || "2026-12-15",
      minCgpa: String(job.minCgpa ?? job.min_cgpa ?? "7.0"),
      skillsRequired: Array.isArray(job.skillsRequired)
        ? job.skillsRequired.join(", ")
        : (job.skillsRequired || ""),
      description: job.description || "",
      logoUrl: job.company_logo_url || job.logo || "",
      logoPublicId: job.company_logo_public_id || null,
    });
    setFormErrors({});
    setSelectedPdf(null);
    setPdfError("");
    setPdfSuccess("");
    setLogoError("");
    setIsModalOpen(true);
  };

  const resetModalState = () => {
    setIsModalOpen(false);
    setEditingJobId(null);
    setNewJob(initialJobForm);
    setFormErrors({});
    setSelectedPdf(null);
    setPdfError("");
    setPdfSuccess("");
    setLogoError("");
    setIsExtractingPdf(false);
    setIsDraggingPdf(false);
    setIsUploadingLogo(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    if (logoInputRef.current) {
      logoInputRef.current.value = "";
    }
  };

  const categories = [
    "All",
    "Software Development",
    "Artificial Intelligence",
    "Fintech",
    "Cloud Engineering",
    "Data Engineering",
  ];

  const statuses = ["All", "Active", "Reviewing", "Closed"];

  // Filter jobs based on search term, category, and status
  const filteredJobs = jobs.filter((job) => {
    const matchesSearch =
      job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.skillsRequired.some((s) => s.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCat = filterCategory === "All" || job.category === filterCategory;
    const matchesStatus = filterStatus === "All" || job.status.toLowerCase() === filterStatus.toLowerCase();

    return matchesSearch && matchesCat && matchesStatus;
  });

  // Validate form
  const validateForm = () => {
    const errors = {};
    if (!newJob.title.trim() || newJob.title.trim().length < 3) {
      errors.title = "Job title must be at least 3 characters";
    }
    if (!newJob.company.trim() || newJob.company.trim().length < 2) {
      errors.company = "Company name is required";
    }
    if (!newJob.salary.trim()) {
      errors.salary = "Package / CTC is required (e.g. ₹18 - ₹24 LPA)";
    }
    if (!newJob.location.trim()) {
      errors.location = "Job location is required";
    }
    const cgpaNum = parseFloat(newJob.minCgpa);
    if (isNaN(cgpaNum) || cgpaNum < 0 || cgpaNum > 10) {
      errors.minCgpa = "Enter a valid minimum CGPA between 0.0 and 10.0";
    }
    if (!newJob.skillsRequired.trim()) {
      errors.skillsRequired = "Please provide at least 1 required skill";
    }
    if (!newJob.deadline) {
      errors.deadline = "Application deadline date is required";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateOrUpdateJob = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsSubmitting(true);

    try {
      if (editingJobId) {
        const updated = await api.jobs.update(editingJobId, {
          ...newJob,
          company_logo_url: newJob.logoUrl || null,
          company_logo_public_id: newJob.logoPublicId || null,
        });
        setJobs((prevJobs) =>
          prevJobs.map((j) => (j.id === editingJobId ? { ...j, ...updated } : j))
        );
        resetModalState();
        setSuccessMessage(`Campus drive for "${updated.title}" at ${updated.company} updated successfully!`);
      } else {
        const created = await api.jobs.create({
          ...newJob,
          company_logo_url: newJob.logoUrl || null,
          company_logo_public_id: newJob.logoPublicId || null,
        });
        setJobs([created, ...jobs]);
        resetModalState();
        setSuccessMessage(`Campus drive for "${created.title}" at ${created.company} posted successfully!`);
      }
      setTimeout(() => setSuccessMessage(""), 4500);
    } catch (err) {
      setFormErrors({ submit: err.message || "Failed to save campus job drive." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (jobId) => {
    const currentJob = jobs.find((j) => j.id === jobId);
    if (!currentJob) return;
    const nextStatus = currentJob.status.toLowerCase() === "active" ? "Closed" : "Active";

    try {
      setErrorMessage("");
      const updated = await api.jobs.updateStatus(jobId, nextStatus);
      setJobs((prevJobs) =>
        prevJobs.map((j) => (j.id === jobId ? { ...j, status: updated.status } : j))
      );
      setSuccessMessage(`Drive "${currentJob.title}" status changed to ${updated.status}.`);
      setTimeout(() => setSuccessMessage(""), 3500);
    } catch (err) {
      setErrorMessage(err.message || "Failed to update job drive status. Please verify permissions.");
      setTimeout(() => setErrorMessage(""), 5000);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "Active":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Reviewing":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "Closed":
        return "bg-slate-100 text-slate-600 border-slate-300";
      default:
        return "bg-[#FBB72E]/15 text-[#181818] border-[#FBB72E]/40";
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#011940]/10 border border-[#011940]/20 text-[#011940] text-xs font-semibold mb-2">
            <Briefcase className="w-3.5 h-3.5 text-[#FBB72E]" />
            <span>Corporate Recruitment Drives & Vacancies</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#011940]">
            Campus Job Management
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Configure campus placement drives, set eligibility parameters, review applicant counts, and track drive statuses.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="primary" icon={PlusCircle} onClick={() => setIsModalOpen(true)}>
            Post New Job Drive
          </Button>
        </div>
      </div>

      {/* Success Notification Banner */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between shadow-sm animate-in fade-in duration-300">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="font-semibold">{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            className="text-emerald-600 hover:text-emerald-800 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Error Notification Banner */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between shadow-sm animate-in fade-in duration-300">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span className="font-semibold">{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage("")}
            className="text-rose-600 hover:text-rose-800 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Quick Drive Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm">
          <span className="text-xs text-[#64748B] block font-medium">Total Drives</span>
          <span className="text-2xl font-bold text-[#011940]">{jobs.length}</span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm">
          <span className="text-xs text-[#64748B] block font-medium">Active Drives</span>
          <span className="text-2xl font-bold text-emerald-700">
            {jobs.filter((j) => j.status === "Active").length}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm">
          <span className="text-xs text-[#64748B] block font-medium">Under Review</span>
          <span className="text-2xl font-bold text-amber-600">
            {jobs.filter((j) => j.status === "Reviewing").length}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm">
          <span className="text-xs text-[#64748B] block font-medium">Total Applicants</span>
          <span className="text-2xl font-bold text-[#181818]">
            {jobs.reduce((acc, curr) => acc + (curr.applicantsCount || 0), 0)}
          </span>
        </div>
      </div>

      {/* Controls & Filter Bar */}
      <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search title, company, location, or skill..."
              className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-[#181818] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#011940]"
            />
          </div>

          {/* Right Filters & View Toggle */}
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-between md:justify-end">
            {/* Status Filter */}
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-[#64748B]" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#181818] font-semibold focus:outline-none focus:ring-2 focus:ring-[#011940]"
              >
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {s === "All" ? "All Statuses" : s}
                  </option>
                ))}
              </select>
            </div>

            {/* Category Filter */}
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#181818] font-semibold focus:outline-none focus:ring-2 focus:ring-[#011940]"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "All" ? "All Categories" : cat}
                </option>
              ))}
            </select>

            {/* View Mode Toggle: Table / Grid */}
            <div className="flex items-center bg-[#F5F7FB] p-1 rounded-xl border border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`p-1.5 rounded-lg text-xs transition-colors ${
                  viewMode === "table"
                    ? "bg-[#011940] text-white shadow-sm"
                    : "text-[#64748B] hover:text-[#181818]"
                }`}
                title="Table View"
              >
                <LayoutList className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-lg text-xs transition-colors ${
                  viewMode === "grid"
                    ? "bg-[#011940] text-white shadow-sm"
                    : "text-[#64748B] hover:text-[#181818]"
                }`}
                title="Card Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Category Pill Filters (Fast Click) */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E2E8F0]">
          <span className="text-xs text-[#64748B] font-semibold mr-1">Categories:</span>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCategory(cat)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                filterCategory === cat
                  ? "bg-[#011940] text-white shadow-sm"
                  : "bg-[#F5F7FB] text-[#64748B] hover:text-[#011940] hover:bg-slate-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Result Count */}
      <div className="flex items-center justify-between text-xs text-[#64748B] px-1">
        <span>
          Showing <strong className="text-[#011940]">{filteredJobs.length}</strong> of {jobs.length} campus recruitment drives
        </span>
        {(searchTerm || filterCategory !== "All" || filterStatus !== "All") && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              setFilterCategory("All");
              setFilterStatus("All");
            }}
            className="text-[#011940] font-bold hover:underline"
          >
            Clear all filters
          </button>
        )}
      </div>

      {/* Table View (Primary requested view) */}
      {viewMode === "table" ? (
        <div className="rounded-3xl bg-white border border-[#E2E8F0] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#011940] text-white text-xs font-semibold tracking-wider">
                  <th className="py-4 px-6">Job Title & Company</th>
                  <th className="py-4 px-6">Location & Type</th>
                  <th className="py-4 px-6">Package (CTC)</th>
                  <th className="py-4 px-6">Required Skills</th>
                  <th className="py-4 px-6">Eligibility & Applied</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-xs">
                {isLoadingJobs ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-[#64748B]">
                      <RefreshCw className="w-8 h-8 text-[#011940] animate-spin mx-auto mb-2" />
                      <p className="text-sm font-semibold text-[#181818]">Loading campus recruitment drives...</p>
                    </td>
                  </tr>
                ) : filteredJobs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-[#64748B]">
                      <Briefcase className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-[#181818]">No recruitment drives match your filter.</p>
                      <p className="text-xs mt-1">Try resetting search keywords or changing category filters.</p>
                    </td>
                  </tr>
                ) : (
                  filteredJobs.map((job) => (
                    <tr
                      key={job.id}
                      className="hover:bg-[#F5F7FB] transition-colors group"
                    >
                      {/* Job Title & Company */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <img
                            src={job.logo}
                            alt={job.company}
                            className="w-10 h-10 rounded-xl object-cover ring-1 ring-[#E2E8F0] shrink-0"
                          />
                          <div>
                            <span className="font-bold text-[#181818] block group-hover:text-[#011940]">
                              {job.title}
                            </span>
                            <span className="text-[11px] text-[#64748B] font-medium block">
                              {job.company} • <span className="text-[#011940]">{job.category}</span>
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Location & Type */}
                      <td className="py-4 px-6 text-[#181818]">
                        <div className="space-y-0.5">
                          <span className="flex items-center gap-1 font-medium text-[#181818]">
                            <MapPin className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                            {job.location}
                          </span>
                          <span className="text-[11px] text-[#64748B] block pl-4.5">
                            {job.type}
                          </span>
                        </div>
                      </td>

                      {/* Package (CTC) */}
                      <td className="py-4 px-6">
                        <span className="font-bold text-[#011940] text-sm block">
                          {job.salary}
                        </span>
                        <span className="text-[10px] text-[#64748B] flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3 text-[#64748B]" />
                          Due: {job.deadline}
                        </span>
                      </td>

                      {/* Required Skills */}
                      <td className="py-4 px-6 max-w-xs">
                        <div className="flex flex-wrap gap-1">
                          {job.skillsRequired.slice(0, 3).map((skill, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] px-2 py-0.5 rounded-md bg-[#F5F7FB] border border-[#E2E8F0] text-[#181818] font-medium"
                            >
                              {skill}
                            </span>
                          ))}
                          {job.skillsRequired.length > 3 && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white border border-[#E2E8F0] text-[#64748B] font-semibold">
                              +{job.skillsRequired.length - 3}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Eligibility & Applied */}
                      <td className="py-4 px-6">
                        <div className="space-y-0.5">
                          <span className="text-[#181818] font-semibold block">
                            Min CGPA: <strong className="text-[#011940]">{job.minCgpa}</strong>
                          </span>
                          <span className="text-[11px] text-[#64748B] block">
                            <strong className="text-[#181818]">{job.applicantsCount}</strong> Applied (
                            <strong className="text-emerald-700">{job.shortlistedCount}</strong> Shortlisted)
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-6">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(job.id)}
                          title={`Click to toggle drive status to ${job.status === "Active" ? "Closed" : "Active"}`}
                          className={`text-[10px] px-2.5 py-1 rounded-full font-bold border transition-all cursor-pointer ${getStatusBadge(
                            job.status
                          )}`}
                        >
                          {job.status}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(job)}
                            title="Edit drive details and company logo"
                            className="text-xs px-2.5 py-1.5 rounded-xl font-semibold border border-[#E2E8F0] bg-white text-[#011940] hover:bg-slate-100 transition-all cursor-pointer flex items-center gap-1"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(job.id)}
                            title={`Toggle drive to ${job.status === "Active" ? "Closed" : "Active"}`}
                            className={`text-xs px-2.5 py-1.5 rounded-xl font-semibold border transition-all cursor-pointer ${
                              job.status === "Active"
                                ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                            }`}
                          >
                            {job.status === "Active" ? "Close Drive" : "Activate Drive"}
                          </button>
                          <Link to={`/placement/rankings?job=${job.id}`}>
                            <Button variant="secondary" size="sm" icon={Users}>
                              Rankings
                            </Button>
                          </Link>
                          <Link to={`/placement/match-results?job=${job.id}`}>
                            <Button variant="outline" size="sm" icon={ExternalLink}>
                              AI Match
                            </Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Card Grid View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoadingJobs ? (
            <div className="col-span-full py-12 text-center text-[#64748B] bg-white rounded-3xl border border-[#E2E8F0]">
              <RefreshCw className="w-8 h-8 text-[#011940] animate-spin mx-auto mb-2" />
              <p className="text-sm font-semibold text-[#181818]">Loading campus recruitment drives...</p>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="col-span-full py-12 text-center text-[#64748B] bg-white rounded-3xl border border-[#E2E8F0]">
              <Briefcase className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-[#181818]">No recruitment drives match your filter.</p>
            </div>
          ) : (
            filteredJobs.map((job) => (
              <div
                key={job.id}
                className="p-6 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm hover:border-[#CBD5E1] transition-all flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={job.logo}
                        alt={job.company}
                        className="w-12 h-12 rounded-2xl object-cover ring-1 ring-[#E2E8F0]"
                      />
                      <div>
                        <h3 className="text-base font-bold text-[#181818]">{job.title}</h3>
                        <p className="text-xs text-[#64748B] font-medium">
                          {job.company} • <span className="text-[#011940] font-bold">{job.salary}</span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleStatus(job.id)}
                      title="Click to toggle status"
                      className={`text-[10px] px-2.5 py-1 rounded-full font-bold border cursor-pointer ${getStatusBadge(
                        job.status
                      )}`}
                    >
                      {job.status}
                    </button>
                  </div>

                  <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed">
                    {job.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {job.skillsRequired.map((skill, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] px-2 py-0.5 rounded bg-[#F5F7FB] text-[#181818] border border-[#E2E8F0] font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-[#64748B]">
                    <span>
                      <strong className="text-[#181818]">{job.applicantsCount}</strong> Applied
                    </span>
                    <span>•</span>
                    <span>
                      Min CGPA: <strong className="text-[#011940]">{job.minCgpa}</strong>
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(job)}
                      title="Edit drive details and logo"
                      className="text-xs px-2.5 py-1.5 rounded-xl font-semibold border border-[#E2E8F0] bg-white text-[#011940] hover:bg-slate-100 transition-all cursor-pointer flex items-center gap-1"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(job.id)}
                      title={`Toggle drive to ${job.status === "Active" ? "Closed" : "Active"}`}
                      className={`text-xs px-2.5 py-1.5 rounded-xl font-semibold border transition-all cursor-pointer ${
                        job.status === "Active"
                          ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                      }`}
                    >
                      {job.status === "Active" ? "Close Drive" : "Activate Drive"}
                    </button>
                    <Link to={`/placement/rankings?job=${job.id}`}>
                      <Button variant="secondary" size="sm" icon={Users}>
                        Rankings
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Create / Edit Job Drive Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#011940]/60 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-xl bg-white border border-[#E2E8F0] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 text-[#181818] my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#011940]/10 text-[#011940] text-[10px] font-bold mb-1">
                  <Sparkles className="w-3 h-3 text-[#FBB72E]" />
                  <span>{editingJobId ? "Drive Configuration" : "New Drive Setup"}</span>
                </div>
                <h3 className="text-lg font-bold text-[#011940]">
                  {editingJobId ? "Edit Campus Job Drive" : "Create New Campus Job Drive"}
                </h3>
              </div>
              <button
                type="button"
                onClick={resetModalState}
                className="text-[#64748B] hover:text-[#181818] p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOrUpdateJob} className="space-y-4" noValidate>
              {/* Company Logo Upload to Cloudinary */}
              <div className="p-4 rounded-2xl bg-[#F5F7FB] border border-[#E2E8F0] space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#011940] flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#011940]" />
                    <span>Company Logo / Brand Asset (Cloudinary)</span>
                  </label>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                    PNG, JPG, WebP, SVG &lt; 2MB
                  </span>
                </div>

                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleLogoSelected(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                />

                <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-[#E2E8F0]">
                  <div className="w-12 h-12 rounded-xl border border-[#CBD5E1] bg-[#F5F7FB] flex items-center justify-center overflow-hidden shrink-0">
                    {newJob.logoUrl ? (
                      <img
                        src={newJob.logoUrl}
                        alt="Company Logo Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-5 h-5 text-slate-400" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[#181818] truncate">
                      {newJob.logoUrl ? "Company Logo Uploaded" : "No custom logo (default icon will be used)"}
                    </p>
                    <p className="text-[10px] text-[#64748B]">
                      Stored in Cloudinary CDN for optimized high-DPI display.
                    </p>
                    {logoError && (
                      <p className="text-[11px] text-rose-600 mt-0.5 flex items-center gap-1 font-medium">
                        <AlertCircle className="w-3 h-3 shrink-0" />
                        {logoError}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      disabled={isUploadingLogo}
                      className="text-xs px-2.5 py-1.5 rounded-lg font-semibold bg-[#011940] text-white hover:bg-[#022868] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isUploadingLogo ? (
                        <span className="flex items-center gap-1">
                          <RefreshCw className="w-3 h-3 animate-spin" /> Uploading...
                        </span>
                      ) : newJob.logoUrl ? (
                        "Replace Logo"
                      ) : (
                        "Upload Logo"
                      )}
                    </button>
                    {newJob.logoUrl && (
                      <button
                        type="button"
                        onClick={handleRemoveLogo}
                        title="Remove custom logo"
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Optional JD PDF Upload Section (Preserved) */}
              <div className="p-4 rounded-2xl bg-[#F5F7FB] border border-[#E2E8F0] space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#011940] flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#011940]" />
                    <span>Upload Job Description (Optional)</span>
                  </label>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#011940]/10 text-[#011940] font-semibold">
                    PDF only
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handlePdfSelection(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                />

                {!selectedPdf ? (
                  /* Drag and Drop Zone */
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-5 text-center transition-all cursor-pointer group ${
                      isDraggingPdf
                        ? "border-[#011940] bg-[#011940]/10 ring-2 ring-[#011940]/20"
                        : "border-[#CBD5E1] bg-white hover:border-[#011940] hover:bg-slate-50/70"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#011940]/5 text-[#011940] flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                      <UploadCloud className="w-5 h-5 text-[#011940]" />
                    </div>
                    <p className="text-xs font-semibold text-[#181818]">
                      Drag and drop JD PDF here, or <span className="text-[#011940] underline">browse</span>
                    </p>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      Accepts single .pdf file (up to 10MB)
                    </p>
                  </div>
                ) : (
                  /* Selected File Display & Replace/Remove Actions */
                  <div className="p-3 bg-white border border-[#E2E8F0] rounded-xl flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#011940] truncate" title={selectedPdf.name}>
                          {selectedPdf.name}
                        </p>
                        <p className="text-[10px] text-[#64748B]">
                          {(selectedPdf.size / 1024).toFixed(1)} KB • PDF attached
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs px-2.5 py-1 rounded-lg font-semibold bg-[#F5F7FB] border border-[#E2E8F0] text-[#011940] hover:bg-slate-200 transition-colors cursor-pointer"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={handleRemovePdf}
                        title="Remove PDF"
                        className="p-1 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Validation Error Message */}
                {pdfError && (
                  <p className="text-[11px] text-rose-600 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {pdfError}
                  </p>
                )}

                {/* Extraction feedback or status */}
                {isExtractingPdf && (
                  <div className="p-2.5 rounded-xl bg-[#011940]/10 border border-[#011940]/20 text-[#011940] text-[11px] flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin shrink-0 text-[#011940]" />
                    <span className="font-semibold">Extracting job requirements, skills, and summary from JD PDF...</span>
                  </div>
                )}
                {pdfSuccess && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold">{pdfSuccess}</span>
                  </div>
                )}
                {!isExtractingPdf && !pdfSuccess && (
                  <div className="p-2.5 rounded-xl bg-[#F5F7FB] border border-[#E2E8F0] text-[#64748B] text-[11px] flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-[#FBB72E] shrink-0 mt-0.5" />
                    <span className="leading-snug">
                      AI Assist: Upload a Job Description PDF to automatically extract job title, company, skills, and summary.
                    </span>
                  </div>
                )}
              </div>

              {/* Row 1: Title and Company */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#181818] mb-1">
                    Job Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newJob.title}
                    onChange={(e) => {
                      setNewJob({ ...newJob, title: e.target.value });
                      if (formErrors.title) setFormErrors({ ...formErrors, title: null });
                    }}
                    placeholder="e.g. SDE-1 Backend"
                    className={`w-full bg-[#F5F7FB] border rounded-xl px-3 py-2 text-xs text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940] ${
                      formErrors.title ? "border-rose-400 bg-rose-50" : "border-[#E2E8F0]"
                    }`}
                  />
                  {formErrors.title && (
                    <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {formErrors.title}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#181818] mb-1">
                    Company Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newJob.company}
                    onChange={(e) => {
                      setNewJob({ ...newJob, company: e.target.value });
                      if (formErrors.company) setFormErrors({ ...formErrors, company: null });
                    }}
                    placeholder="e.g. NexusCloud Technologies"
                    className={`w-full bg-[#F5F7FB] border rounded-xl px-3 py-2 text-xs text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940] ${
                      formErrors.company ? "border-rose-400 bg-rose-50" : "border-[#E2E8F0]"
                    }`}
                  />
                  {formErrors.company && (
                    <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {formErrors.company}
                    </p>
                  )}
                </div>
              </div>

              {/* Row 2: Location and Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#181818] mb-1">
                    Location & Work Model <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newJob.location}
                    onChange={(e) => {
                      setNewJob({ ...newJob, location: e.target.value });
                      if (formErrors.location) setFormErrors({ ...formErrors, location: null });
                    }}
                    placeholder="e.g. Bengaluru, India (Hybrid)"
                    className={`w-full bg-[#F5F7FB] border rounded-xl px-3 py-2 text-xs text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940] ${
                      formErrors.location ? "border-rose-400 bg-rose-50" : "border-[#E2E8F0]"
                    }`}
                  />
                  {formErrors.location && (
                    <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {formErrors.location}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#181818] mb-1">Category</label>
                  <select
                    value={newJob.category}
                    onChange={(e) => setNewJob({ ...newJob, category: e.target.value })}
                    className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940]"
                  >
                    {categories.filter((c) => c !== "All").map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 3: Salary, Min CGPA, and Deadline */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#181818] mb-1">
                    Package (CTC) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newJob.salary}
                    onChange={(e) => {
                      setNewJob({ ...newJob, salary: e.target.value });
                      if (formErrors.salary) setFormErrors({ ...formErrors, salary: null });
                    }}
                    placeholder="e.g. ₹18 - ₹24 LPA"
                    className={`w-full bg-[#F5F7FB] border rounded-xl px-3 py-2 text-xs text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940] ${
                      formErrors.salary ? "border-rose-400 bg-rose-50" : "border-[#E2E8F0]"
                    }`}
                  />
                  {formErrors.salary && (
                    <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {formErrors.salary}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#181818] mb-1">
                    Min CGPA <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    value={newJob.minCgpa}
                    onChange={(e) => {
                      setNewJob({ ...newJob, minCgpa: e.target.value });
                      if (formErrors.minCgpa) setFormErrors({ ...formErrors, minCgpa: null });
                    }}
                    placeholder="7.5"
                    className={`w-full bg-[#F5F7FB] border rounded-xl px-3 py-2 text-xs text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940] ${
                      formErrors.minCgpa ? "border-rose-400 bg-rose-50" : "border-[#E2E8F0]"
                    }`}
                  />
                  {formErrors.minCgpa && (
                    <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {formErrors.minCgpa}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#181818] mb-1">
                    Deadline <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={newJob.deadline}
                    onChange={(e) => {
                      setNewJob({ ...newJob, deadline: e.target.value });
                      if (formErrors.deadline) setFormErrors({ ...formErrors, deadline: null });
                    }}
                    className={`w-full bg-[#F5F7FB] border rounded-xl px-3 py-2 text-xs text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940] ${
                      formErrors.deadline ? "border-rose-400 bg-rose-50" : "border-[#E2E8F0]"
                    }`}
                  />
                  {formErrors.deadline && (
                    <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {formErrors.deadline}
                    </p>
                  )}
                </div>
              </div>

              {/* Row 4: Required Skills */}
              <div>
                <label className="block text-xs font-semibold text-[#181818] mb-1">
                  Required Skills (Comma separated) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={newJob.skillsRequired}
                  onChange={(e) => {
                    setNewJob({ ...newJob, skillsRequired: e.target.value });
                    if (formErrors.skillsRequired) setFormErrors({ ...formErrors, skillsRequired: null });
                  }}
                  placeholder="e.g. React, FastAPI, Python, PostgreSQL, Docker"
                  className={`w-full bg-[#F5F7FB] border rounded-xl px-3 py-2 text-xs text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940] ${
                    formErrors.skillsRequired ? "border-rose-400 bg-rose-50" : "border-[#E2E8F0]"
                  }`}
                />
                {formErrors.skillsRequired && (
                  <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {formErrors.skillsRequired}
                  </p>
                )}
              </div>

              {/* Row 5: Role Description */}
              <div>
                <label className="block text-xs font-semibold text-[#181818] mb-1">
                  Job Description & Responsibilities
                </label>
                <textarea
                  rows={3}
                  value={newJob.description}
                  onChange={(e) => setNewJob({ ...newJob, description: e.target.value })}
                  placeholder="Outline key campus recruitment drive expectations and role responsibilities..."
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl p-3 text-xs text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940]"
                />
              </div>

              {/* Form Submission Error */}
              {formErrors.submit && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formErrors.submit}</span>
                </div>
              )}

              {/* Form Action Buttons */}
              <div className="pt-3 border-t border-[#E2E8F0] flex justify-end gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetModalState}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  icon={isSubmitting ? RefreshCw : editingJobId ? Edit2 : PlusCircle}
                  disabled={isSubmitting}
                  className={isSubmitting ? "opacity-75 cursor-not-allowed" : ""}
                >
                  {isSubmitting ? "Saving..." : editingJobId ? "Save Drive Changes" : "Publish Campus Drive"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default JobManagement;

