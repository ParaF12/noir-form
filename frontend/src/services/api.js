const TOKEN_KEY = 'ondeck_admin_token';
const BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) ||
  'http://127.0.0.1:8000/api';

export const API_BASE_URL = BASE_URL.replace(/\/$/, '');
export const STORAGE_BASE_URL = API_BASE_URL.replace(/\/api$/, '') + '/storage';

function getToken() {
  if (typeof localStorage === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY) || null;
}

export function setToken(token) {
  if (!token) {
    localStorage.removeItem(TOKEN_KEY);
  } else {
    localStorage.setItem(TOKEN_KEY, token);
  }
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(message, { status = 500, data = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export async function apiFetch(path, { method = 'GET', body, headers, signal } = {}) {
  const url = /^https?:\/\//.test(path) ? path : `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const init = { method, headers: new Headers(headers || {}), signal };

  const token = getToken();
  if (token) {
    init.headers.set('Authorization', `Bearer ${token}`);
  }
  if (typeof window !== 'undefined') {
    init.credentials = 'include';
  }

  if (body !== undefined && body !== null) {
    if (body instanceof FormData) {
    } else {
      init.headers.set('Content-Type', 'application/json');
      init.body = JSON.stringify(body);
    }
  } else if (!(method === 'GET' || method === 'HEAD')) {
    init.headers.set('Content-Type', 'application/json');
  }

  if (body instanceof FormData) {
    init.body = body;
  }

  const res = await fetch(url, init);
  const contentType = res.headers.get('Content-Type') || '';
  let data = null;
  if (contentType.includes('application/json')) {
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  } else {
    try {
      const text = await res.text();
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          data = { text };
        }
      }
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const msg =
      (data && (data.message || (data.errors && Object.values(data.errors)[0]?.[0]))) ||
      `HTTP ${res.status}`;
    const err = new ApiError(msg, { status: res.status, data });
    throw err;
  }

  return data;
}

export function buildFormData(obj, files = {}) {
  const fd = new FormData();
  function appendFlat(prefix, value) {
    if (value === undefined || value === null || value === '') return;
    if (Array.isArray(value)) {
      if (value.length === 0) {
        fd.append(`${prefix}[]`, '');
      } else {
        value.forEach((v, i) => appendFlat(`${prefix}[${i}]`, v));
      }
      return;
    }
    if (typeof value === 'object' && !(value instanceof Date) && !(value instanceof File)) {
      for (const k of Object.keys(value)) {
        appendFlat(`${prefix}[${k}]`, value[k]);
      }
      return;
    }
    if (value instanceof Date) {
      fd.append(prefix, value.toISOString().slice(0, 10));
    } else if (typeof value === 'boolean') {
      fd.append(prefix, value ? '1' : '0');
    } else {
      fd.append(prefix, String(value));
    }
  }
  for (const k of Object.keys(obj)) appendFlat(k, obj[k]);
  for (const key of Object.keys(files)) {
    const fileOrList = files[key];
    if (!fileOrList) continue;
    if (Array.isArray(fileOrList)) {
      fileOrList.forEach((f) => fd.append(key.includes('[]') ? key : `${key}[]`, f));
    } else if (fileOrList instanceof FileList) {
      for (let i = 0; i < fileOrList.length; i += 1) {
        fd.append(key.includes('[]') ? key : `${key}[]`, fileOrList.item(i));
      }
    } else if (fileOrList instanceof File) {
      fd.append(key, fileOrList);
    }
  }
  return fd;
}
