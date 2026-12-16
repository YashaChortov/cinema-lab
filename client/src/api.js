export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('cinema_token');
  const headers = { ...(options.headers || {}) };
  const isFormData = options.body instanceof FormData;

  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !isFormData && typeof options.body !== 'string') {
    headers['Content-Type'] = 'application/json';
    options = { ...options, body: JSON.stringify(options.body) };
  }

  const response = await fetch(`/api${path}`, { ...options, headers });
  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : await response.text();
  if (!response.ok) {
    const message = typeof payload === 'string' ? payload : payload.message;
    throw new Error(message || `Ошибка запроса: ${response.status}`);
  }
  return payload;
}

export function uploadTrailer(movieId, file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('trailer', file);
    xhr.open('POST', `/api/movies/${movieId}/trailer`);
    const token = localStorage.getItem('cinema_token');
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    });
    xhr.addEventListener('load', () => {
      let payload;
      try { payload = JSON.parse(xhr.responseText); } catch { payload = { message: xhr.responseText }; }
      if (xhr.status >= 200 && xhr.status < 300) resolve(payload);
      else reject(new Error(payload.message || 'Не удалось загрузить трейлер'));
    });
    xhr.addEventListener('error', () => reject(new Error('Ошибка сети при загрузке трейлера')));
    xhr.addEventListener('abort', () => reject(new Error('Загрузка отменена')));
    xhr.send(formData);
  });
}

export function formatLocalDate(value, options = {}) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'medium',
    timeStyle: 'short',
    ...options
  }).format(new Date(value));
}

export function formatUtcDate(value) {
  if (!value) return '—';
  return `${new Date(value).toISOString().replace('T', ' ').slice(0, 16)} UTC`;
}

export function getTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'не определён';
}
