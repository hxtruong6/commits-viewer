/**
 * Error handling utilities
 * Provides consistent error handling across the application
 */

/**
 * Custom error class for API errors
 */
export class ApiError extends Error {
  constructor(message, status, originalError) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.originalError = originalError;
  }
}

/**
 * Handle API errors and extract meaningful messages
 * @param {Error} error - Error object
 * @returns {Object} Error details with user-friendly message
 */
export const handleApiError = (error) => {
  if (error.response) {
    // Server responded with error status
    const status = error.response.status;
    let message = "An error occurred while fetching data";

    switch (status) {
      case 401:
        message = "Authentication failed. Please check your API token.";
        break;
      case 403:
        message =
          "Access forbidden. You may not have permission to access this resource.";
        break;
      case 404:
        message =
          "Resource not found. Please check the repository or branch name.";
        break;
      case 429:
        message = "Rate limit exceeded. Please try again later.";
        break;
      case 500:
        message = "Server error. Please try again later.";
        break;
      default:
        message = `Request failed with status ${status}`;
    }

    return {
      message,
      status,
      originalError: error,
    };
  } else if (error.request) {
    // Request made but no response received
    return {
      message: "Network error. Please check your internet connection.",
      status: null,
      originalError: error,
    };
  } else {
    // Error in request setup
    return {
      message: error.message || "An unexpected error occurred",
      status: null,
      originalError: error,
    };
  }
};

/**
 * Retry function with exponential backoff
 * @param {Function} fn - Function to retry
 * @param {number} maxRetries - Maximum number of retries
 * @param {number} delay - Initial delay in milliseconds
 * @returns {Promise} Result of the function
 */
export const retryWithBackoff = async (fn, maxRetries = 3, delay = 1000) => {
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (attempt < maxRetries) {
        const backoffDelay = delay * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, backoffDelay));
      }
    }
  }

  throw lastError;
};

/**
 * Log error with context
 * @param {Error|Object} error - Error to log
 * @param {string} context - Context where error occurred
 */
export const logError = (error, context = "") => {
  const errorDetails = {
    message: error.message || "Unknown error",
    context,
    timestamp: new Date().toISOString(),
    stack: error.stack,
  };

  console.error("Error:", errorDetails);

  // In production, you might want to send this to an error tracking service
  // e.g., Sentry, LogRocket, etc.
};
