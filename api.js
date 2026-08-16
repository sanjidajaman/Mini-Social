const API_BASE = '/api';

async function request(path, { method = 'GET', body } = {}) {
  const config = {
    method,
    credentials: 'include', // sends the httpOnly JWT cookie automatically
    headers: {},
  };

  if (body instanceof FormData) {
    config.body = body; // let the browser set the multipart Content-Type/boundary
  } else if (body !== undefined) {
    config.headers['Content-Type'] = 'application/json';
    config.body = JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE}${path}`, config);

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message = (data && data.message) || `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    error.errors = data && data.errors;
    throw error;
  }

  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  del: (path) => request(path, { method: 'DELETE' }),
};
