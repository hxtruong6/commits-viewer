import { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { Button, Tooltip, Empty } from "antd";
import { ReloadOutlined, QuestionCircleOutlined } from "@ant-design/icons";
import { SyncSelect } from "./SyncSelect";
import { CommitItem } from "./CommitItem";
import { CopyCherryCommitList } from "./CopyCherryCommitList";
import { SearchAndFilter } from "../components/SearchAndFilter";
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
}) => {
  const [selectedCommitIndexs, setSelectedCommitIndexs] = useState([]);
  const [filteredCommits, setFilteredCommits] = useState(commits);

  // Update filtered commits when commits change
  useEffect(() => {
    setFilteredCommits(commits);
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
      <div className="flex items-center space-x-4 mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm text-gray-600">
              Select branch to compare:
            </span>
            <Tooltip title="Choose which branch to compare. Commits unique to this branch will be shown.">
              <QuestionCircleOutlined className="text-gray-400 text-xs" />
            </Tooltip>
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
              <Tooltip title="Clear all selected commits">
                <Button
                  type="link"
                  icon={<ReloadOutlined />}
                  onClick={() => setSelectedCommitIndexs([])}
                  size="small"
                >
                  Clear Selection
                </Button>
              </Tooltip>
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
          <p className="text-sm">
            Unable to fetch commits for branch <strong>{branch}</strong>. Please
            verify the branch name exists in the repository.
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
                  ? "This branch has no unique commits, or all commits are duplicates."
                  : "Select a branch and click 'Fetch Commits' to load commits."}
              </p>
            </div>
          }
        />
      )}

      {/* PR Summary */}
      {commits.length > 0 && (
        <PRSummary commits={commits} pickList={pickList} skipList={skipList} />
      )}

      {/* Search and Filter */}
      {commits.length > 0 && (
        <SearchAndFilter
          commits={commitsWithStatus}
          onFilterChange={setFilteredCommits}
          searchPlaceholder="Search by commit message, PR number, author, or SHA..."
        />
      )}

      {/* Filtered Results Count */}
      {commits.length > 0 && filteredCommits.length !== commits.length && (
        <div className="mb-3 text-sm text-gray-600">
          Showing <strong>{filteredCommits.length}</strong> of{" "}
          <strong>{commits.length}</strong> commits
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
};

BranchItem.defaultProps = {
  hasError: false,
  isMaster: false,
};
