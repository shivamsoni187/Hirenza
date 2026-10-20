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

const API_BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) || 'http://localhost:8000/api/v1';

// Helper for standardized async simulation
const simulateDelay = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

// Generic fetch wrapper with fallback to mock data
async function request(endpoint, options = {}) {
  try {
    const token = localStorage.getItem('placera_auth_token') || localStorage.getItem('sb_auth_token');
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
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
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
      const userRole = normalizeRole(user.role);

      localStorage.setItem('placera_auth_token', token);
      localStorage.setItem('placera_user_role', userRole);
      localStorage.setItem('placera_user', JSON.stringify(user));
      // Backwards compatibility
      localStorage.setItem('sb_auth_token', token);
      localStorage.setItem('sb_user_role', userRole);
      localStorage.setItem('sb_user', JSON.stringify(user));

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('placera_auth_change'));
      }
      return { token, user };
    },

    async register(formData) {
      const normalizedRole = normalizeRole(formData.role || 'student');
      const payload = {
        name: (formData.name || '').trim(),
        email: (formData.email || '').trim(),
        password: formData.password || '',
        role: normalizedRole,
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
      const userRole = normalizeRole(user.role);

      localStorage.setItem('placera_auth_token', token);
      localStorage.setItem('placera_user_role', userRole);
      localStorage.setItem('placera_user', JSON.stringify(user));
      // Backwards compatibility
      localStorage.setItem('sb_auth_token', token);
      localStorage.setItem('sb_user_role', userRole);
      localStorage.setItem('sb_user', JSON.stringify(user));

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('placera_auth_change'));
      }
      return { token, user };
    },

    async fetchMe() {
      const token = localStorage.getItem('placera_auth_token') || localStorage.getItem('sb_auth_token');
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
        localStorage.setItem('placera_user', JSON.stringify(user));
        localStorage.setItem('placera_user_role', userRole);
        localStorage.setItem('sb_user', JSON.stringify(user));
        localStorage.setItem('sb_user_role', userRole);
        return user;
      } catch {
        return null;
      }
    },

    switchRole(newRole) {
      const normalizedRole = normalizeRole(newRole);
      const isPlacement = isPlacementRole(normalizedRole);
      const user = isPlacement
        ? { ...mockOfficerUser, role: 'placement_officer' }
        : { ...mockCurrentUser, role: 'student' };
      const fakeToken = `placera_token_${Date.now()}_${normalizedRole}`;
      localStorage.setItem('placera_auth_token', fakeToken);
      localStorage.setItem('placera_user_role', normalizedRole);
      localStorage.setItem('placera_user', JSON.stringify(user));
      localStorage.setItem('sb_auth_token', fakeToken);
      localStorage.setItem('sb_user_role', normalizedRole);
      localStorage.setItem('sb_user', JSON.stringify(user));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('placera_auth_change'));
      }
      return { token: fakeToken, user };
    },

    isAuthenticated() {
      const token = localStorage.getItem("placera_auth_token") || localStorage.getItem("sb_auth_token");
      return Boolean(token);
    },

    getCurrentUser() {
      if (!this.isAuthenticated()) {
        return null;
      }
      const role = this.getRole();
      const stored = localStorage.getItem('placera_user') || localStorage.getItem('sb_user');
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
      const raw = localStorage.getItem('placera_user_role') || localStorage.getItem('sb_user_role') || 'student';
      return normalizeRole(raw);
    },

    logout() {
      localStorage.removeItem('placera_auth_token');
      localStorage.removeItem('placera_user_role');
      localStorage.removeItem('placera_user');
      localStorage.removeItem('sb_auth_token');
      localStorage.removeItem('sb_user_role');
      localStorage.removeItem('sb_user');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('placera_auth_change'));
      }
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
      await simulateDelay(900);
      return {
        success: true,
        fileName: file.name,
        parsedSkills: [
          'React', 'JavaScript', 'Python', 'FastAPI', 'PostgreSQL', 
          'Tailwind CSS', 'Docker', 'Git', 'REST APIs', 'Node.js'
        ],
        experienceScore: 92,
        readinessScore: 88,
        uploadDate: new Date().toISOString(),
      };
    },

    async getSkillGap(roleTarget) {
      const live = await request(`/students/skill-gap?target=${encodeURIComponent(roleTarget || '')}`);
      if (live) return live;
      await simulateDelay(350);
      return mockSkillGap;
    },

    async getRoadmap() {
      const live = await request('/students/roadmap');
      if (live) return live;
      await simulateDelay(300);
      return mockRoadmap;
    },
  },

  // Job management services
  jobs: {
    async getAll() {
      const live = await request('/jobs');
      if (live) return live;
      await simulateDelay(300);
      return mockJobs;
    },

    async getById(id) {
      const live = await request(`/jobs/${id}`);
      if (live) return live;
      await simulateDelay(200);
      return mockJobs.find((j) => j.id === id) || mockJobs[0];
    },

    async create(newJob) {
      await simulateDelay(400);
      const created = {
        id: `job_${Date.now()}`,
        applicantsCount: 0,
        shortlistedCount: 0,
        status: 'Active',
        matchScore: 85,
        ...newJob,
      };
      return created;
    },
  },

  // Candidate rankings for placement cell
  candidates: {
    async getRankings(jobId = 'job_01') {
      const live = await request(`/candidates/rankings?job_id=${jobId}`);
      if (live) return live;
      await simulateDelay(300);
      return mockCandidates;
    },

    async updateStatus(candidateId, status) {
      await simulateDelay(250);
      return { candidateId, status, updated: true };
    },
  },

  // Matching & AI Analysis
  matching: {
    async getMatchReport(jobId = 'job_01', candidateId = 'usr_101') {
      const live = await request(`/matches/report?job_id=${jobId}&candidate_id=${candidateId}`);
      if (live) return live;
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
  },

  // Placement analytics
  analytics: {
    async getPlacementStats() {
      const live = await request('/analytics/placement-stats');
      if (live) return live;
      await simulateDelay(350);
      return mockPlacementStats;
    },
  },
};

export default api;
