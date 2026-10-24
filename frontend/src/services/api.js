import {
  mockCurrentUser,
  mockOfficerUser,
  mockJobs,
  mockCandidates,
  mockSkillGap,
  mockRoadmap,
  mockInterviewQuestions,
  mockPlacementStats,
  mockMatchReport,
} from '../data/mockData.js';

function resolveApiBaseUrl() {
  const envUrl = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) || '';
  if (!envUrl) {
    return 'http://127.0.0.1:8000/api/v1';
  }
  let cleanUrl = envUrl.trim().replace(/\/+$/, '');
  if (!cleanUrl.endsWith('/api/v1')) {
    cleanUrl = `${cleanUrl}/api/v1`;
  }
  return cleanUrl;
}

const API_BASE_URL = resolveApiBaseUrl();

// Helper for standardized async simulation
const simulateDelay = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

export function getAuthToken() {
  if (typeof localStorage === 'undefined') return null;
  return (
    localStorage.getItem('hirenza_auth_token') ||
    localStorage.getItem('placera_auth_token') ||
    localStorage.getItem('sb_auth_token')
  );
}

export function setAuthSession(token, user) {
  const userRole = normalizeRole(user.role);
  localStorage.setItem('hirenza_auth_token', token);
  localStorage.setItem('hirenza_user_role', userRole);
  localStorage.setItem('hirenza_user', JSON.stringify(user));

  // Backwards compatibility
  localStorage.setItem('placera_auth_token', token);
  localStorage.setItem('placera_user_role', userRole);
  localStorage.setItem('placera_user', JSON.stringify(user));
  localStorage.setItem('sb_auth_token', token);
  localStorage.setItem('sb_user_role', userRole);
  localStorage.setItem('sb_user', JSON.stringify(user));

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('hirenza_auth_change'));
    window.dispatchEvent(new Event('placera_auth_change'));
  }
}

export function clearAuthSession() {
  localStorage.removeItem('hirenza_auth_token');
  localStorage.removeItem('hirenza_user_role');
  localStorage.removeItem('hirenza_user');
  localStorage.removeItem('placera_auth_token');
  localStorage.removeItem('placera_user_role');
  localStorage.removeItem('placera_user');
  localStorage.removeItem('sb_auth_token');
  localStorage.removeItem('sb_user_role');
  localStorage.removeItem('sb_user');

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('hirenza_auth_change'));
    window.dispatchEvent(new Event('placera_auth_change'));
  }
}

// Generic fetch wrapper with fallback to mock data
async function request(endpoint, options = {}) {
  try {
    const token = getAuthToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    };

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      let errorMsg = `API error: ${response.status} ${response.statusText}`;
      try {
        const errorData = await response.json();
        if (errorData && errorData.detail) {
          errorMsg = typeof errorData.detail === 'string'
            ? errorData.detail
            : (errorData.detail[0]?.msg || JSON.stringify(errorData.detail));
        }
      } catch {
        // use fallback errorMsg
      }
      throw new Error(errorMsg);
    }

    return await response.json();
  } catch (error) {
    if (options.throwOnError) {
      throw error;
    }
    console.warn(`Backend endpoint ${endpoint} unavailable, falling back to mock fixtures. (${error.message})`);
    return null;
  }
}

/**
 * Normalizes any role input (including legacy frontend 'placement' alias)
 * to the canonical database role: 'student' or 'placement_officer'.
 */
export function normalizeRole(role) {
  if (!role) return 'student';
  const r = String(role).trim().toLowerCase();
  if (r === 'placement' || r === 'placement_officer' || r === 'officer') {
    return 'placement_officer';
  }
  return 'student';
}

/**
 * Convenience helper to verify if a role corresponds to a placement officer.
 */
export function isPlacementRole(role) {
  return normalizeRole(role) === 'placement_officer';
}

