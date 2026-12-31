/**
 * Safe URL sanitization and platform labeling for optional product social media videos.
 * Strictly allows http: and https: URLs only (blocks javascript:, data:, etc.).
 */
export function sanitizeVideoUrl(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function getVideoPlatformLabel(rawUrl: string): string {
  const safe = sanitizeVideoUrl(rawUrl);
  if (!safe) return 'Video';
  try {
    const host = new URL(safe).hostname.toLowerCase().replace(/^www\./, '');
    if (host.includes('instagram.com')) return 'Instagram';
    if (host.includes('tiktok.com')) return 'TikTok';
    if (host.includes('youtube.com') || host === 'youtu.be') return 'YouTube';
    if (host.includes('facebook.com') || host === 'fb.watch') return 'Facebook';
    if (host === 't.me' || host.includes('telegram.me')) return 'Telegram';
    if (host.includes('vimeo.com')) return 'Vimeo';
    return '';
  } catch {
    return '';
  }
}

export function getVideoButtonLabel(rawUrl: string): string {
  const platform = getVideoPlatformLabel(rawUrl);
  return platform ? `Watch on ${platform}` : 'Watch Video';
}
