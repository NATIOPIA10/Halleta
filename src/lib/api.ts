let publicCsrfToken = '';
let adminCsrfToken = '';
let adminSessionToken = '';

const SESSION_KEY = 'workshop_admin_session';

try {
  const saved = sessionStorage.getItem(SESSION_KEY);
  if (saved) {
    const parsed = JSON.parse(saved) as {sessionToken?: string; csrfToken?: string};
    adminSessionToken = parsed.sessionToken || '';
    adminCsrfToken = parsed.csrfToken || '';
  }
} catch {
  // Ignore storage issues
}

export function setAdminSession(sessionToken: string, csrfToken: string): void {
  adminSessionToken = sessionToken;
  adminCsrfToken = csrfToken;
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({sessionToken, csrfToken}));
  } catch {
    // Ignore storage issues
  }
}

export function clearAdminSession(): void {
  adminSessionToken = '';
  adminCsrfToken = '';
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage issues
  }
}

export async function ensurePublicCsrf(): Promise<string> {
  if (publicCsrfToken) return publicCsrfToken;
  const res = await fetch('/api/csrf', {credentials: 'same-origin'});
  const data = (await res.json()) as {csrfToken: string};
  publicCsrfToken = data.csrfToken;
  return publicCsrfToken;
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit & {isAdmin?: boolean; isMutation?: boolean} = {}
): Promise<T> {
  const {isAdmin = false, isMutation = false, headers: customHeaders, ...rest} = options;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((customHeaders as Record<string, string>) || {}),
  };

  if (isAdmin && adminSessionToken) {
    headers.Authorization = `Bearer ${adminSessionToken}`;
  }

  if (isMutation) {
    if (isAdmin && adminCsrfToken) {
      headers['x-csrf-token'] = adminCsrfToken;
    } else {
      headers['x-csrf-token'] = await ensurePublicCsrf();
    }
  }

  const res = await fetch(url, {
    ...rest,
    headers,
    credentials: 'same-origin',
  });

  const payload = await res.json().catch(() => ({error: 'Unexpected server response.'}));
  if (!res.ok) {
    const err = new Error(payload?.error || `Request failed (${res.status})`) as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }
  return payload as T;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      reject(new Error('Please choose a JPG, PNG, or WebP image file.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Image size must be 5 MB or smaller.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

export function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
