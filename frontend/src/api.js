const API_BASE = import.meta.env.VITE_API_URL || '/api';

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const start = performance.now();
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      `Cannot reach backend API (${API_BASE}). Make sure the backend server is running on port 5000.`
    );
  }
  const elapsedMs = Math.round(performance.now() - start);

  const rawText = await res.text();
  let data = null;
  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const fallbackMsg =
      res.status >= 500 && !data
        ? 'Backend API is unreachable or returned an invalid response. Make sure the backend server is running on port 5000.'
        : `Request failed (HTTP ${res.status})`;
    const error = new Error(data?.error || fallbackMsg);
    error.dbError = data?.dbError || null;
    error.elapsedMs = elapsedMs;
    throw error;
  }

  if (!data) {
    throw new Error('Server returned an empty or non-JSON response.');
  }

  return { ...data, _elapsedMs: elapsedMs };
}
