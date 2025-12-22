import { useEffect, useMemo, useState, useCallback } from "react";
import PropTypes from "prop-types";
import { Button, Empty } from "antd";
import { ReloadOutlined } from "@ant-design/icons";
import { SyncSelect } from "./SyncSelect";
import { CommitItem } from "./CommitItem";
import { CopyCherryCommitList } from "./CopyCherryCommitList";
import { SearchAndFilter } from "../components/SearchAndFilter";
import { StickyContextBar } from "../components/StickyContextBar";
import { PRSummary } from "../components/PRSummary";
import { DEFAULT_BRANCH_OPTIONS } from "../config/constants";

export const BranchItem = ({
  repos,
  updateToSkip,
  updateToPick,
  branch,
  setBranch,
  commits,
  skipList,
  pickList,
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
  const [selectedCommitIndexs, setSelectedCommitIndexs] = useState([]);
  const [filteredCommits, setFilteredCommits] = useState(commits);
  const [baseFilteredCommits, setBaseFilteredCommits] = useState(commits);
  const [filterState, setFilterState] = useState({
    searchText: "",
    statusFilter: "all",
    pickStatusFilter: "all",
  });
  const [clearFiltersTrigger, setClearFiltersTrigger] = useState(0);
  const [activePRFilter, setActivePRFilter] = useState(null);

  // Wrapper to apply PR filter on top of SearchAndFilter results
  const handleFilterChange = useCallback(
    (filtered) => {
      setBaseFilteredCommits(filtered);
      // Apply PR filter if active
      if (activePRFilter) {
        const prFiltered = filtered.filter((commit) => {
          const prMatch = commit.commit.message.match(/#(\d+)/);
          return prMatch && prMatch[1] === activePRFilter;
        });
        setFilteredCommits(prFiltered);
      } else {
        setFilteredCommits(filtered);
      }
    },
    [activePRFilter]
  );

  // Re-apply PR filter when it changes
  useEffect(() => {
    if (activePRFilter) {
      const prFiltered = baseFilteredCommits.filter((commit) => {
        const prMatch = commit.commit.message.match(/#(\d+)/);
        return prMatch && prMatch[1] === activePRFilter;
      });
      setFilteredCommits(prFiltered);
    } else {
      setFilteredCommits(baseFilteredCommits);
    }
  }, [activePRFilter, baseFilteredCommits]);

  // Reset PR filter when commits change
  useEffect(() => {
    setActivePRFilter(null);
  }, [commits]);

  useEffect(() => {
    // Clear selected commits when branch or commits change
    setSelectedCommitIndexs([]);
  }, [branch, commits]);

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
    return selectedCommitIndexs
      .sort((a, b) => b - a)
      .map((index) => {
        // Convert filtered index to original commit
        const originalIndex = filteredToOriginalMap.get(index);
        return originalIndex !== undefined
          ? commits[originalIndex]?.sha
          : filteredCommits[index]?.sha;
      })
      .filter(Boolean);
  }, [selectedCommitIndexs, commits, filteredCommits, filteredToOriginalMap]);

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

  // Handle clear filters - trigger SearchAndFilter's clear
  const handleClearFilters = () => {
    // Trigger external clear in SearchAndFilter
    setClearFiltersTrigger((prev) => prev + 1);
    // Reset filter state
    setFilterState({
      searchText: "",
      statusFilter: "all",
      pickStatusFilter: "all",
    });
    // Clear PR filter
    setActivePRFilter(null);
    // Reset filtered commits
    setBaseFilteredCommits(commitsWithStatus);
    setFilteredCommits(commitsWithStatus);
  };

  // Handle PR filter
  const handlePRFilter = (prNumber) => {
    setActivePRFilter(prNumber);
  };

  const handleCheckboxClick = (indexVal, e) => {
    if (
      e.nativeEvent.shiftKey &&
      selectedCommitIndexs.length > 0 &&
      e.target.checked
    ) {
      const lastIndex = selectedCommitIndexs[selectedCommitIndexs.length - 1];
      const [start, end] = [
        Math.min(lastIndex, indexVal),
        Math.max(lastIndex, indexVal),
      ];
      const range = Array.from(
        { length: end - start + 1 },
        (_, i) => start + i
      );
      setSelectedCommitIndexs((prev) => {
        // union of old selection + new range
        const merged = new Set([...prev, ...range]);
        return Array.from(merged);
      });
    } else {
      if (e.target.checked) {
        setSelectedCommitIndexs((prev) => [...prev, indexVal]);
      } else {
        setSelectedCommitIndexs((prev) => prev.filter((ii) => ii !== indexVal));
      }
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
                      updateToPick(sha, isMaster);
                    }
                  });
                  setSelectedCommitIndexs([]);
                }}
              >
                Mark Selected
              </Button>
              <Button
                type="link"
                icon={<ReloadOutlined />}
                onClick={() => setSelectedCommitIndexs([])}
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
          updateToPick={updateToPick}
          updateToSkip={updateToSkip}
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
          onFilterStateChange={setFilterState}
          externalClearTrigger={clearFiltersTrigger}
        />
      )}

      {/* Filtered Results Count */}
      {commits.length > 0 &&
        (filteredCommits.length !== commits.length || activePRFilter) && (
          <div className="mb-3 text-sm text-gray-600 flex items-center gap-2">
            <span>
              Showing <strong>{filteredCommits.length}</strong> of{" "}
              <strong>{commits.length}</strong> commits
            </span>
            {activePRFilter && (
              <>
                <span>•</span>
                <span>Filtered by PR #{activePRFilter}</span>
                <Button
                  type="link"
                  size="small"
                  onClick={() => setActivePRFilter(null)}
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
                updateToSkip={() => updateToSkip(commit.sha, isMaster)}
                isPick={pickList.includes(commit.sha)}
                updateToPick={() => updateToPick(commit.sha, isMaster)}
                targetBranch={targetBranch}
                isSelected={selectedCommitIndexs.includes(filteredIndex)}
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
  updateToSkip: PropTypes.func.isRequired,
  updateToPick: PropTypes.func.isRequired,
  branch: PropTypes.string.isRequired,
  setBranch: PropTypes.func.isRequired,
  commits: PropTypes.array.isRequired,
  skipList: PropTypes.array.isRequired,
  pickList: PropTypes.array.isRequired,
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
