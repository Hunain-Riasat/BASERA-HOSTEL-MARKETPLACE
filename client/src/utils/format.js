export const money = (n) => 'Rs ' + Number(n || 0).toLocaleString('en-US');
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
export const initials = (name = '') => name.split(' ').filter(Boolean).map((x) => x[0]).join('').slice(0, 2).toUpperCase() || '?';
export const timeAgo = (d) => {
  const s = Math.max(1, Math.floor((Date.now() - new Date(d)) / 1000));
  for (const [n, l] of [[31536000, 'y'], [2592000, 'mo'], [86400, 'd'], [3600, 'h'], [60, 'm']]) if (s >= n) return `${Math.floor(s / n)}${l} ago`;
  return 'just now';
};
export const AMENITIES = { wifi: ['wifi', 'WiFi'], mess: ['food', 'Mess'], ups: ['zap', 'UPS'], ac: ['snow', 'AC'], laundry: ['shirt', 'Laundry'], cctv: ['cam', 'CCTV'] };
export const GENDERS = ['Boys', 'Girls', 'Job-holders'];
export const CATEGORIES = ['announcement', 'notice', 'event', 'offer'];
export const cap = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);
