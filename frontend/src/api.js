const API_BASE =
  import.meta.env.VITE_API_URL ||
  `${window.location.protocol}//${window.location.hostname}:5000/api`;

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const start = performance.now();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  const elapsedMs = Math.round(performance.now() - start);

  const data = await res.json();
  if (!res.ok) {
    const error = new Error(data.error || 'Request failed');
    error.dbError = data.dbError || null;
    error.elapsedMs = elapsedMs;
    throw error;
  }
  return { ...data, _elapsedMs: elapsedMs };
}
