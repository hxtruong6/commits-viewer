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

      try {
        const [branch1Commits, branch2Commits] = await Promise.all([
          fetchAllCommitsAPI(repos, branch1, count),
          fetchAllCommitsAPI(repos, branch2, count),
        ]);

        set({
          branch1Commits,
          branch2Commits,
          branch1Loading: false,
          branch2Loading: false,
          branch1Error: null,
          branch2Error: null,
          paginationState: { page: 1, per_page: MAX_PER_PAGE },
          hasLoadedCommits: true,
        });
      } catch (error) {
        // Handle errors separately for each branch
        const errorMessage = error.message || "Failed to fetch commits";

        // Try to determine which branch failed (this is a simplification)
        // In a real scenario, you might want to track errors per branch more carefully
        set({
          branch1Loading: false,
          branch2Loading: false,
          branch1Error: errorMessage,
          branch2Error: errorMessage,
        });
      }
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

      try {
        const [newBranch1Commits, newBranch2Commits] = await Promise.all([
          fetchCommits(repos, branch1, { page, per_page: MAX_PER_PAGE }),
          fetchCommits(repos, branch2, { page, per_page: MAX_PER_PAGE }),
        ]);

        set((state) => ({
          branch1Commits: [...state.branch1Commits, ...newBranch1Commits],
          branch2Commits: [...state.branch2Commits, ...newBranch2Commits],
          branch1Loading: false,
          branch2Loading: false,
          branch1Error: null,
          branch2Error: null,
          paginationState: { ...state.paginationState, page },
        }));
      } catch (error) {
        const errorMessage = error.message || "Failed to load more commits";
        set({
          branch1Loading: false,
          branch2Loading: false,
          branch1Error: errorMessage,
          branch2Error: errorMessage,
        });
      }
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
