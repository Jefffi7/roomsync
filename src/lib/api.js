async function call(path, options = {}) {
  let res;
  try {
    res = await fetch(path, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    });
  } catch {
    throw Object.assign(new Error('No connection. Check your internet and try again.'), { status: 0 });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `Request failed (${res.status})`), { status: res.status });
  return data;
}

export const registerUser = (name, id) => call('/api/users', { method: 'POST', body: JSON.stringify({ name, id }) });
export const fetchLeaderboard = () => call('/api/users');
export const analyzeRoom = (payload) => call('/api/analyze', { method: 'POST', body: JSON.stringify(payload) });

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Couldn't read that image. Try a JPG or PNG photo."));
    };
    img.src = url;
  });
}

function draw(img, maxEdge, quality) {
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

/** Shrinks a phone photo for upload (keeps it well under Vercel's 4.5 MB body limit). */
export async function prepareImage(file) {
  const { img, url } = await loadImage(file);
  try {
    const upload = draw(img, 1600, 0.85);
    const thumb = draw(img, 480, 0.7);
    return { base64: upload.split(',')[1], mediaType: 'image/jpeg', thumb };
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ---------- Admin ----------
const adminHeaders = (token) => ({ Authorization: `Bearer ${token}` });
export const adminLogin = (password) => call('/api/admin', { method: 'POST', body: JSON.stringify({ action: 'login', password }) });
export const adminData = (token) => call('/api/admin', { headers: adminHeaders(token) });
export const adminAction = (token, body) => call('/api/admin', { method: 'POST', headers: adminHeaders(token), body: JSON.stringify(body) });
