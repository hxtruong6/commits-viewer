import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import {
  getStorageItem,
  setStorageItem,
  getStorageString,
  setStorageString,
} from "../utils/storage";
import {
  fetchAllCommits as fetchAllCommitsAPI,
  fetchCommits,
} from "../services/githubService";
import {
  STORAGE_KEYS,
  DEFAULT_REPOS,
  DEFAULT_BRANCH,
  DEFAULT_PER_PAGE,
  MAX_PER_PAGE,
} from "../config/constants";

/**
 * Zustand store for managing commits, branches, and skip/pick lists
 * Integrates with localStorage for persistence
 */
export const useCommitsStore = create(
  subscribeWithSelector((set, get) => ({
    // Configuration state (persisted to localStorage)
    repos: getStorageString(STORAGE_KEYS.REPOS, DEFAULT_REPOS),
    branch1: getStorageString(STORAGE_KEYS.BRANCH1, DEFAULT_BRANCH),
    branch2: getStorageString(STORAGE_KEYS.BRANCH2, DEFAULT_BRANCH),
    perPage: getStorageItem(STORAGE_KEYS.PER_PAGE, DEFAULT_PER_PAGE),

    // Commits data
    branch1Commits: [],
    branch2Commits: [],
    branch1Loading: false,
    branch2Loading: false,
    branch1Error: null,
    branch2Error: null,

    // Skip/Pick lists (persisted to localStorage)
    skipDevelop: getStorageItem(STORAGE_KEYS.SKIP_DEVELOP, []),
    skipMaster: getStorageItem(STORAGE_KEYS.SKIP_MASTER, []),
    pickDevelop: getStorageItem(STORAGE_KEYS.PICK_DEVELOP, []),
    pickMaster: getStorageItem(STORAGE_KEYS.PICK_MASTER, []),

    // Pagination state
    paginationState: {
      page: 1,
      per_page: MAX_PER_PAGE,
    },

    // Track if commits have been loaded at least once
    hasLoadedCommits: false,

    // Actions: Configuration setters (with localStorage sync)
    setRepos: (repos) => {
      setStorageString(STORAGE_KEYS.REPOS, repos);
      set({ repos });
    },

    setBranch1: (branch) => {
      setStorageString(STORAGE_KEYS.BRANCH1, branch);
      set({ branch1: branch });
    },

    setBranch2: (branch) => {
      setStorageString(STORAGE_KEYS.BRANCH2, branch);
      set({ branch2: branch });
    },

    setPerPage: (perPage) => {
      setStorageItem(STORAGE_KEYS.PER_PAGE, perPage);
      set({ perPage });
    },

    // Actions: Fetch commits
    fetchAllCommits: async (totalCount) => {
      const { repos, branch1, branch2 } = get();

      if (!repos || !branch1 || !branch2) {
        return;
      }

      const count = Math.min(totalCount || get().perPage, 500);

      // Set loading states
      set({
        branch1Loading: true,
        branch2Loading: true,
        branch1Error: null,
        branch2Error: null,
      });

      // Use Promise.allSettled to handle each branch independently
      // This allows one branch to succeed even if the other fails
      const results = await Promise.allSettled([
        fetchAllCommitsAPI(repos, branch1, count),
        fetchAllCommitsAPI(repos, branch2, count),
      ]);

      // Process results for branch1
      let branch1Commits = [];
      let branch1Error = null;
      if (results[0].status === "fulfilled") {
        branch1Commits = results[0].value;
      } else {
        branch1Error =
          results[0].reason?.message ||
          "Failed to fetch commits. Branch may not exist.";
      }

      // Process results for branch2
      let branch2Commits = [];
      let branch2Error = null;
      if (results[1].status === "fulfilled") {
        branch2Commits = results[1].value;
      } else {
        branch2Error =
          results[1].reason?.message ||
          "Failed to fetch commits. Branch may not exist.";
      }

      // Update state with results (allowing partial success)
      set({
        branch1Commits,
        branch2Commits,
        branch1Loading: false,
        branch2Loading: false,
        branch1Error,
        branch2Error,
        paginationState: { page: 1, per_page: MAX_PER_PAGE },
        // Mark as loaded if at least one branch succeeded
        hasLoadedCommits:
          results[0].status === "fulfilled" ||
          results[1].status === "fulfilled",
      });
    },

    // Actions: Load more commits (pagination)
    loadMoreCommits: async (page) => {
      const { repos, branch1, branch2 } = get();

      if (!repos || !branch1 || !branch2) {
        return;
      }

      set({
        branch1Loading: true,
        branch2Loading: true,
        branch1Error: null,
        branch2Error: null,
      });

      // Use Promise.allSettled to handle each branch independently
      const results = await Promise.allSettled([
        fetchCommits(repos, branch1, { page, per_page: MAX_PER_PAGE }),
        fetchCommits(repos, branch2, { page, per_page: MAX_PER_PAGE }),
      ]);

      // Process results for branch1
      let newBranch1Commits = [];
      let branch1Error = null;
      if (results[0].status === "fulfilled") {
        newBranch1Commits = results[0].value;
      } else {
        branch1Error =
          results[0].reason?.message ||
          "Failed to load more commits. Branch may not exist.";
      }

      // Process results for branch2
      let newBranch2Commits = [];
      let branch2Error = null;
      if (results[1].status === "fulfilled") {
        newBranch2Commits = results[1].value;
      } else {
        branch2Error =
          results[1].reason?.message ||
          "Failed to load more commits. Branch may not exist.";
      }

      // Update state with results (allowing partial success)
      set((state) => ({
        branch1Commits:
          newBranch1Commits.length > 0
            ? [...state.branch1Commits, ...newBranch1Commits]
            : state.branch1Commits,
        branch2Commits:
          newBranch2Commits.length > 0
            ? [...state.branch2Commits, ...newBranch2Commits]
            : state.branch2Commits,
        branch1Loading: false,
        branch2Loading: false,
        branch1Error: branch1Error || state.branch1Error,
        branch2Error: branch2Error || state.branch2Error,
        paginationState: { ...state.paginationState, page },
      }));
    },

    // Actions: Toggle skip/pick
    toggleSkip: (sha, isMaster) => {
      const state = get();
      const skipList = isMaster ? state.skipMaster : state.skipDevelop;
      const storageKey = isMaster
        ? STORAGE_KEYS.SKIP_MASTER
        : STORAGE_KEYS.SKIP_DEVELOP;

      const newSkipList = skipList.includes(sha)
        ? skipList.filter((a) => a !== sha)
        : [...skipList, sha];

      setStorageItem(storageKey, newSkipList);

      if (isMaster) {
        set({ skipMaster: newSkipList });
      } else {
        set({ skipDevelop: newSkipList });
      }
    },

    togglePick: (sha, isMaster) => {
      const state = get();
      const pickList = isMaster ? state.pickMaster : state.pickDevelop;
      const storageKey = isMaster
        ? STORAGE_KEYS.PICK_MASTER
        : STORAGE_KEYS.PICK_DEVELOP;

      const newPickList = pickList.includes(sha)
        ? pickList.filter((a) => a !== sha)
        : [...pickList, sha];

      setStorageItem(storageKey, newPickList);

      if (isMaster) {
        set({ pickMaster: newPickList });
      } else {
        set({ pickDevelop: newPickList });
      }
    },

    // Helper: Get skip/pick lists for a branch
    getSkipList: (isMaster) => {
      return isMaster ? get().skipMaster : get().skipDevelop;
    },

    getPickList: (isMaster) => {
      return isMaster ? get().pickMaster : get().pickDevelop;
    },

    // Helper: Check if commit is skipped/picked
    isSkipped: (sha, isMaster) => {
      const skipList = isMaster ? get().skipMaster : get().skipDevelop;
      return skipList.includes(sha);
    },

    isPicked: (sha, isMaster) => {
      const pickList = isMaster ? get().pickMaster : get().pickDevelop;
      return pickList.includes(sha);
    },

    // Actions: Clear all picked/skipped commits
    clearAllPicked: (isMaster) => {
      const storageKey = isMaster
        ? STORAGE_KEYS.PICK_MASTER
        : STORAGE_KEYS.PICK_DEVELOP;
      setStorageItem(storageKey, []);
      if (isMaster) {
        set({ pickMaster: [] });
      } else {
        set({ pickDevelop: [] });
      }
    },

    clearAllSkipped: (isMaster) => {
      const storageKey = isMaster
        ? STORAGE_KEYS.SKIP_MASTER
        : STORAGE_KEYS.SKIP_DEVELOP;
      setStorageItem(storageKey, []);
      if (isMaster) {
        set({ skipMaster: [] });
      } else {
        set({ skipDevelop: [] });
      }
    },

    // Reset state
    reset: () => {
      set({
        branch1Commits: [],
        branch2Commits: [],
        branch1Loading: false,
        branch2Loading: false,
        branch1Error: null,
        branch2Error: null,
        paginationState: { page: 1, per_page: MAX_PER_PAGE },
        hasLoadedCommits: false,
      });
    },
  }))
);
