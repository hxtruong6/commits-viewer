import { useState, useCallback } from "react";
import { fetchCommits, fetchAllCommits } from "../services/githubService";
import { logError } from "../utils/errorHandler";

/**
 * Custom hook for managing commits fetching
 * @param {string} repo - Repository name
 * @param {string} branch - Branch name
 * @returns {Object} Commits state and fetch functions
 */
export const useCommits = (repo, branch) => {
  const [commits, setCommits] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Fetch commits with pagination
   * @param {number} totalCount - Total number of commits to fetch
   */
  const fetchAll = useCallback(
    async (totalCount) => {
      if (!repo || !branch) {
        return;
      }

      setIsLoading(true);
      setError(null);
      setCommits([]);

      try {
        const fetchedCommits = await fetchAllCommits(repo, branch, totalCount);
        setCommits(fetchedCommits);
      } catch (err) {
        const errorMessage = err.message || "Failed to fetch commits";
        setError(errorMessage);
        logError(err, `useCommits.fetchAll(${repo}, ${branch})`);
      } finally {
        setIsLoading(false);
      }
    },
    [repo, branch]
  );

  /**
   * Load more commits (pagination)
   * @param {number} page - Page number to load
   * @param {number} perPage - Items per page
   */
  const loadMore = useCallback(
    async (page, perPage = 100) => {
      if (!repo || !branch) {
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const newCommits = await fetchCommits(repo, branch, {
          page,
          per_page: perPage,
        });
        setCommits((prev) => [...prev, ...newCommits]);
      } catch (err) {
        const errorMessage = err.message || "Failed to load more commits";
        setError(errorMessage);
        logError(err, `useCommits.loadMore(${repo}, ${branch}, ${page})`);
      } finally {
        setIsLoading(false);
      }
    },
    [repo, branch]
  );

  /**
   * Reset commits state
   */
  const reset = useCallback(() => {
    setCommits([]);
    setError(null);
  }, []);

  return {
    commits,
    isLoading,
    error,
    fetchAll,
    loadMore,
    reset,
  };
};
