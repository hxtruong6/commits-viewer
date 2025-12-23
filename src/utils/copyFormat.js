/**
 * Utility functions for formatting copy text based on user preferences
 */

import { COPY_FORMAT_OPTIONS } from "../config/constants";

/**
 * Format commit hashes for copying based on the selected format
 * @param {string[]} hashes - Array of commit hashes
 * @param {string} targetBranch - Target branch name
 * @param {string} format - Copy format (full, cherry-pick-only, hashes-only)
 * @returns {string} Formatted text to copy
 */
export const formatCopyText = (hashes, targetBranch, format) => {
  if (!hashes || hashes.length === 0) {
    return "";
  }

  const hashesString = hashes.join(" ");

  switch (format) {
    case COPY_FORMAT_OPTIONS.FULL:
      return `git checkout ${targetBranch}\ngit cherry-pick ${hashesString}`;

    case COPY_FORMAT_OPTIONS.CHERRY_PICK_ONLY:
      return `git cherry-pick ${hashesString}`;

    case COPY_FORMAT_OPTIONS.HASHES_ONLY:
      return hashesString;

    default:
      // Default to full format
      return `git checkout ${targetBranch}\ngit cherry-pick ${hashesString}`;
  }
};

/**
 * Get the display name for a copy format
 * @param {string} format - Copy format
 * @returns {string} Display name
 */
export const getCopyFormatDisplayName = (format) => {
  switch (format) {
    case COPY_FORMAT_OPTIONS.FULL:
      return "Full Command (checkout + cherry-pick)";
    case COPY_FORMAT_OPTIONS.CHERRY_PICK_ONLY:
      return "Cherry-Pick Only";
    case COPY_FORMAT_OPTIONS.HASHES_ONLY:
      return "Hashes Only";
    default:
      return "Full Command";
  }
};
