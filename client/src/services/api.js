const BASE_URL = '/api';

// The only place that talks to fetch: adds the base URL and the JWT header.
async function request(path, options = {}) {
  const token = localStorage.getItem('token');

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  });

  // Token missing, expired or fake: forget it and go to login.
  if (response.status === 401) {
    localStorage.removeItem('token');
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  return response.json();
}

export function getPlans() {
  return request('/plans');
}

export function getSessions(from, to) {
  return request(`/sessions?from=${from}&to=${to}`);
}

export function getSets(sessionId) {
  return request(`/sessions/${sessionId}/sets`);
}

export function getLastPerformance(exerciseName, before) {
  return request(`/last-performance/${encodeURIComponent(exerciseName)}?before=${before}`);
}

export function createSession(session) {
  return request('/sessions', { method: 'POST', body: JSON.stringify(session) });
}

export function finishSession(sessionId, finishedAt) {
  return request(`/sessions/${sessionId}`, { method: 'PUT', body: JSON.stringify({ finished_at: finishedAt }) });
}

export function logSet(sessionId, set) {
  return request(`/sessions/${sessionId}/sets`, { method: 'POST', body: JSON.stringify(set) });
}

export function updateSet(setId, values) {
  return request(`/sets/${setId}`, { method: 'PUT', body: JSON.stringify(values) });
}

export function deleteSet(setId) {
  return request(`/sets/${setId}`, { method: 'DELETE' });
}

export function getMeasurements() {
  return request('/measurements');
}

export function saveMeasurements(date, values) {
  return request(`/measurements/${date}`, { method: 'PUT', body: JSON.stringify(values) });
}

export function searchExercises({ muscle, equipment, q }) {
  const params = new URLSearchParams();
  if (muscle) params.set('muscle', muscle);
  if (equipment) params.set('equipment', equipment);
  if (q) params.set('q', q);
  return request(`/exercises?${params}`);
}

export function addExerciseToPlan(planId, exercise) {
  return request(`/plans/${planId}/exercises`, { method: 'POST', body: JSON.stringify(exercise) });
}

export function getWeeklyVolume(from, to) {
  return request(`/weekly-volume?from=${from}&to=${to}`);
}

export function getExerciseInfo(name) {
  return request(`/exercise-info/${encodeURIComponent(name)}`);
}

export function removeExerciseFromPlan(planId, planExerciseId) {
  return request(`/plans/${planId}/exercises/${planExerciseId}`, { method: 'DELETE' });
}
