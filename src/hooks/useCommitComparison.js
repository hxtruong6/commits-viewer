import { useMemo } from "react";

/**
 * Compare two commits by message, author, and date
 * @param {Object} commit1 - First commit
 * @param {Object} commit2 - Second commit
 * @returns {boolean} True if commits are the same
 */
const areCommitsEqual = (commit1, commit2) => {
  const details1 = {
    message: commit1.commit.message,
    author: commit1.commit.author.name,
    date: new Date(commit1.commit.author.date).getTime(),
  };

  const details2 = {
    message: commit2.commit.message,
    author: commit2.commit.author.name,
    date: new Date(commit2.commit.author.date).getTime(),
  };

  return (
    details1.message === details2.message &&
    details1.author === details2.author &&
    details1.date === details2.date
  );
};

/**
 * Get unique commit SHAs from commits1 that don't exist in commits2
 * @param {Array} commits1 - First array of commits
 * @param {Array} commits2 - Second array of commits
 * @returns {Array<string>} Array of unique commit SHAs
 */
const getUniqueCommitsSha = (commits1, commits2) => {
  return commits1
    .filter((commit1) => {
      return !commits2.some((commit2) => areCommitsEqual(commit1, commit2));
    })
    .map((commit) => commit.sha);
};

/**
 * Custom hook for comparing commits between two branches
 * @param {Array} branch1Commits - Commits from first branch
 * @param {Array} branch2Commits - Commits from second branch
 * @returns {Object} Comparison results with unique commits and enriched commit arrays
 */
export const useCommitComparison = (branch1Commits, branch2Commits) => {
  const [uniqueBranch1CommitsSha, uniqueBranch2CommitsSha] = useMemo(() => {
    const unique1 = getUniqueCommitsSha(branch1Commits, branch2Commits);
    const unique2 = getUniqueCommitsSha(branch2Commits, branch1Commits);

    // Debug logging (only in development mode and only once per unique result to reduce console spam)
    if (process.env.NODE_ENV === "development") {
      const logKey = `${branch1Commits.length}-${branch2Commits.length}-${unique1.length}-${unique2.length}`;
      if (!window._lastComparisonLog || window._lastComparisonLog !== logKey) {
        console.log("useCommitComparison Debug:", {
          branch1Total: branch1Commits.length,
          branch2Total: branch2Commits.length,
          branch1UniqueCount: unique1.length,
          branch2UniqueCount: unique2.length,
          branch1UniqueSample: unique1.slice(0, 5),
          branch2UniqueSample: unique2.slice(0, 5),
          verification: {
            branch1Shared: branch1Commits.length - unique1.length,
            branch2Shared: branch2Commits.length - unique2.length,
            note: "Shared commits should be the same if comparison is correct",
            warning:
              unique1.length === unique2.length
                ? "⚠️ Both branches have the same number of unique commits - verify this is correct"
                : "✓ Unique counts differ as expected",
          },
        });
        window._lastComparisonLog = logKey;
      }
    }

    return [unique1, unique2];
  }, [branch1Commits, branch2Commits]);

  const branch1NetCommits = useMemo(() => {
    return branch1Commits.map((commit) => ({
      ...commit,
      isDup: uniqueBranch1CommitsSha.includes(commit.sha),
    }));
  }, [branch1Commits, uniqueBranch1CommitsSha]);

  const branch2NetCommits = useMemo(() => {
    return branch2Commits.map((commit) => ({
      ...commit,
      isDup: uniqueBranch2CommitsSha.includes(commit.sha),
    }));
  }, [branch2Commits, uniqueBranch2CommitsSha]);

  return {
    uniqueBranch1CommitsSha,
    uniqueBranch2CommitsSha,
    branch1NetCommits,
    branch2NetCommits,
  };
};
