/**
 * JIRA Ticket Utility Functions
 * Functions for parsing, normalizing, and indexing JIRA tickets from commits
 */

import { JIRA_REGEX, PR_REGEX } from "../config/constants";

/**
 * Normalize JIRA ticket ID (handle variations like "FRONT-1234", "FRON-1234", etc.)
 * @param {string} ticketString - Raw ticket string from commit message
 * @returns {string} Normalized ticket ID (e.g., "FRONT-1234")
 */
export const normalizeTicketId = (ticketString) => {
  if (!ticketString) return null;

  // Remove spaces, convert to uppercase
  const cleaned = ticketString.replace(/\s/g, "-").toUpperCase();

  // Handle FRON vs FRONT prefix
  if (cleaned.startsWith("FRON-") && !cleaned.startsWith("FRONT-")) {
    return cleaned.replace(/^FRON-/, "FRONT-");
  }

  return cleaned;
};

/**
 * Extract JIRA tickets from a text string (commit message, branch name, etc.)
 * @param {string} text - Text to search for tickets
 * @returns {Array<string>} Array of normalized ticket IDs
 */
export const extractTicketsFromText = (text) => {
  if (!text) return [];

  const matches = text.matchAll(JIRA_REGEX);
  const tickets = [];

  for (const match of matches) {
    const ticket = normalizeTicketId(match[0]);
    if (ticket && !tickets.includes(ticket)) {
      tickets.push(ticket);
    }
  }

  return tickets;
};

/**
 * Extract JIRA tickets from commit message and other sources
 * @param {Object} commit - Commit object from GitHub API
 * @returns {Array<string>} Array of normalized ticket IDs
 */
export const extractTicketsFromCommit = (commit) => {
  const message = commit.commit?.message || "";
  const tickets = extractTicketsFromText(message);

  // Also check commit URL or other fields that might contain branch names
  // GitHub API doesn't directly provide branch name, but we can check URL patterns
  // Note: This is a fallback - branch names are typically in commit messages or PR titles

  return tickets;
};

/**
 * Extract PR number from commit message
 * @param {Object} commit - Commit object from GitHub API
 * @returns {string|null} PR number or null
 */
export const extractPRNumber = (commit) => {
  const message = commit.commit?.message || "";
  const prMatch = message.match(PR_REGEX);
  return prMatch ? prMatch[1] : null;
};

/**
 * Extract all JIRA tickets from commits and build index
 * Creates a mapping: ticketId -> { ticketId, prs: [{ prNumber, commits: [sha] }], totalCommits, orphanedCommits }
 * @param {Array} commits - Array of commit objects
 * @returns {Object} Ticket index mapping ticket IDs to PR data
 */
export const buildTicketIndex = (commits) => {
  const index = {};

  commits.forEach((commit) => {
    const tickets = extractTicketsFromCommit(commit);
    const prNumber = extractPRNumber(commit);

    // Index ALL tickets, even if they don't have PR numbers
    // This ensures all tickets appear in the dropdown
    if (tickets.length === 0) return;

    tickets.forEach((ticket) => {
      if (!index[ticket]) {
        index[ticket] = {
          ticketId: ticket,
          prs: new Map(),
          totalCommits: 0,
          orphanedCommits: [], // Commits with tickets but no PR numbers
        };
      }

      const ticketData = index[ticket];

      if (prNumber) {
        // Commit has PR number - add to PR mapping
        if (!ticketData.prs.has(prNumber)) {
          ticketData.prs.set(prNumber, []);
        }
        ticketData.prs.get(prNumber).push(commit.sha);
      } else {
        // Commit has ticket but no PR number - mark as orphaned
        ticketData.orphanedCommits.push(commit.sha);
      }

      ticketData.totalCommits++;
    });
  });

  // Convert Map to Array for easier serialization
  Object.keys(index).forEach((ticket) => {
    index[ticket].prs = Array.from(index[ticket].prs.entries()).map(
      ([pr, shas]) => ({
        prNumber: pr,
        commits: shas,
      })
    );
  });

  return index;
};

/**
 * Get tickets associated with a PR
 * @param {Object} pr - PR object with commits array
 * @param {Array} commits - All commits array
 * @param {Object} ticketIndex - Ticket index (optional, for optimization)
 * @returns {Array<string>} Array of ticket IDs
 */
export const getTicketsForPR = (pr, commits, ticketIndex = null) => {
  const tickets = new Set();

  pr.commits.forEach((sha) => {
    const commit = commits.find((c) => c.sha === sha);
    if (commit) {
      const commitTickets = extractTicketsFromCommit(commit);
      commitTickets.forEach((ticket) => tickets.add(ticket));
    }
  });

  return Array.from(tickets);
};

/**
 * Filter PRs by selected tickets
 * @param {Array} commits - All commits
 * @param {Array<string>} selectedTickets - Array of selected ticket IDs
 * @param {Object} ticketIndex - Ticket index from buildTicketIndex
 * @returns {Array} Filtered PR objects with tickets property
 */
export const filterPRsByTickets = (commits, selectedTickets, ticketIndex) => {
  if (!selectedTickets || selectedTickets.length === 0) {
    return [];
  }

  const prMap = new Map();

  selectedTickets.forEach((ticket) => {
    const ticketData = ticketIndex[ticket];
    if (!ticketData) return;

    ticketData.prs.forEach((prData) => {
      if (!prMap.has(prData.prNumber)) {
        prMap.set(prData.prNumber, {
          number: prData.prNumber,
          commits: [],
          tickets: new Set(),
        });
      }

      const pr = prMap.get(prData.prNumber);
      prData.commits.forEach((sha) => {
        if (!pr.commits.includes(sha)) {
          pr.commits.push(sha);
        }
      });
      pr.tickets.add(ticket);
    });
  });

  return Array.from(prMap.values()).map((pr) => ({
    ...pr,
    tickets: Array.from(pr.tickets),
  }));
};

/**
 * Filter commits by selected JIRA tickets
 * @param {Array} commits - All commits
 * @param {Array<string>} selectedTickets - Array of selected ticket IDs
 * @param {Object} ticketIndex - Ticket index from buildTicketIndex
 * @returns {Array} Filtered commits that contain any of the selected tickets
 */
export const filterCommitsByTickets = (
  commits,
  selectedTickets,
  ticketIndex
) => {
  if (!selectedTickets || selectedTickets.length === 0) {
    return commits; // Return all commits if no tickets selected
  }

  // Get all commit SHAs that match selected tickets
  const matchingSHAs = new Set();

  selectedTickets.forEach((ticket) => {
    const ticketData = ticketIndex[ticket];
    if (!ticketData) return;

    // Add commits from PRs
    ticketData.prs.forEach((prData) => {
      prData.commits.forEach((sha) => matchingSHAs.add(sha));
    });

    // Add orphaned commits (commits with tickets but no PR)
    ticketData.orphanedCommits.forEach((sha) => matchingSHAs.add(sha));
  });

  // Filter commits that match any selected ticket
  return commits.filter((commit) => matchingSHAs.has(commit.sha));
};
