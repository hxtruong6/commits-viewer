/**
 * Date utility functions
 */

/**
 * Format date to relative time (e.g., "2 days ago", "3 hours ago")
 * @param {string|Date} date - Date string or Date object
 * @returns {string} Formatted relative time
 */
export const formatRelativeTime = (date) => {
  const now = new Date();
  const then = new Date(date);
  const diffInSeconds = Math.floor((now - then) / 1000);

  if (diffInSeconds < 60) {
    return "just now";
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} minute${diffInMinutes > 1 ? "s" : ""} ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} hour${diffInHours > 1 ? "s" : ""} ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) {
    return `${diffInDays} day${diffInDays > 1 ? "s" : ""} ago`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return `${diffInMonths} month${diffInMonths > 1 ? "s" : ""} ago`;
  }

  const diffInYears = Math.floor(diffInMonths / 12);
  return `${diffInYears} year${diffInYears > 1 ? "s" : ""} ago`;
};

/**
 * Format date to readable string
 * Uses the browser's local timezone
 * @param {string|Date} date - Date string or Date object
 * @returns {string} Formatted date string (e.g., "Dec 22, 2024, 05:30 PM")
 */
export const formatDate = (date) => {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    // No timeZone specified = uses browser's local timezone
  });
};

/**
 * Shorten SHA hash
 * @param {string} sha - Full SHA hash
 * @param {number} length - Length to shorten to (default: 7)
 * @returns {string} Shortened SHA
 */
export const shortenSha = (sha, length = 7) => {
  if (!sha) return "";
  return sha.substring(0, length);
};
