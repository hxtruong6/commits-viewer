/**
 * Application constants and configuration
 * Centralized location for all hardcoded values
 */

export const GITHUB_ORG = "32S-Dental";
export const JIRA_BASE_URL = "https://frontierco.atlassian.net/browse";
export const GITHUB_BASE_URL = "https://github.com";

// Storage keys
export const STORAGE_KEYS = {
  REPOS: "REPOS",
  PER_PAGE: "PER_PAGE",
  BRANCH1: "BRANCH1",
  BRANCH2: "BRANCH2",
  SKIP_DEVELOP: "SKIP_DEVELOP",
  SKIP_MASTER: "SKIP_MASTER",
  PICK_DEVELOP: "PICK_DEVELOP",
  PICK_MASTER: "PICK_MASTER",
  JIRA_FILTER_TICKETS: "JIRA_FILTER_TICKETS",
  COPY_FORMAT: "COPY_FORMAT",
};

// Copy format options
export const COPY_FORMAT_OPTIONS = {
  FULL: "full", // git checkout + git cherry-pick
  CHERRY_PICK_ONLY: "cherry-pick-only", // git cherry-pick only
  HASHES_ONLY: "hashes-only", // just the commit hashes
};

export const DEFAULT_COPY_FORMAT = COPY_FORMAT_OPTIONS.FULL;

// Default values
export const DEFAULT_REPOS = "frontend";
export const DEFAULT_BRANCH = "develop";
export const DEFAULT_PER_PAGE = 100;

// Options
export const DEFAULT_REPOS_OPTIONS = [
  "frontend",
  "virtualsmile",
  "hy-genius",
  "api",
  "schedulers",
];

export const DEFAULT_BRANCH_OPTIONS = ["develop", "master"];

export const PER_PAGE_OPTIONS = [50, 100, 250, 500];

// API configuration
export const GITHUB_API_BASE_URL = "https://api.github.com";
export const MAX_PER_PAGE = 100; // GitHub API limit

// JIRA ticket regex patterns
// Updated to match: FRONT-342, FRON-342, FRONT 342, FRON 342, and in branch names like FRONT-342-...
export const JIRA_REGEX = /(FRON[T]?[-\s]?\d+)/gi;
export const PR_REGEX = /#(\d+)/;
