import { useEffect, useMemo, useState, useCallback } from "react";
import PropTypes from "prop-types";
import { Button, Empty, message } from "antd";
import { ReloadOutlined } from "@ant-design/icons";
import { SyncSelect } from "./SyncSelect";
import { CommitItem } from "./CommitItem";
import { CopyCherryCommitList } from "./CopyCherryCommitList";
import { SearchAndFilter } from "../components/SearchAndFilter";
import { StickyContextBar } from "../components/StickyContextBar";
import { PRSummary } from "../components/PRSummary";
import {
  DEFAULT_BRANCH_OPTIONS,
  STORAGE_KEYS,
  DEFAULT_COPY_FORMAT,
} from "../config/constants";
import { useCommitsStore } from "../stores/useCommitsStore";
import { useFilterStore } from "../stores/useFilterStore";
import { filterCommitsByTickets } from "../utils/ticketUtils";
import { formatCopyText } from "../utils/copyFormat";
import { getStorageItem } from "../utils/storage";

export const BranchItem = ({
  repos,
  branch,
  setBranch,
  commits,
  storageKey,
  hasError,
  targetBranch,
  isMaster,
  onJIRATicketClick,
  selectedTickets,
  setSelectedTickets,
  allCommitsForJIRA,
  sharedTicketIndex,
}) => {
  // Zustand stores
  const commitsStore = useCommitsStore();
  const filterStore = useFilterStore();

  // Get skip/pick lists from store
  const skipList = commitsStore.getSkipList(isMaster);
  const pickList = commitsStore.getPickList(isMaster);

  // Get filter state from store
  const filterState = filterStore.getFilterState(isMaster);
  const activePRFilter = filterStore.getActivePRFilter(isMaster);
  const selectedCommitSHAs = filterStore.getSelectedCommits(isMaster);

  // Local state for filtered commits (computed from commits + filters)
  const [filteredCommits, setFilteredCommits] = useState(commits);
  const [baseFilteredCommits, setBaseFilteredCommits] = useState(commits);
  const [clearFiltersTrigger, setClearFiltersTrigger] = useState(0);

  // Convert selected SHAs to indices for display
  const selectedCommitIndexs = useMemo(() => {
    return filteredCommits
      .map((commit, index) =>
        selectedCommitSHAs.includes(commit.sha) ? index : -1
      )
      .filter((index) => index !== -1);
  }, [filteredCommits, selectedCommitSHAs]);

  // Wrapper to apply PR filter and JIRA ticket filter on top of SearchAndFilter results
  const handleFilterChange = useCallback(
    (filtered) => {
      setBaseFilteredCommits(filtered);
      applyAllFilters(filtered);
    },
    [activePRFilter, selectedTickets, sharedTicketIndex]
  );

  // Apply all filters: PR filter + JIRA ticket filter
  const applyAllFilters = useCallback(
    (baseFiltered) => {
      let result = baseFiltered;

      // Apply JIRA ticket filter first (if tickets are selected)
      if (selectedTickets && selectedTickets.length > 0 && sharedTicketIndex) {
        result = filterCommitsByTickets(
          result,
          selectedTickets,
          sharedTicketIndex
        );
      }

      // Then apply PR filter if active
      if (activePRFilter) {
        result = result.filter((commit) => {
          const prMatch = commit.commit.message.match(/#(\d+)/);
          return prMatch && prMatch[1] === activePRFilter;
        });
      }

      setFilteredCommits(result);
    },
    [activePRFilter, selectedTickets, sharedTicketIndex]
  );

  // Re-apply filters when they change
  useEffect(() => {
    applyAllFilters(baseFilteredCommits);
  }, [activePRFilter, selectedTickets, baseFilteredCommits, applyAllFilters]);

  // Reset PR filter when commits change
  useEffect(() => {
    filterStore.setActivePRFilter(null, isMaster);
  }, [commits, isMaster]); // filterStore is stable, no need to include it

  // Clear selected commits when branch or commits change
  useEffect(() => {
    filterStore.clearSelection(isMaster);
  }, [branch, commits, isMaster]); // filterStore is stable, no need to include it

  // Map filtered commits to original indices for selection
  const filteredToOriginalMap = useMemo(() => {
    const map = new Map();
    filteredCommits.forEach((commit, filteredIndex) => {
      const originalIndex = commits.findIndex((c) => c.sha === commit.sha);
      if (originalIndex !== -1) {
        map.set(filteredIndex, originalIndex);
      }
    });
    return map;
  }, [filteredCommits, commits]);

  const shaList = useMemo(() => {
    // Use selected SHAs from store, sorted by commit order (newest first)
    return selectedCommitSHAs
      .map((sha) => {
        const commit = commits.find((c) => c.sha === sha);
        return commit ? sha : null;
      })
      .filter(Boolean)
      .sort((a, b) => {
        const indexA = commits.findIndex((c) => c.sha === a);
        const indexB = commits.findIndex((c) => c.sha === b);
        return indexB - indexA; // Newest first
      });
  }, [selectedCommitSHAs, commits]);

  // Prepare commits with pick/skip status for filtering
  const commitsWithStatus = useMemo(() => {
    return commits.map((commit) => ({
      ...commit,
      isPicked: pickList.includes(commit.sha),
      isSkipped: skipList.includes(commit.sha),
    }));
  }, [commits, pickList, skipList]);

  // Calculate counts for sticky bar
  const pickedCount = pickList.length;
  const excludedCount = skipList.length;
  const selectedCount = shaList.length;

  // Handle scroll to top
  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Handle clear all marked commits
  const handleClearAllMarked = useCallback(() => {
    commitsStore.clearAllPicked(isMaster);
  }, [commitsStore, isMaster]);

  // Handle clear all excluded commits
  const handleClearAllExcluded = useCallback(() => {
    commitsStore.clearAllSkipped(isMaster);
  }, [commitsStore, isMaster]);

  // Handle filter to marked commits
  const handleFilterToMarked = useCallback(() => {
    filterStore.setPickStatusFilter("picked", isMaster);
  }, [filterStore, isMaster]);

  // Handle filter to excluded commits
  const handleFilterToExcluded = useCallback(() => {
    filterStore.setPickStatusFilter("skipped", isMaster);
  }, [filterStore, isMaster]);

  // Handle copy all marked commands
  const handleCopyMarkedCommands = useCallback(() => {
    if (pickList.length === 0) {
      message.warning("No commits marked for cherry-picking");
      return;
    }

    const copyFormat = getStorageItem(
      STORAGE_KEYS.COPY_FORMAT,
      DEFAULT_COPY_FORMAT
    );

    // Sort commits by order (newest first) - same as CopyCherryCommitList
    const sortedPickList = pickList
      .map((sha) => {
        const commit = commits.find((c) => c.sha === sha);
        return commit ? sha : null;
      })
      .filter(Boolean)
      .sort((a, b) => {
        const indexA = commits.findIndex((c) => c.sha === a);
        const indexB = commits.findIndex((c) => c.sha === b);
        return indexB - indexA; // Newest first
      });

    const copyText = formatCopyText(sortedPickList, targetBranch, copyFormat);

    navigator.clipboard
      .writeText(copyText)
      .then(() => {
        message.success(
          `Copied ${sortedPickList.length} cherry-pick command(s) to clipboard`
        );
      })
      .catch(() => {
        message.error("Failed to copy to clipboard");
      });
  }, [pickList, commits, targetBranch]);

  // Handle clear filters - trigger SearchAndFilter's clear
  const handleClearFilters = () => {
    // Trigger external clear in SearchAndFilter
    setClearFiltersTrigger((prev) => prev + 1);
    // Clear filter state in store
    filterStore.clearFilters(isMaster);
    // Reset filtered commits
    setBaseFilteredCommits(commitsWithStatus);
    setFilteredCommits(commitsWithStatus);
  };

  // Handle PR filter
  const handlePRFilter = (prNumber) => {
    filterStore.setActivePRFilter(prNumber, isMaster);
  };

  const handleCheckboxClick = (indexVal, e) => {
    const commit = filteredCommits[indexVal];
    if (!commit) return;

    if (
      e.nativeEvent.shiftKey &&
      selectedCommitSHAs.length > 0 &&
      e.target.checked
    ) {
      // Find the last selected commit's index
      const lastSelectedSha = selectedCommitSHAs[selectedCommitSHAs.length - 1];
      const lastIndex = filteredCommits.findIndex(
        (c) => c.sha === lastSelectedSha
      );

      if (lastIndex !== -1) {
        const [start, end] = [
          Math.min(lastIndex, indexVal),
          Math.max(lastIndex, indexVal),
        ];
        // Select all commits in range
        for (let i = start; i <= end; i++) {
          const rangeCommit = filteredCommits[i];
          if (rangeCommit && !selectedCommitSHAs.includes(rangeCommit.sha)) {
            filterStore.toggleCommitSelection(rangeCommit.sha, isMaster);
          }
        }
      } else {
        // Fallback: just toggle this commit
        filterStore.toggleCommitSelection(commit.sha, isMaster);
      }
    } else {
      // Toggle single commit
      filterStore.toggleCommitSelection(commit.sha, isMaster);
    }
  };

  return (
    <div key={storageKey}>
      {/* Sticky Context Bar */}
      {commits.length > 0 && (
        <StickyContextBar
          searchText={filterState.searchText}
          statusFilter={filterState.statusFilter}
          pickStatusFilter={filterState.pickStatusFilter}
          selectedCount={selectedCount}
          pickedCount={pickedCount}
          excludedCount={excludedCount}
          totalCount={commits.length}
          filteredCount={filteredCommits.length}
          onClearFilters={handleClearFilters}
          onScrollToTop={handleScrollToTop}
          showScrollToTop={true}
          onClearAllMarked={handleClearAllMarked}
          onClearAllExcluded={handleClearAllExcluded}
          onFilterToMarked={handleFilterToMarked}
          onFilterToExcluded={handleFilterToExcluded}
          onCopyMarkedCommands={handleCopyMarkedCommands}
          targetBranch={targetBranch}
          isMaster={isMaster}
        />
      )}

      <div className="flex items-center space-x-4 mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm text-gray-600">
              Select branch to compare:
            </span>
          </div>
          <SyncSelect
            value={branch}
            setValue={setBranch}
            storageValueKey={storageKey}
            defaultReposOptions={DEFAULT_BRANCH_OPTIONS}
            className="w-full"
          />
        </div>
        {shaList.length > 0 && (
          <div className="flex flex-col items-end gap-2">
            <div className="px-3 py-1 bg-blue-100 text-blue-700 rounded-md font-medium">
              <span className="text-sm">
                <b>{shaList.length}</b> commit{shaList.length > 1 ? "s" : ""}{" "}
                selected
              </span>
            </div>
            <div className="flex gap-2">
              <Button
                type="primary"
                size="small"
                onClick={() => {
                  shaList.forEach((sha) => {
                    if (!pickList.includes(sha)) {
                      commitsStore.togglePick(sha, isMaster);
                    }
                  });
                  filterStore.clearSelection(isMaster);
                }}
              >
                Mark Selected
              </Button>
              <Button
                type="link"
                icon={<ReloadOutlined />}
                onClick={() => filterStore.clearSelection(isMaster)}
                size="small"
              >
                Clear Selection
              </Button>
              <CopyCherryCommitList
                shaList={shaList}
                targetBranch={targetBranch}
              />
            </div>
          </div>
        )}
      </div>
      {hasError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-700">
          <p className="font-medium mb-1">Error loading commits</p>
          <p className="text-sm mb-2">
            Unable to fetch commits for branch <strong>{branch}</strong>.
          </p>
          <p className="text-xs text-red-600">
            <strong>Possible causes:</strong> Branch doesn't exist, repository
            name is incorrect, network issue, or access denied. Please verify
            the branch name and repository, then try again.
          </p>
        </div>
      )}
      {commits.length === 0 && !hasError && (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            <div className="text-center">
              <p className="text-gray-600 mb-2">No commits to display</p>
              <p className="text-sm text-gray-500">
                {isMaster
                  ? "All commits in this branch already exist in the other branch. No cherry-pick needed - all commits are shared between both branches."
                  : "Select a branch and click 'Fetch Commits' to load commits."}
              </p>
            </div>
          }
        />
      )}

      {/* PR Summary */}
      {commits.length > 0 && (
        <PRSummary
          commits={commits}
          pickList={pickList}
          skipList={skipList}
          updateToPick={(sha) => commitsStore.togglePick(sha, isMaster)}
          updateToSkip={(sha) => commitsStore.toggleSkip(sha, isMaster)}
          isMaster={isMaster}
          targetBranch={targetBranch}
          onPRFilter={handlePRFilter}
          activePRFilter={activePRFilter}
          selectedTickets={selectedTickets}
          setSelectedTickets={setSelectedTickets}
          allCommitsForJIRA={allCommitsForJIRA}
          sharedTicketIndex={sharedTicketIndex}
        />
      )}

      {/* Search and Filter */}
      {commits.length > 0 && (
        <SearchAndFilter
          commits={commitsWithStatus}
          onFilterChange={handleFilterChange}
          isMaster={isMaster}
          externalClearTrigger={clearFiltersTrigger}
        />
      )}

      {/* Filtered Results Count */}
      {commits.length > 0 &&
        (filteredCommits.length !== commits.length ||
          activePRFilter ||
          (selectedTickets && selectedTickets.length > 0)) && (
          <div className="mb-3 text-sm text-gray-600 flex items-center gap-2 flex-wrap">
            <span>
              Showing <strong>{filteredCommits.length}</strong> of{" "}
              <strong>{commits.length}</strong> commits
            </span>
            {selectedTickets && selectedTickets.length > 0 && (
              <>
                <span>•</span>
                <span>
                  Filtered by {selectedTickets.length} JIRA ticket
                  {selectedTickets.length > 1 ? "s" : ""}
                </span>
              </>
            )}
            {activePRFilter && (
              <>
                <span>•</span>
                <span>Filtered by PR #{activePRFilter}</span>
                <Button
                  type="link"
                  size="small"
                  onClick={() => filterStore.setActivePRFilter(null, isMaster)}
                  className="p-0 h-auto"
                >
                  Clear PR filter
                </Button>
              </>
            )}
          </div>
        )}

      <div className="space-y-3">
        {filteredCommits.length === 0 && commits.length > 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <div className="text-center">
                <p className="text-gray-600 mb-2">
                  No commits match your filters
                </p>
                <p className="text-sm text-gray-500">
                  Try adjusting your search or filter criteria
                </p>
              </div>
            }
          />
        ) : (
          filteredCommits.map((commit, filteredIndex) => {
            // Find original index for selection tracking
            const originalIndex = commits.findIndex(
              (c) => c.sha === commit.sha
            );
            const displayIndex =
              originalIndex !== -1 ? originalIndex : filteredIndex;

            return (
              <CommitItem
                key={commit.sha}
                repos={repos}
                commit={commit}
                index={displayIndex}
                isDup={commit.isDup}
                isSkip={skipList.includes(commit.sha)}
                updateToSkip={() =>
                  commitsStore.toggleSkip(commit.sha, isMaster)
                }
                isPick={pickList.includes(commit.sha)}
                updateToPick={() =>
                  commitsStore.togglePick(commit.sha, isMaster)
                }
                targetBranch={targetBranch}
                isSelected={selectedCommitSHAs.includes(commit.sha)}
                onCheckboxChange={(e) => handleCheckboxClick(filteredIndex, e)}
                onJIRATicketClick={onJIRATicketClick}
                selectedTickets={selectedTickets}
              />
            );
          })
        )}
      </div>
    </div>
  );
};

BranchItem.propTypes = {
  repos: PropTypes.string.isRequired,
  branch: PropTypes.string.isRequired,
  setBranch: PropTypes.func.isRequired,
  commits: PropTypes.array.isRequired,
  storageKey: PropTypes.string.isRequired,
  hasError: PropTypes.bool,
  targetBranch: PropTypes.string.isRequired,
  isMaster: PropTypes.bool,
  onJIRATicketClick: PropTypes.func,
  selectedTickets: PropTypes.array,
  setSelectedTickets: PropTypes.func,
  allCommitsForJIRA: PropTypes.array,
  sharedTicketIndex: PropTypes.object,
};

BranchItem.defaultProps = {
  hasError: false,
  isMaster: false,
};
