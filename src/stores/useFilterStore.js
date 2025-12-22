import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { getStorageItem, setStorageItem } from "../utils/storage";
import { STORAGE_KEYS } from "../config/constants";
import { buildTicketIndex } from "../utils/ticketUtils";

/**
 * Zustand store for managing filters, search, and selection state
 * Integrates with localStorage for JIRA filter persistence
 */
export const useFilterStore = create(
  subscribeWithSelector((set, get) => ({
    // JIRA Filter State (persisted to localStorage)
    selectedTickets: getStorageItem(STORAGE_KEYS.JIRA_FILTER_TICKETS, []),
    ticketIndex: {},
    recentTickets: getStorageItem("JIRA_RECENT_TICKETS", []), // Track recently used tickets

    // Search & Filter State (per branch or global)
    // Using branch-specific keys to support different filters per branch
    searchTextBranch1: "",
    searchTextBranch2: "",
    statusFilterBranch1: "all",
    statusFilterBranch2: "all",
    pickStatusFilterBranch1: "all",
    pickStatusFilterBranch2: "all",
    activePRFilterBranch1: null,
    activePRFilterBranch2: null,

    // Commit Selection State (per branch)
    selectedCommitsBranch1: [],
    selectedCommitsBranch2: [],

    // Actions: JIRA Filter
    setSelectedTickets: (tickets) => {
      setStorageItem(STORAGE_KEYS.JIRA_FILTER_TICKETS, tickets);
      set({ selectedTickets: tickets });
    },

    addTicket: (ticket) => {
      const { selectedTickets, recentTickets } = get();
      if (!selectedTickets.includes(ticket)) {
        const newTickets = [...selectedTickets, ticket];
        setStorageItem(STORAGE_KEYS.JIRA_FILTER_TICKETS, newTickets);
        set({ selectedTickets: newTickets });
      }

      // Track recent tickets (keep last 10)
      const updatedRecent = [
        ticket,
        ...recentTickets.filter((t) => t !== ticket),
      ].slice(0, 10);
      setStorageItem("JIRA_RECENT_TICKETS", updatedRecent);
      set({ recentTickets: updatedRecent });
    },

    removeTicket: (ticket) => {
      const { selectedTickets } = get();
      const newTickets = selectedTickets.filter((t) => t !== ticket);
      setStorageItem(STORAGE_KEYS.JIRA_FILTER_TICKETS, newTickets);
      set({ selectedTickets: newTickets });
    },

    clearJIRAFilter: () => {
      setStorageItem(STORAGE_KEYS.JIRA_FILTER_TICKETS, []);
      set({ selectedTickets: [] });
    },

    // Update ticket index from commits
    updateTicketIndex: (commits) => {
      if (!commits || commits.length === 0) {
        set({ ticketIndex: {} });
        return;
      }

      const index = buildTicketIndex(commits);
      set({ ticketIndex: index });
    },

    // Get available tickets (sorted alphabetically)
    getAvailableTickets: () => {
      const { ticketIndex } = get();
      const tickets = Object.keys(ticketIndex);

      return tickets.sort((a, b) => a.localeCompare(b));
    },

    // Get popular tickets (top N by PR count, then sorted alphabetically)
    getPopularTickets: (limit = 5) => {
      const { ticketIndex } = get();
      const tickets = Object.keys(ticketIndex);

      return tickets
        .map((ticket) => ({
          ticket,
          prCount: ticketIndex[ticket]?.prs?.length || 0,
          commitCount: ticketIndex[ticket]?.totalCommits || 0,
        }))
        .filter((t) => t.prCount > 0 || t.commitCount > 0)
        .sort((a, b) => {
          // Sort by PR count first
          if (b.prCount !== a.prCount) {
            return b.prCount - a.prCount;
          }
          // Then by commit count
          if (b.commitCount !== a.commitCount) {
            return b.commitCount - a.commitCount;
          }
          // Finally, sort alphabetically
          return a.ticket.localeCompare(b.ticket);
        })
        .slice(0, limit)
        .map((t) => t.ticket)
        .sort((a, b) => a.localeCompare(b)); // Final alphabetical sort
    },

    // Get recent tickets
    getRecentTickets: () => {
      return get().recentTickets;
    },

    // Actions: Search & Filter (branch-specific)
    setSearchText: (text, isMaster) => {
      if (isMaster) {
        set({ searchTextBranch2: text });
      } else {
        set({ searchTextBranch1: text });
      }
    },

    getSearchText: (isMaster) => {
      return isMaster ? get().searchTextBranch2 : get().searchTextBranch1;
    },

    setStatusFilter: (filter, isMaster) => {
      if (isMaster) {
        set({ statusFilterBranch2: filter });
      } else {
        set({ statusFilterBranch1: filter });
      }
    },

    getStatusFilter: (isMaster) => {
      return isMaster ? get().statusFilterBranch2 : get().statusFilterBranch1;
    },

    setPickStatusFilter: (filter, isMaster) => {
      if (isMaster) {
        set({ pickStatusFilterBranch2: filter });
      } else {
        set({ pickStatusFilterBranch1: filter });
      }
    },

    getPickStatusFilter: (isMaster) => {
      return isMaster
        ? get().pickStatusFilterBranch2
        : get().pickStatusFilterBranch1;
    },

    setActivePRFilter: (prNumber, isMaster) => {
      if (isMaster) {
        set({ activePRFilterBranch2: prNumber });
      } else {
        set({ activePRFilterBranch1: prNumber });
      }
    },

    getActivePRFilter: (isMaster) => {
      return isMaster
        ? get().activePRFilterBranch2
        : get().activePRFilterBranch1;
    },

    // Actions: Commit Selection (branch-specific)
    toggleCommitSelection: (sha, isMaster) => {
      const state = get();
      const selectedList = isMaster
        ? state.selectedCommitsBranch2
        : state.selectedCommitsBranch1;

      const newSelection = selectedList.includes(sha)
        ? selectedList.filter((s) => s !== sha)
        : [...selectedList, sha];

      if (isMaster) {
        set({ selectedCommitsBranch2: newSelection });
      } else {
        set({ selectedCommitsBranch1: newSelection });
      }
    },

    selectCommitRange: (startSha, endSha, isMaster) => {
      // This would need commit list to determine range
      // For now, just a placeholder - can be implemented when needed
      console.warn("selectCommitRange not yet implemented");
    },

    clearSelection: (isMaster) => {
      if (isMaster) {
        set({ selectedCommitsBranch2: [] });
      } else {
        set({ selectedCommitsBranch1: [] });
      }
    },

    getSelectedCommits: (isMaster) => {
      return isMaster
        ? get().selectedCommitsBranch2
        : get().selectedCommitsBranch1;
    },

    // Clear all filters for a branch
    clearFilters: (isMaster) => {
      if (isMaster) {
        set({
          searchTextBranch2: "",
          statusFilterBranch2: "all",
          pickStatusFilterBranch2: "all",
          activePRFilterBranch2: null,
          selectedCommitsBranch2: [],
        });
      } else {
        set({
          searchTextBranch1: "",
          statusFilterBranch1: "all",
          pickStatusFilterBranch1: "all",
          activePRFilterBranch1: null,
          selectedCommitsBranch1: [],
        });
      }
    },

    // Get filter state object for a branch (for components that need it)
    getFilterState: (isMaster) => {
      const state = get();
      if (isMaster) {
        return {
          searchText: state.searchTextBranch2,
          statusFilter: state.statusFilterBranch2,
          pickStatusFilter: state.pickStatusFilterBranch2,
        };
      } else {
        return {
          searchText: state.searchTextBranch1,
          statusFilter: state.statusFilterBranch1,
          pickStatusFilter: state.pickStatusFilterBranch1,
        };
      }
    },

    setFilterState: (filterState, isMaster) => {
      if (isMaster) {
        set({
          searchTextBranch2: filterState.searchText || "",
          statusFilterBranch2: filterState.statusFilter || "all",
          pickStatusFilterBranch2: filterState.pickStatusFilter || "all",
        });
      } else {
        set({
          searchTextBranch1: filterState.searchText || "",
          statusFilterBranch1: filterState.statusFilter || "all",
          pickStatusFilterBranch1: filterState.pickStatusFilter || "all",
        });
      }
    },
  }))
);
