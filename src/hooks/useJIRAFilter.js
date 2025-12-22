import { useState, useEffect, useMemo, useRef } from "react";
import { useLocalStorage } from "./useLocalStorage";
import { buildTicketIndex } from "../utils/ticketUtils";
import { STORAGE_KEYS } from "../config/constants";

/**
 * Hook for managing JIRA ticket filtering
 *
 * @param {Array} commits - All commits from both branches
 * @returns {Object} Filter state and methods
 */
export const useJIRAFilter = (commits) => {
  const [selectedTickets, setSelectedTickets] = useLocalStorage(
    STORAGE_KEYS.JIRA_FILTER_TICKETS,
    []
  );
  const [ticketIndex, setTicketIndex] = useState({});
  const prevCommitsHashRef = useRef("");

  // Build ticket index from commits (memoized)
  // Create a stable hash to detect actual commit changes
  const commitsHash = useMemo(() => {
    if (!commits || commits.length === 0) return "";
    // Use first 20 commit SHAs as a hash to detect changes
    return commits
      .slice(0, 20)
      .map((c) => c.sha)
      .join(",");
  }, [commits]);

  useEffect(() => {
    // Only rebuild if commits actually changed (detected by hash)
    if (commitsHash === prevCommitsHashRef.current) {
      return;
    }

    if (!commits || commits.length === 0) {
      setTicketIndex((prevIndex) => {
        if (Object.keys(prevIndex).length > 0) {
          return {};
        }
        return prevIndex;
      });
      prevCommitsHashRef.current = "";
      return;
    }

    const index = buildTicketIndex(commits);
    setTicketIndex((prevIndex) => {
      const prevIndexKeys = Object.keys(prevIndex).sort().join(",");
      const newIndexKeys = Object.keys(index).sort().join(",");

      // Only update if the index actually changed
      if (newIndexKeys !== prevIndexKeys) {
        return index;
      }
      return prevIndex;
    });

    prevCommitsHashRef.current = commitsHash;
  }, [commits, commitsHash]);

  // Get available tickets (sorted)
  const availableTickets = useMemo(() => {
    return Object.keys(ticketIndex).sort();
  }, [ticketIndex]);

  // Clear filter function
  const clearFilter = () => {
    setSelectedTickets([]);
  };

  // Clean up selected tickets when ticket index changes (remove tickets that no longer exist)
  // Use refs to track state and prevent infinite loops
  const prevTicketIndexKeysRefForCleanup = useRef("");
  const selectedTicketsRef = useRef(selectedTickets);
  const setSelectedTicketsRef = useRef(setSelectedTickets);

  // Keep refs in sync with current values
  useEffect(() => {
    selectedTicketsRef.current = selectedTickets;
  }, [selectedTickets]);

  useEffect(() => {
    setSelectedTicketsRef.current = setSelectedTickets;
  }, [setSelectedTickets]);

  useEffect(() => {
    const ticketIndexKeys = Object.keys(ticketIndex).sort().join(",");

    // Only run cleanup if ticketIndex actually changed and we have selected tickets
    if (
      ticketIndexKeys !== prevTicketIndexKeysRefForCleanup.current &&
      ticketIndexKeys.length > 0 &&
      selectedTicketsRef.current.length > 0
    ) {
      // Check if any selected tickets still exist in new commits
      const existingTickets = selectedTicketsRef.current.filter(
        (ticket) => ticketIndex[ticket]
      );

      // Only update if there's an actual change
      if (existingTickets.length !== selectedTicketsRef.current.length) {
        setSelectedTicketsRef.current(existingTickets);
      }

      prevTicketIndexKeysRefForCleanup.current = ticketIndexKeys;
    } else if (ticketIndexKeys !== prevTicketIndexKeysRefForCleanup.current) {
      // Update ref even if no cleanup needed
      prevTicketIndexKeysRefForCleanup.current = ticketIndexKeys;
    }
  }, [ticketIndex]); // Only depend on ticketIndex - setter is accessed via ref

  return {
    selectedTickets,
    setSelectedTickets,
    availableTickets,
    ticketIndex,
    clearFilter,
  };
};
