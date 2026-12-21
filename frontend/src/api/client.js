const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('ocp_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.error || `Request failed (${response.status})`, response.status, data);
  }
  return data;
}

export const api = {
  // Auth
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => apiRequest('/auth/me'),

  // Courses
  listCourses: ({ search = '', category = '', page = 1, limit = 6 } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category && category !== 'All') params.set('category', category);
    params.set('page', String(page));
    params.set('limit', String(limit));
    return apiRequest(`/courses?${params.toString()}`);
  },
  getCourse: (id) => apiRequest(`/courses/${id}`),

  // Enrollments
  enroll: (courseId) => apiRequest(`/enrollments/${courseId}`, { method: 'POST' }),
  myEnrollments: () => apiRequest('/enrollments/my'),
  toggleLessonComplete: (courseId, lessonId, completed = true) =>
    apiRequest(`/enrollments/${courseId}/lessons/${lessonId}/complete`, {
      method: 'PATCH',
      body: JSON.stringify({ completed })
    }),

  // Instructor
  instructorCourses: () => apiRequest('/instructor/courses'),
  createCourse: (payload) =>
    apiRequest('/instructor/courses', { method: 'POST', body: JSON.stringify(payload) }),
  updateCourse: (id, payload) =>
    apiRequest(`/instructor/courses/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCourse: (id) => apiRequest(`/instructor/courses/${id}`, { method: 'DELETE' }),
  addLesson: (courseId, payload) =>
    apiRequest(`/instructor/courses/${courseId}/lessons`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  deleteLesson: (courseId, lessonId) =>
    apiRequest(`/instructor/courses/${courseId}/lessons/${lessonId}`, { method: 'DELETE' }),
  presignMedia: (payload) =>
    apiRequest('/instructor/media/presign', { method: 'POST', body: JSON.stringify(payload) })
};
