import { useMemo } from "react";
import { PR_REGEX } from "../config/constants";
import { getTicketsForPR, filterPRsByTickets } from "../utils/ticketUtils";

/**
 * Extract PR numbers from commits (reused from PRSummary logic)
 * @param {Array} commits - Array of commit objects
 * @returns {Array} Array of PR objects
 */
const extractPRs = (commits) => {
  const prMap = new Map();

  commits.forEach((commit) => {
    const prMatch = commit.commit.message.match(PR_REGEX);
    if (prMatch) {
      const prNumber = prMatch[1];
      if (!prMap.has(prNumber)) {
        prMap.set(prNumber, {
          number: prNumber,
          commits: [],
          isPicked: false,
          isSkipped: false,
        });
      }
      const prInfo = prMap.get(prNumber);
      prInfo.commits.push(commit.sha);
    }
  });

  return Array.from(prMap.values());
};

/**
 * Hook for filtering and grouping PRs based on JIRA tickets
 * @param {Array} commits - All commits
 * @param {Array<string>} selectedTickets - Selected JIRA ticket IDs
 * @param {Object} ticketIndex - Ticket index from filter store (useFilterStore)
 * @returns {Object} Filtered PRs and filter status
 */
export const usePRFilter = (commits, selectedTickets, ticketIndex) => {
  // Extract all PRs from commits
  const allPRs = useMemo(() => {
    return extractPRs(commits);
  }, [commits]);

  // Filter PRs if tickets are selected
  const filteredPRs = useMemo(() => {
    if (!selectedTickets || selectedTickets.length === 0) {
      return allPRs;
    }

    // Use the filter utility function
    const filtered = filterPRsByTickets(commits, selectedTickets, ticketIndex);

    // Map filtered results back to PR format with additional properties
    const filteredPRMap = new Map();
    filtered.forEach((pr) => {
      filteredPRMap.set(pr.number, pr);
    });

    // Return PRs that match the filter, preserving existing PR properties
    return allPRs
      .filter((pr) => filteredPRMap.has(pr.number))
      .map((pr) => {
        const filteredPR = filteredPRMap.get(pr.number);
        return {
          ...pr,
          tickets: filteredPR.tickets, // Add tickets property
        };
      });
  }, [allPRs, selectedTickets, commits, ticketIndex]);

  // Add tickets to all PRs for display purposes
  const allPRsWithTickets = useMemo(() => {
    return allPRs.map((pr) => ({
      ...pr,
      tickets: getTicketsForPR(pr, commits, ticketIndex),
    }));
  }, [allPRs, commits, ticketIndex]);

  const isFiltered = selectedTickets && selectedTickets.length > 0;

  return {
    allPRs: allPRsWithTickets,
    filteredPRs,
    isFiltered,
  };
};