export const api = {
  // Authentication services
  auth: {
    async login({ email, password, role = 'student' }) {
      const normalizedRole = normalizeRole(role);
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: (email || '').trim(),
          password: password || '',
          role: normalizedRole,
        }),
      });

      if (!res.ok) {
        let errorMsg = 'Invalid email or password';
        try {
          const errData = await res.json();
          if (errData && errData.detail) {
            errorMsg = typeof errData.detail === 'string'
              ? errData.detail
              : (errData.detail[0]?.msg || JSON.stringify(errData.detail));
          }
        } catch {
          // fallback
        }
        throw new Error(errorMsg);
      }

      const data = await res.json();
      const token = data.access_token;
      const user = data.user;

      setAuthSession(token, user);
      return { token, user };
    },

    async register(formData) {
      const normalizedRole = normalizeRole(formData.role || 'student');
      const payload = {
        name: (formData.name || '').trim(),
        email: (formData.email || '').trim(),
        password: formData.password || '',
        role: normalizedRole,
        admission_number: (formData.admission_number || formData.admissionNumber || '').trim().toUpperCase() || undefined,
        college: formData.college || 'Engineering College',
        department: formData.department || 'Computer Science & Engineering',
        graduationYear: formData.graduationYear ? parseInt(formData.graduationYear, 10) : 2026,
      };

      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        let errorMsg = 'Registration failed. Please try again.';
        try {
          const errData = await res.json();
          if (errData && errData.detail) {
            errorMsg = typeof errData.detail === 'string'
              ? errData.detail
              : (errData.detail[0]?.msg || JSON.stringify(errData.detail));
          }
        } catch {
          // fallback
        }
        throw new Error(errorMsg);
      }

      const data = await res.json();
      const token = data.access_token;
      const user = data.user;

      setAuthSession(token, user);
      return { token, user };
    },

    async fetchMe() {
      const token = getAuthToken();
      if (!token) return null;

      try {
        const res = await fetch(`${API_BASE_URL}/auth/me`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
        if (!res.ok) {
          if (res.status === 401) {
            this.logout();
          }
          return null;
        }
        const user = await res.json();
        const userRole = normalizeRole(user.role);
        localStorage.setItem('hirenza_user', JSON.stringify(user));
        localStorage.setItem('hirenza_user_role', userRole);
        localStorage.setItem('placera_user', JSON.stringify(user));
        localStorage.setItem('placera_user_role', userRole);
        localStorage.setItem('sb_user', JSON.stringify(user));
        localStorage.setItem('sb_user_role', userRole);
        return user;
      } catch {
        return null;
      }
    },

    async googleLogin(idToken, admissionNumber = null) {
      const body = { id_token: idToken };
      if (admissionNumber && typeof admissionNumber === 'string') {
        body.admission_number = admissionNumber.trim().toUpperCase();
      }
      const res = await fetch(`${API_BASE_URL}/auth/google`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        let errorMsg = 'Google authentication failed';
        try {
          const errData = await res.json();
          if (errData && errData.detail) {
            errorMsg = typeof errData.detail === 'string'
              ? errData.detail
              : (errData.detail[0]?.msg || JSON.stringify(errData.detail));
          }
        } catch {
          // fallback
        }
        throw new Error(errorMsg);
      }

      const data = await res.json();
      const token = data.access_token;
      const user = data.user;

      setAuthSession(token, user);
      return { token, user };
    },

    async forgotPassword({ email }) {
      const res = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: (email || '').trim() }),
      });

      if (!res.ok) {
        let errorMsg = 'Failed to submit password recovery request.';
        try {
          const errData = await res.json();
          if (errData && errData.detail) {
            errorMsg = typeof errData.detail === 'string'
              ? errData.detail
              : (errData.detail[0]?.msg || JSON.stringify(errData.detail));
          }
        } catch {
          // fallback
        }
        throw new Error(errorMsg);
      }

      return await res.json();
    },

    async verifyResetToken(token) {
      const res = await fetch(`${API_BASE_URL}/auth/verify-reset-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token: (token || '').trim() }),
      });

      if (!res.ok) {
        let errorMsg = 'Password reset link is invalid or has expired.';
        try {
          const errData = await res.json();
          if (errData && errData.detail) {
            errorMsg = typeof errData.detail === 'string'
              ? errData.detail
              : (errData.detail[0]?.msg || JSON.stringify(errData.detail));
          }
        } catch {
          // fallback
        }
        throw new Error(errorMsg);
      }

      return await res.json();
    },

    async resetPassword({ token, new_password }) {
      const res = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token: (token || '').trim(), new_password }),
      });

      if (!res.ok) {
        let errorMsg = 'Password reset failed.';
        try {
          const errData = await res.json();
          if (errData && errData.detail) {
            errorMsg = typeof errData.detail === 'string'
              ? errData.detail
              : (errData.detail[0]?.msg || JSON.stringify(errData.detail));
          }
        } catch {
          // fallback
        }
        throw new Error(errorMsg);
      }

      return await res.json();
    },

    isAuthenticated() {
      return Boolean(getAuthToken());
    },

    getCurrentUser() {
      if (!this.isAuthenticated()) {
        return null;
      }
      const role = this.getRole();
      const stored =
        localStorage.getItem('hirenza_user') ||
        localStorage.getItem('placera_user') ||
        localStorage.getItem('sb_user');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed && normalizeRole(parsed.role) === role) {
            return { ...parsed, role };
          }
        } catch {
          // ignore json parse error
        }
      }
      return isPlacementRole(role)
        ? { ...mockOfficerUser, role: 'placement_officer' }
        : { ...mockCurrentUser, role: 'student' };
    },

    getRole() {
      const raw =
        localStorage.getItem('hirenza_user_role') ||
        localStorage.getItem('placera_user_role') ||
        localStorage.getItem('sb_user_role') ||
        'student';
      return normalizeRole(raw);
    },

    logout() {
      clearAuthSession();
    },
  },

  // Student services
  students: {
    async getProfile() {
      const live = await request('/students/me');
      if (live) return live;
      await simulateDelay(250);
      return mockCurrentUser;
    },

    async uploadResume(file) {
      const token = getAuthToken();
      const formData = new FormData();
      formData.append('file', file);

      try {
        const res = await fetch(`${API_BASE_URL}/resumes/upload`, {
          method: 'POST',
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: formData,
        });

        if (!res.ok) {
          let errorMsg = 'Failed to upload and parse resume.';
          try {
            const errData = await res.json();
            if (errData && errData.detail) {
              errorMsg = typeof errData.detail === 'string'
                ? errData.detail
                : (errData.detail[0]?.msg || JSON.stringify(errData.detail));
            }
          } catch {
            // fallback
          }
          throw new Error(errorMsg);
        }

        const data = await res.json();
        const r = data.resume;
        return {
          success: true,
          fileName: r.file_name,
          parsedSkills: r.extracted_skills || [],
          atsScore: r.ats_score,
          cgpaDetected: r.detected_cgpa ? `${r.detected_cgpa} / 10.0` : null,
          educationDetected: r.detected_education || 'Engineering Degree',
          experienceSummary: r.experience_summary || 'Extracted technical background and academic profile.',
          uploadDate: new Date(r.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
          resumeId: r.id,
        };
      } catch (err) {
        console.warn('Real resume upload endpoint failed or offline, falling back:', err.message);
        throw err;
      }
    },

    async getMyResumes() {
      return await request('/resumes/my');
    },

    async activateResume(resumeId) {
      return await request(`/resumes/${resumeId}/activate`, {
        method: 'POST',
      });
    },

    async getResumeDownloadUrl(resumeId) {
      return await request(`/resumes/${resumeId}/download`);
    },

    async deleteResume(resumeId) {
      return await request(`/resumes/${resumeId}`, {
        method: 'DELETE',
      });
    },

    async getSkillGap(roleTarget) {
      const live = await request(`/students/skill-gap?target=${encodeURIComponent(roleTarget || '')}`);
      if (live) return live;
      await simulateDelay(350);
      return mockSkillGap;
    },

    async getRoadmap() {
      try {
        const live = await request('/student-progress/roadmap');
        if (live && Array.isArray(live) && live.length > 0) {
          return live.map((phase) => {
            const topics = (phase.topics || []).map((t) => ({
              id: t.id,
              title: t.title,
              completed: Boolean(t.is_completed ?? t.completed),
            }));
            const completedCount = topics.filter((t) => t.completed).length;
            const progress =
              phase.completion_percentage !== undefined
                ? Math.round(phase.completion_percentage)
                : topics.length > 0
                ? Math.round((completedCount / topics.length) * 100)
                : 0;
            return {
              id: phase.id,
              phaseNumber: phase.phase_number ?? phase.phaseNumber ?? 1,
              title: phase.title,
              duration: phase.duration,
              description: phase.description,
              progress,
              status: progress === 100 ? "Completed" : progress > 0 ? "In Progress" : "Upcoming",
              topics,
            };
          });
        }
      } catch (err) {
        console.warn("Failed to fetch live roadmap from backend, falling back to mock:", err);
      }
      return mockRoadmap;
    },

    async toggleTopicProgress(topicId, isCompleted) {
      return await request(`/student-progress/roadmap/topics/${topicId}/toggle`, {
        method: 'POST',
        body: JSON.stringify({ is_completed: isCompleted }),
      });
    },

    async getReadiness() {
      return await request('/student-progress/readiness');
    },
  },

  // Job management services
  jobs: {
    async getAll(params = {}, options = {}) {
      const query = new URLSearchParams();
      if (params.category && params.category !== 'All') query.append('category', params.category);
      if (params.status && params.status !== 'All') query.append('status', params.status);
      if (params.search) query.append('search', params.search);
      const qs = query.toString() ? `?${query.toString()}` : '';

      const live = await request(`/jobs${qs}`, options);
      if (live && Array.isArray(live)) {
        return live.map((j) => ({
          ...j,
          salary: j.salary_range || j.salary,
          salaryRange: j.salary_range || j.salary,
          skillsRequired: j.skills_required || j.skills || [],
          applicantsCount: j.applicants_count ?? j.applicants ?? 0,
          shortlistedCount: j.shortlistedCount ?? Math.floor((j.applicants_count || 0) * 0.3),
          minCgpa: j.min_cgpa ?? 7.0,
          type: j.employment_type || j.type || 'Full-Time',
          logo: j.company_logo_url || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=80&auto=format&fit=crop&q=80",
        }));
      }
      if (options.throwOnError) {
        throw new Error('Failed to load campus placement drives');
      }
      await simulateDelay(300);
      return mockJobs;
    },

    async getById(id) {
      const live = await request(`/jobs/${id}`);
      if (live && live.id) {
        return {
          ...live,
          salary: live.salary_range || live.salary,
          skillsRequired: live.skills_required || live.skills || [],
          applicantsCount: live.applicants_count ?? live.applicants ?? 0,
          minCgpa: live.min_cgpa ?? 7.0,
          type: live.employment_type || live.type || 'Full-Time',
          logo: live.company_logo_url || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=80&auto=format&fit=crop&q=80",
        };
      }
      await simulateDelay(200);
      return mockJobs.find((j) => j.id === id) || mockJobs[0];
    },

    async uploadLogo(file, oldPublicId = null) {
      const token = getAuthToken();
      const formData = new FormData();
      formData.append('file', file);
      const qs = oldPublicId ? `?old_public_id=${encodeURIComponent(oldPublicId)}` : '';

      const res = await fetch(`${API_BASE_URL}/jobs/upload-logo${qs}`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });

      if (!res.ok) {
        let errorMsg = 'Failed to upload company logo.';
        try {
          const errData = await res.json();
          if (errData && errData.detail) {
            errorMsg = typeof errData.detail === 'string'
              ? errData.detail
              : (errData.detail[0]?.msg || JSON.stringify(errData.detail));
          }
        } catch {
          // fallback
        }
        throw new Error(errorMsg);
      }

      return await res.json();
    },

    async create(newJob) {
      const token = getAuthToken();
      const payload = {
        title: (newJob.title || '').trim(),
        company: (newJob.company || '').trim(),
        company_logo_url: newJob.company_logo_url || newJob.logo || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=80&auto=format&fit=crop&q=80",
        company_logo_public_id: newJob.company_logo_public_id || newJob.logoPublicId || null,
        location: (newJob.location || 'Bengaluru, India').trim(),
        employment_type: newJob.type || newJob.employment_type || 'Full-Time',
        category: newJob.category || 'Software Development',
        salary_range: (newJob.salary || newJob.salary_range || '₹12 - ₹18 LPA').trim(),
        min_cgpa: parseFloat(newJob.minCgpa ?? newJob.min_cgpa ?? 7.0) || 7.0,
        deadline: newJob.deadline || '2026-12-31',
        skills_required: Array.isArray(newJob.skillsRequired)
          ? newJob.skillsRequired
          : (newJob.skillsRequired || '').split(',').map((s) => s.trim()).filter(Boolean),
        description: (newJob.description || 'Campus recruitment drive open for eligible students.').trim(),
      };

      const res = await fetch(`${API_BASE_URL}/jobs/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        let errorMsg = 'Failed to create campus job drive.';
        try {
          const errData = await res.json();
          if (errData && errData.detail) {
            errorMsg = typeof errData.detail === 'string'
              ? errData.detail
              : (errData.detail[0]?.msg || JSON.stringify(errData.detail));
          }
        } catch {
          // fallback
        }
        throw new Error(errorMsg);
      }

      const saved = await res.json();
      return {
        ...saved,
        salary: saved.salary_range,
        skillsRequired: saved.skills_required,
        applicantsCount: saved.applicants_count,
        minCgpa: saved.min_cgpa,
        type: saved.employment_type,
        logo: saved.company_logo_url,
      };
    },

    async update(jobId, updatedJob) {
      const token = getAuthToken();
      const payload = {
        title: updatedJob.title !== undefined ? updatedJob.title.trim() : undefined,
        company: updatedJob.company !== undefined ? updatedJob.company.trim() : undefined,
        company_logo_url: updatedJob.company_logo_url || updatedJob.logo,
        company_logo_public_id: updatedJob.company_logo_public_id !== undefined ? updatedJob.company_logo_public_id : (updatedJob.logoPublicId !== undefined ? updatedJob.logoPublicId : undefined),
        location: updatedJob.location !== undefined ? updatedJob.location.trim() : undefined,
        employment_type: updatedJob.type || updatedJob.employment_type,
        category: updatedJob.category,
        salary_range: updatedJob.salary !== undefined ? updatedJob.salary.trim() : (updatedJob.salary_range !== undefined ? updatedJob.salary_range.trim() : undefined),
        min_cgpa: updatedJob.minCgpa !== undefined ? (parseFloat(updatedJob.minCgpa) || 7.0) : (updatedJob.min_cgpa !== undefined ? (parseFloat(updatedJob.min_cgpa) || 7.0) : undefined),
        deadline: updatedJob.deadline,
        skills_required: Array.isArray(updatedJob.skillsRequired)
          ? updatedJob.skillsRequired
          : (updatedJob.skillsRequired ? updatedJob.skillsRequired.split(',').map((s) => s.trim()).filter(Boolean) : undefined),
        description: updatedJob.description !== undefined ? updatedJob.description.trim() : undefined,
      };

      const res = await fetch(`${API_BASE_URL}/jobs/${jobId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        let errorMsg = 'Failed to update campus job drive.';
        try {
          const errData = await res.json();
          if (errData && errData.detail) {
            errorMsg = typeof errData.detail === 'string'
              ? errData.detail
              : (errData.detail[0]?.msg || JSON.stringify(errData.detail));
          }
        } catch {
          // fallback
        }
        throw new Error(errorMsg);
      }

      const saved = await res.json();
      return {
        ...saved,
        salary: saved.salary_range,
        skillsRequired: saved.skills_required,
        applicantsCount: saved.applicants_count,
        minCgpa: saved.min_cgpa,
        type: saved.employment_type,
        logo: saved.company_logo_url,
      };
    },

    async updateStatus(jobId, nextStatus) {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE_URL}/jobs/${jobId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: nextStatus.toUpperCase() }),
      });

      if (!res.ok) {
        let errorMsg = 'Failed to update job status.';
        try {
          const errData = await res.json();
          if (errData?.detail) {
            errorMsg = typeof errData.detail === 'string' ? errData.detail : JSON.stringify(errData.detail);
          }
        } catch {
          // fallback
        }
        throw new Error(errorMsg);
      }

      const updated = await res.json();
      return {
        ...updated,
        salary: updated.salary_range,
        skillsRequired: updated.skills_required,
        applicantsCount: updated.applicants_count,
        status: updated.status.charAt(0).toUpperCase() + updated.status.slice(1).toLowerCase(),
      };
    },

    async extractJd(file) {
      const token = getAuthToken();
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`${API_BASE_URL}/jobs/extract-jd`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });

      if (!res.ok) {
        throw new Error('Failed to extract text from JD PDF.');
      }
      return await res.json();
    },
  },

  // Student application submission & review
  applications: {
    async apply(jobId, resumeId = null) {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE_URL}/applications/apply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          job_id: jobId,
          resume_id: resumeId || null,
        }),
      });

      if (!res.ok) {
        let errorMsg = 'Failed to submit application.';
        try {
          const errData = await res.json();
          if (errData && errData.detail) {
            errorMsg = typeof errData.detail === 'string'
              ? errData.detail
              : (errData.detail[0]?.msg || JSON.stringify(errData.detail));
          }
        } catch {
          // fallback
        }
        throw new Error(errorMsg);
      }

      return await res.json();
    },

    async getMyApplications() {
      return await request('/applications/my');
    },

    async getJobApplications(jobId) {
      return await request(`/applications/job/${jobId}`);
    },
  },

  // Candidate rankings for placement cell
  candidates: {
    async getRankings(jobId = null, options = {}) {
      const query = (jobId && jobId !== 'all') ? `?job_id=${encodeURIComponent(jobId)}` : '';
      try {
        return await request(`/candidates/rankings${query}`, { throwOnError: true, ...options });
      } catch (err) {
        if (options.useFallback) {
          await simulateDelay(300);
          return mockCandidates;
        }
        throw err;
      }
    },

    async updateStatus(applicationId, newStatus, officerNotes = null) {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE_URL}/applications/${applicationId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          status: newStatus,
          officer_notes: officerNotes,
        }),
      });

      if (!res.ok) {
        let errorMsg = `Failed to update application status (${res.status} ${res.statusText})`;
        try {
          const errData = await res.json();
          if (errData && errData.detail) {
            errorMsg = typeof errData.detail === 'string'
              ? errData.detail
              : (errData.detail[0]?.msg || JSON.stringify(errData.detail));
          }
        } catch {
          // fallback
        }
        throw new Error(errorMsg);
      }

      return await res.json();
    },
  },

  // Matching & AI Analysis
  matching: {
    async getMatchReport(jobId = 'job_01', candidateId = null, options = {}) {
      const opts = (candidateId && typeof candidateId === 'object') ? candidateId : options;
      const url = `/matching/report/${jobId}`;
      const live = await request(url, opts);
      if (live) {
        return {
          id: live.id,
          jobId: live.job_id || jobId,
          candidateId: live.student_id || live.candidate_id,
          candidateName: live.candidate_name,
          resumeId: live.resume_id,
          matchScore: Number(live.overall_match_score ?? 0),
          overallMatchScore: Number(live.overall_match_score ?? 0),
          breakdown: {
            skillsMatch: Number(live.skills_match ?? 0),
            experienceFit: Number(live.experience_fit ?? 0),
            educationCgpa: Number(live.academic_fit ?? 0),
            academicFit: Number(live.academic_fit ?? 0),
            cultureAlignment: Number(live.culture_fit ?? 0),
            cultureFit: Number(live.culture_fit ?? 0),
          },
          matchingKeywords: Array.isArray(live.matching_keywords) ? live.matching_keywords : [],
          missingKeywords: Array.isArray(live.missing_keywords) ? live.missing_keywords : [],
          aiAnalysis: live.ai_analysis || '',
          evaluationVersion: live.evaluation_version || 1,
          isLatest: live.is_latest,
          createdAt: live.created_at,
          rawReport: live,
        };
      }
      if (opts.throwOnError) {
        throw new Error('Failed to load match report');
      }
      await simulateDelay(350);

      const job = mockJobs.find((j) => j.id === jobId) || mockJobs[0];

      if (job.id === 'job_02') {
        return {
          jobId: job.id,
          jobTitle: job.title,
          company: job.company,
          candidateName: mockCurrentUser.name,
          matchScore: job.matchScore || 89,
          breakdown: {
            skillsMatch: 86,
            experienceFit: 88,
            educationCgpa: 94,
            cultureAlignment: 90,
          },
          matchingKeywords: [
            'Python', 'FastAPI', 'REST APIs', 'PostgreSQL', 'Git', 'Data Structures', 'Docker'
          ],
          missingKeywords: [
            'PyTorch', 'LangChain', 'Vector DBs (Chroma/Pinecone)', 'Transformers'
          ],
          aiAnalysis: `${mockCurrentUser.name} demonstrates a robust engineering foundation (89% match) with strong Python and FastAPI microservices experience. Upskilling in deep learning pipelines (PyTorch) and vector indexing (Chroma/Pinecone) will elevate candidate readiness to top-tier percentile for NeuralMatrix Labs.`,
        };
      }

      if (job.id === 'job_03') {
        return {
          jobId: job.id,
          jobTitle: job.title,
          company: job.company,
          candidateName: mockCurrentUser.name,
          matchScore: job.matchScore || 91,
          breakdown: {
            skillsMatch: 92,
            experienceFit: 90,
            educationCgpa: 94,
            cultureAlignment: 89,
          },
          matchingKeywords: [
            'React', 'JavaScript', 'PostgreSQL', 'Git', 'REST APIs', 'Tailwind CSS'
          ],
          missingKeywords: [
            'TypeScript', 'Node.js', 'Redis Caching', 'AWS Cloud'
          ],
          aiAnalysis: `High immediate compatibility (91% match) for PulsePay Financial's growth team. Candidate showcases proven frontend architecture with modern React. Minor ramp-up in Redis distributed caching and AWS deployment pipelines will ensure rapid time-to-productivity in sprint cycles.`,
        };
      }

      return {
        ...mockMatchReport,
        jobId: job.id,
        jobTitle: job.title,
        company: job.company,
        candidateName: mockCurrentUser.name,
      };
    },
  },

  // Interview preparation
  interviews: {
    async getQuestions(category = 'all') {
      const live = await request(`/interviews/questions?category=${category}`);
      if (live) return live;
      await simulateDelay(300);
      if (category === 'all') return mockInterviewQuestions;
      return mockInterviewQuestions.filter((q) => q.category.toLowerCase().includes(category.toLowerCase()));
    },

    async recordAttempt({ questionId, studentAnswer, score, feedback }) {
      const live = await request('/interviews/attempts', {
        method: 'POST',
        body: JSON.stringify({
          question_id: questionId,
          student_answer: studentAnswer,
          score,
          feedback,
        }),
      });
      if (live) return live;
      await simulateDelay(300);
      return {
        id: `att_${Date.now()}`,
        question_id: questionId,
        student_id: 'usr_101',
        student_answer: studentAnswer,
        score,
        feedback,
      };
    },
  },


  // Placement analytics
  analytics: {
    async getPlacementStats(paramsOrOptions = {}, maybeOptions = {}) {
      let params = {};
      let options;
      if (paramsOrOptions && (paramsOrOptions.useFallback !== undefined || paramsOrOptions.throwOnError !== undefined || paramsOrOptions.headers !== undefined)) {
        options = paramsOrOptions;
      } else {
        params = paramsOrOptions || {};
        options = maybeOptions || {};
      }
      const query = new URLSearchParams();
      if (params.graduation_year || params.graduationYear) {
        query.set('graduation_year', params.graduation_year || params.graduationYear);
      }
      if (params.department) {
        query.set('department', params.department);
      }
      const qs = query.toString() ? `?${query.toString()}` : '';
      try {
        return await request(`/analytics/placement-stats${qs}`, { throwOnError: true, ...options });
      } catch (err) {
        if (options.useFallback) {
          await simulateDelay(350);
          return mockPlacementStats;
        }
        throw err;
      }
    },

    async getRecentActivity(options = {}) {
      try {
        return await request('/analytics/recent-activity', { throwOnError: true, ...options });
      } catch (err) {
        if (options.useFallback) {
          await simulateDelay(300);
          return mockCandidates.map((c) => ({
            id: c.id,
            name: c.name,
            department: c.department,
            targetJob: c.targetJob,
            status: c.status,
            appliedDate: c.appliedDate,
            timestamp: new Date().toISOString(),
          }));
        }
        throw err;
      }
    },
  },

  // Notifications service (real database-backed)
  notifications: {
    async list({ skip = 0, limit = 20, unreadOnly = false } = {}) {
      const token = getAuthToken();
      if (!token) {
        return { items: [], total: 0, unread_count: 0 };
      }
      const res = await fetch(`${API_BASE_URL}/notifications?skip=${skip}&limit=${limit}&unread_only=${unreadOnly}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (!res.ok) {
        throw new Error(`Failed to fetch notifications: ${res.statusText}`);
      }
      return await res.json();
    },

    async getUnreadCount() {
      const token = getAuthToken();
      if (!token) {
        return { unread_count: 0 };
      }
      const res = await fetch(`${API_BASE_URL}/notifications/unread-count`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (!res.ok) {
        throw new Error(`Failed to fetch unread notification count: ${res.statusText}`);
      }
      return await res.json();
    },

    async markAsRead(notificationId) {
      const token = getAuthToken();
      if (!token) throw new Error('Unauthenticated');
      const res = await fetch(`${API_BASE_URL}/notifications/${notificationId}/read`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (!res.ok) {
        throw new Error(`Failed to mark notification as read: ${res.statusText}`);
      }
      return await res.json();
    },

    async markAllAsRead() {
      const token = getAuthToken();
      if (!token) throw new Error('Unauthenticated');
      const res = await fetch(`${API_BASE_URL}/notifications/read-all`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (!res.ok) {
        throw new Error(`Failed to mark all notifications as read: ${res.statusText}`);
      }
      return await res.json();
    },
  },
};

export default api;
