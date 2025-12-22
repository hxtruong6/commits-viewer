/**
 * HTML sanitization utilities
 * Prevents XSS attacks when rendering user-generated content
 */

/**
 * Sanitize HTML string by escaping special characters
 * @param {string} html - HTML string to sanitize
 * @returns {string} Sanitized HTML string
 */
export const sanitizeHtml = (html) => {
  const div = document.createElement("div");
  div.textContent = html;
  return div.innerHTML;
};

/**
 * Create safe HTML link element
 * @param {string} url - URL for the link
 * @param {string} text - Link text
 * @param {string} className - Optional CSS class
 * @returns {string} Safe HTML anchor tag
 */
export const createSafeLink = (
  url,
  text,
  className = "text-blue-600 underline"
) => {
  const sanitizedUrl = sanitizeHtml(url);
  const sanitizedText = sanitizeHtml(text);
  const sanitizedClass = sanitizeHtml(className);
  return `<a href="${sanitizedUrl}" target="_blank" rel="noopener noreferrer" class="${sanitizedClass}">${sanitizedText}</a>`;
};

/**
 * Sanitize and create HTML from template
 * @param {string} template - HTML template with placeholders
 * @param {Object} replacements - Object with replacement values
 * @returns {string} Sanitized HTML
 */
export const createSafeHtml = (template, replacements = {}) => {
  let result = template;
  Object.entries(replacements).forEach(([key, value]) => {
    const placeholder = `{{${key}}}`;
    const sanitizedValue =
      typeof value === "string" ? sanitizeHtml(value) : value;
    result = result.replace(new RegExp(placeholder, "g"), sanitizedValue);
  });
  return result;
};
