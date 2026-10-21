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
} from '../data/mockData';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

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

export const api = {
  // Authentication services
  auth: {
    async login({ email, password, role = 'student' }) {
      await simulateDelay(400);
      // Consume email/password for mock logging
      const user = role === 'placement' ? { ...mockOfficerUser, email: email || mockOfficerUser.email } : { ...mockCurrentUser, email: email || mockCurrentUser.email };
      const fakeToken = `placera_token_${Date.now()}_${role}_${Boolean(password)}`;
      localStorage.setItem('placera_auth_token', fakeToken);
      localStorage.setItem('placera_user_role', role);
      localStorage.setItem('placera_user', JSON.stringify(user));
      // Backwards compatibility
      localStorage.setItem('sb_auth_token', fakeToken);
      localStorage.setItem('sb_user_role', role);
      localStorage.setItem('sb_user', JSON.stringify(user));
      return { token: fakeToken, user };
    },

    async register(formData) {
      await simulateDelay(500);
      const role = formData.role || 'student';
      const newUser = {
        ...mockCurrentUser,
        name: formData.name || 'New User',
        email: formData.email,
        role,
        college: formData.college || 'Engineering College',
        department: formData.department || 'Computer Science',
      };
      const fakeToken = `placera_token_${Date.now()}_${role}`;
      localStorage.setItem('placera_auth_token', fakeToken);
      localStorage.setItem('placera_user_role', role);
      localStorage.setItem('placera_user', JSON.stringify(newUser));
      // Backwards compatibility
      localStorage.setItem('sb_auth_token', fakeToken);
      localStorage.setItem('sb_user_role', role);
      localStorage.setItem('sb_user', JSON.stringify(newUser));
      return { token: fakeToken, user: newUser };
    },

    getCurrentUser() {
      const stored = localStorage.getItem('placera_user') || localStorage.getItem('sb_user');
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch {
          return mockCurrentUser;
        }
      }
      return mockCurrentUser;
    },

    getRole() {
      return localStorage.getItem('placera_user_role') || localStorage.getItem('sb_user_role') || 'student';
    },

    logout() {
      localStorage.removeItem('placera_auth_token');
      localStorage.removeItem('placera_user_role');
      localStorage.removeItem('placera_user');
      localStorage.removeItem('sb_auth_token');
      localStorage.removeItem('sb_user_role');
      localStorage.removeItem('sb_user');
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
    async getPlacementStats() {
      const live = await request('/analytics/placement-stats');
      if (live) return live;
      await simulateDelay(350);
      return mockPlacementStats;
    },
  },
};

export default api;
