export function formatViews(value?: number) {
  if (!Number.isFinite(value)) return "0";
  return new Intl.NumberFormat(undefined, { notation: value! >= 1000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value || 0);
}

export function formatDuration(value?: number) {
  const seconds = Math.max(0, Math.floor(Number(value) || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}` : `${minutes}:${String(remainder).padStart(2, "0")}`;
}

export function formatRelativeDate(date?: string) {
  if (!date) return "Recently";
  const time = new Date(date).getTime();
  if (!Number.isFinite(time)) return "Recently";
  const days = Math.max(0, Math.floor((Date.now() - time) / 86_400_000));
  if (days === 0) return "Today";
  if (days === 1) return "1 day ago";
  if (days < 30) return `${days} days ago`;
  if (days < 365) return `${Math.floor(days / 30)} months ago`;
  return `${Math.floor(days / 365)} years ago`;
}

