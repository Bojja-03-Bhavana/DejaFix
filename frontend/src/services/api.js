const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    let detail = `Request failed with status ${res.status}`;
    try {
      const errBody = await res.json();
      detail = errBody.detail || errBody.message || detail;
    } catch {
      // keep default detail
    }
    throw new Error(detail);
  }
  return res.json();
}

export const api = {
  getStatus: () => request('/status'),
  getOverview: () => request('/incidents/overview'),
  listIncidents: (params = {}) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') {
        sp.set(k, String(v));
      }
    });
    const qs = sp.toString();
    return request(`/incidents${qs ? `?${qs}` : ''}`);
  },
  getIncident: (incidentId) => request(`/incidents/${encodeURIComponent(incidentId)}`),
  createIncident: (payload) =>
    request('/incidents', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  analyzeAlert: (payload) =>
    request('/assistant/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  submitFeedback: (payload) =>
    request('/feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getInsights: () => request('/insights'),
  seedDatabase: (reset = false) =>
    request(`/seed?reset=${reset ? 'true' : 'false'}`, {
      method: 'POST',
    }),
  getDemoStory: () => request('/demo-story'),
};
