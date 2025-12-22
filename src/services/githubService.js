/**
 * GitHub API service
 *
 * SECURITY WARNING: This service currently uses client-side API tokens.
 * For production, this should be moved to a backend proxy server.
 *
 * TODO: Implement backend proxy to:
 * - Store API tokens securely on the server
 * - Implement rate limiting
 * - Add authentication/authorization
 * - Prevent token exposure in client-side code
 */

import axios from "axios";
import {
  GITHUB_API_BASE_URL,
  GITHUB_ORG,
  MAX_PER_PAGE,
} from "../config/constants";
import {
  handleApiError,
  retryWithBackoff,
  logError,
} from "../utils/errorHandler";

/**
 * Get GitHub API token from environment
 * @returns {string|null} API token or null
 */
const getApiToken = () => {
  // SECURITY: In production, this should call a backend API instead
  // The token should never be exposed in client-side code
  return process.env.REACT_APP_GITHUB_TOKEN || null;
};

/**
 * Create axios instance with default configuration
 * Uses full GitHub API URL for all requests
 */
const createApiClient = () => {
  const token = getApiToken();
  const headers = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  // Add required GitHub API headers
  headers.Accept = "application/vnd.github.v3+json";

  return axios.create({
    baseURL: GITHUB_API_BASE_URL,
    headers,
    timeout: 40000, // 30 seconds
  });
};

const apiClient = createApiClient();

/**
 * Fetch commits for a specific branch
 * @param {string} repo - Repository name
 * @param {string} branch - Branch name (sha)
 * @param {Object} options - Query options
 * @param {number} options.page - Page number (default: 1)
 * @param {number} options.per_page - Items per page (default: 100, max: 100)
 * @returns {Promise<Array>} Array of commit objects
 */
export const fetchCommits = async (repo, branch, options = {}) => {
  const { page = 1, per_page = MAX_PER_PAGE } = options;
  const perPage = Math.min(per_page, MAX_PER_PAGE);

  const queryParams = new URLSearchParams({
    sha: branch,
    per_page: perPage.toString(),
    page: page.toString(),
  });

  const url = `/repos/${GITHUB_ORG}/${repo}/commits?${queryParams}`;

  try {
    const fetchFn = () => apiClient.get(url);
    const response = await retryWithBackoff(fetchFn, 3, 1000);
    return response.data;
  } catch (error) {
    const errorDetails = handleApiError(error);
    logError(errorDetails, `fetchCommits(${repo}, ${branch})`);
    throw new Error(errorDetails.message);
  }
};

/**
 * Fetch multiple pages of commits
 * @param {string} repo - Repository name
 * @param {string} branch - Branch name
 * @param {number} totalCount - Total number of commits to fetch
 * @returns {Promise<Array>} Array of all commits
 */
export const fetchAllCommits = async (repo, branch, totalCount) => {
  const pageCount = Math.ceil(totalCount / MAX_PER_PAGE);
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1);

  try {
    const results = await Promise.allSettled(
      pages.map((page) =>
        fetchCommits(repo, branch, { page, per_page: MAX_PER_PAGE })
      )
    );

    const commits = [];
    const errors = [];

    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        commits.push(...result.value);
      } else {
        errors.push({ page: pages[index], error: result.reason });
      }
    });

    if (errors.length > 0 && commits.length === 0) {
      // All requests failed
      throw new Error("Failed to fetch commits from all pages");
    }

    if (errors.length > 0) {
      console.warn("Some pages failed to load:", errors);
    }

    return commits;
  } catch (error) {
    logError(error, `fetchAllCommits(${repo}, ${branch})`);
    throw error;
  }
};

/**
 * Fetch PR details including branch name
 * @param {string} repo - Repository name
 * @param {string} prNumber - Pull request number
 * @returns {Promise<Object>} PR details with branch name
 */
export const fetchPRDetails = async (repo, prNumber) => {
  const url = `/repos/${GITHUB_ORG}/${repo}/pulls/${prNumber}`;

  try {
    const fetchFn = () => apiClient.get(url);
    const response = await retryWithBackoff(fetchFn, 3, 1000);
    return {
      branch: response.data.head.ref, // Source branch name
      base: response.data.base.ref, // Target branch name
      title: response.data.title,
      state: response.data.state,
    };
  } catch (error) {
    const errorDetails = handleApiError(error);
    logError(errorDetails, `fetchPRDetails(${repo}, ${prNumber})`);
    // Don't throw - return null so UI can still work without branch name
    return null;
  }
};
