import { useState, useEffect } from "react";
import PropTypes from "prop-types";
import {
  Card,
  Tag,
  Space,
  Tooltip,
  Button,
  Dropdown,
  message,
  Empty,
} from "antd";
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  DownOutlined,
  UpOutlined,
  CopyOutlined,
  StarFilled,
  StarOutlined,
  CloseCircleFilled,
  MoreOutlined,
  FilterOutlined,
} from "@ant-design/icons";
import { PR_REGEX } from "../config/constants";
import copy from "copy-to-clipboard";
import { useJIRAFilter } from "../hooks/useJIRAFilter";
import { usePRFilter } from "../hooks/usePRFilter";
import { JIRAFilterSelector } from "./JIRAFilterSelector";

/**
 * Extract PR numbers from commits
 */
const extractPRs = (commits) => {
  const prMap = new Map();

  commits.forEach((commit) => {
    const prMatch = commit.commit.message.match(PR_REGEX);
    if (prMatch) {
      const prNumber = prMatch[1];
      if (!prMap.has(prNumber)) {
        prMap.set(prNumber, {
          number: prNumber,
          commits: [],
          isPicked: false,
          isSkipped: false,
        });
      }
      const prInfo = prMap.get(prNumber);
      prInfo.commits.push(commit.sha);
    }
  });

  return Array.from(prMap.values());
};

/**
 * PR Summary Component
 * Shows which PRs are picked, skipped, or not selected
 * Uses collapsible sections and search for better UX with many PRs
 */
export const PRSummary = ({
  commits,
  pickList,
  skipList,
  updateToPick,
  updateToSkip,
  isMaster,
  targetBranch,
  onPRFilter,
  activePRFilter,
  selectedTickets,
  setSelectedTickets,
  allCommitsForJIRA, // Combined commits from both branches for accurate ticket indexing
  sharedTicketIndex, // Optional: pre-built ticket index from parent
}) => {
  const [expandedSections, setExpandedSections] = useState({
    picked: true,
    skipped: true,
    notSelected: false, // Collapsed by default for large lists
  });
  // Initialize showAllPRs - will be updated based on hasActionPRs after we calculate it
  const [showAllPRs, setShowAllPRs] = useState(false);

  // Use shared ticket index if provided, otherwise build from commits
  // If allCommitsForJIRA is provided, use that for more accurate indexing
  const commitsForIndexing = allCommitsForJIRA || commits;
  const jiraFilter = useJIRAFilter(commitsForIndexing);

  // Use shared ticket index if provided (from parent), otherwise use the one we built
  const ticketIndex = sharedTicketIndex || jiraFilter.ticketIndex;

  const prFilter = usePRFilter(
    commits, // Use current branch commits for PR filtering
    selectedTickets || jiraFilter.selectedTickets,
    ticketIndex // Use the shared/combined ticket index
  );

  // Use selectedTickets from props if provided, otherwise use from hook
  const effectiveSelectedTickets =
    selectedTickets !== undefined
      ? selectedTickets
      : jiraFilter.selectedTickets;
  const effectiveSetSelectedTickets =
    setSelectedTickets || jiraFilter.setSelectedTickets;

  // Use available tickets from shared index if provided
  const availableTickets = sharedTicketIndex
    ? Object.keys(sharedTicketIndex).sort()
    : jiraFilter.availableTickets;

  // Use filtered PRs if filter is active, otherwise use all PRs
  const allPRs = prFilter.allPRs;
  const displayPRs = prFilter.isFiltered ? prFilter.filteredPRs : allPRs;

  // Legacy: keep extractPRs for backward compatibility, but use filtered PRs
  const prs = displayPRs;

  // Mark PRs as picked or skipped if any of their commits are picked/skipped
  // Also calculate how many commits in each PR are marked
  prs.forEach((pr) => {
    pr.isPicked = pr.commits.some((sha) => pickList.includes(sha));
    pr.isSkipped = pr.commits.some((sha) => skipList.includes(sha));
    pr.markedCount = pr.commits.filter((sha) => pickList.includes(sha)).length;
    pr.totalCount = pr.commits.length;
  });

  const pickedPRs = prs.filter((pr) => pr.isPicked && !pr.isSkipped);
  const skippedPRs = prs.filter((pr) => pr.isSkipped);
  const notSelectedPRs = prs.filter((pr) => !pr.isPicked && !pr.isSkipped);

  // Only show "Not Selected" section if there are picked/skipped PRs, or if user wants to see all
  const hasActionPRs = pickedPRs.length > 0 || skippedPRs.length > 0;

  // Update showAllPRs based on hasActionPRs on initial render
  // This ensures that if there are action PRs, we show them by default
  useEffect(() => {
    if (hasActionPRs && !showAllPRs) {
      setShowAllPRs(true);
    }
  }, [hasActionPRs]); // Only run when hasActionPRs changes

  const filteredPickedPRs = pickedPRs;
  const filteredSkippedPRs = skippedPRs;
  const filteredNotSelectedPRs = notSelectedPRs;

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  if (prs.length === 0) {
    return null;
  }

  // Handle PR click - filter commits by PR
  const handlePRClick = (prNumber) => {
    if (onPRFilter) {
      if (activePRFilter === prNumber) {
        onPRFilter(null); // Clear filter if clicking same PR
      } else {
        onPRFilter(prNumber); // Filter by PR
      }
    }
  };

  // Handle bulk actions for PR
  const handleMarkAllInPR = (pr) => {
    pr.commits.forEach((sha) => {
      if (!pickList.includes(sha) && !skipList.includes(sha)) {
        updateToPick(sha, isMaster);
      }
    });
    message.success(
      `Marked all ${pr.commits.length} commit(s) in PR #${pr.number}`
    );
  };

  const handleUnmarkAllInPR = (pr) => {
    pr.commits.forEach((sha) => {
      if (pickList.includes(sha)) {
        updateToPick(sha, isMaster); // Toggle to unmark
      }
    });
    message.success(`Unmarked all commits in PR #${pr.number}`);
  };

  const handleExcludeAllInPR = (pr) => {
    pr.commits.forEach((sha) => {
      if (!skipList.includes(sha)) {
        updateToSkip(sha, isMaster);
      }
    });
    message.success(
      `Excluded all ${pr.commits.length} commit(s) in PR #${pr.number}`
    );
  };

  // Copy cherry-pick commands for all commits in a PR
  const handleCopyPRCommands = (pr) => {
    const markedCommits = pr.commits.filter((sha) => pickList.includes(sha));
    if (markedCommits.length === 0) {
      message.warning(`No commits marked in PR #${pr.number}`);
      return;
    }

    const cherryPickCmd = markedCommits.join(" ");
    copy(`git checkout ${targetBranch}
git cherry-pick ${cherryPickCmd}`);

    message.success(
      `Copied cherry-pick commands for ${markedCommits.length} commit(s) from PR #${pr.number}`
    );
  };

  // Copy commands for multiple PRs
  const handleCopyMultiplePRs = (prList) => {
    const allMarkedCommits = [];
    prList.forEach((pr) => {
      const markedCommits = pr.commits.filter((sha) => pickList.includes(sha));
      allMarkedCommits.push(...markedCommits);
    });

    if (allMarkedCommits.length === 0) {
      message.warning("No commits marked in selected PRs");
      return;
    }

    const cherryPickCmd = allMarkedCommits.join(" ");
    copy(`git checkout ${targetBranch}
git cherry-pick ${cherryPickCmd}`);

    message.success(
      `Copied cherry-pick commands for ${allMarkedCommits.length} commit(s) from ${prList.length} PR(s)`
    );
  };

  // Show summary view when collapsed
  const renderPRTags = (prList, maxVisible = 20) => {
    if (prList.length === 0) return null;

    const visiblePRs = prList.slice(0, maxVisible);
    const remainingCount = prList.length - maxVisible;

    return (
      <div>
        <Space size={[8, 8]} wrap>
          {visiblePRs.map((pr) => {
            const isActive = activePRFilter === pr.number;
            const prTickets = pr.tickets || [];
            const prMenuItems = [
              {
                key: "copy",
                label: (
                  <span>
                    <CopyOutlined /> Copy Commands ({pr.markedCount} commits)
                  </span>
                ),
                onClick: () => handleCopyPRCommands(pr),
                disabled: pr.markedCount === 0,
              },
              {
                key: "mark-all",
                label: (
                  <span>
                    <StarFilled /> Mark All ({pr.totalCount} commits)
                  </span>
                ),
                onClick: () => handleMarkAllInPR(pr),
              },
              {
                key: "unmark-all",
                label: (
                  <span>
                    <StarOutlined /> Unmark All
                  </span>
                ),
                onClick: () => handleUnmarkAllInPR(pr),
                disabled: pr.markedCount === 0,
              },
              {
                key: "exclude-all",
                label: (
                  <span>
                    <CloseCircleFilled /> Exclude All ({pr.totalCount} commits)
                  </span>
                ),
                onClick: () => handleExcludeAllInPR(pr),
              },
            ];

            return (
              <Dropdown
                key={pr.number}
                menu={{ items: prMenuItems }}
                trigger={["contextMenu"]}
              >
                <Tooltip
                  title={
                    <div>
                      <div>
                        PR #${pr.number} - {pr.totalCount} commit(s)
                      </div>
                      {prTickets.length > 0 && (
                        <div className="text-xs mt-1">
                          Tickets: {prTickets.join(", ")}
                        </div>
                      )}
                      <div className="text-xs mt-1">
                        {pr.markedCount} marked,{" "}
                        {pr.totalCount - pr.markedCount} not selected
                      </div>
                      <div className="text-xs mt-1 border-t pt-1">
                        Click to filter • Right-click for actions
                      </div>
                    </div>
                  }
                >
                  <Tag
                    color={
                      isActive
                        ? "orange"
                        : pr.isPicked
                        ? "green"
                        : pr.isSkipped
                        ? "default"
                        : "blue"
                    }
                    className={`cursor-pointer hover:opacity-80 ${
                      isActive ? "ring-2 ring-orange-400" : ""
                    }`}
                    onClick={() => handlePRClick(pr.number)}
                  >
                    PR #{pr.number}
                    {pr.markedCount > 0 && pr.markedCount < pr.totalCount && (
                      <span className="ml-1 text-xs">
                        ({pr.markedCount}/{pr.totalCount})
                      </span>
                    )}
                    {prTickets.length > 0 && (
                      <span className="ml-1">
                        {prTickets.slice(0, 2).map((ticket) => {
                          const isSelected =
                            effectiveSelectedTickets.includes(ticket);
                          return (
                            <Tag
                              key={ticket}
                              size="small"
                              color={isSelected ? "blue" : "cyan"}
                              className={`ml-1 ${
                                isSelected
                                  ? "ring-2 ring-blue-400 font-semibold"
                                  : ""
                              }`}
                            >
                              {ticket}
                              {isSelected && (
                                <CheckCircleOutlined className="ml-1 text-xs" />
                              )}
                            </Tag>
                          );
                        })}
                        {prTickets.length > 2 && (
                          <Tooltip
                            title={`${prTickets.slice(2).join(", ")} ${
                              prTickets.length > 3 ? "and more" : ""
                            }`}
                          >
                            <Tag size="small" color="cyan" className="ml-1">
                              +{prTickets.length - 2}
                            </Tag>
                          </Tooltip>
                        )}
                      </span>
                    )}
                  </Tag>
                </Tooltip>
              </Dropdown>
            );
          })}
        </Space>
        {remainingCount > 0 && (
          <div className="mt-2 text-sm text-gray-500">
            + {remainingCount} more PR{remainingCount > 1 ? "s" : ""}
          </div>
        )}
      </div>
    );
  };

  // Show empty state if filtered and no PRs match
  if (prFilter.isFiltered && prs.length === 0) {
    return (
      <Card
        title={
          <div className="flex items-center justify-between">
            <span>
              PR Summary{" "}
              <span className="text-sm text-gray-500">
                (Filtered by JIRA tickets)
              </span>
            </span>
          </div>
        }
        className="mb-4"
        size="small"
      >
        <JIRAFilterSelector
          availableTickets={availableTickets}
          selectedTickets={effectiveSelectedTickets}
          onTicketsChange={effectiveSetSelectedTickets}
          onClear={() => effectiveSetSelectedTickets([])}
          ticketIndex={ticketIndex}
        />
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            <div className="text-center">
              <div className="mb-3">
                <FilterOutlined className="text-4xl text-gray-300 mb-2" />
                <p className="text-gray-700 font-medium mb-1">
                  No PRs found for selected JIRA tickets
                </p>
                <p className="text-sm text-gray-500">
                  The selected tickets don't appear in any commits with PR
                  numbers
                </p>
              </div>
              <div className="text-sm text-gray-600 mb-4 bg-gray-50 p-3 rounded-lg">
                <div className="mb-2 font-medium">Selected Tickets:</div>
                <div className="flex flex-wrap gap-2 mb-3">
                  {effectiveSelectedTickets.map((ticket) => (
                    <Tag key={ticket} color="blue" className="text-xs">
                      {ticket}
                    </Tag>
                  ))}
                </div>
                <div className="text-xs text-gray-500 space-y-1">
                  <div>• Check the ticket ID format (e.g., FRONT-1234)</div>
                  <div>• Verify tickets exist in commit messages</div>
                  <div>• Try selecting different tickets</div>
                  <div>• Clear filter to see all PRs</div>
                </div>
              </div>
              <Button
                type="primary"
                size="small"
                onClick={jiraFilter.clearFilter}
              >
                Clear Filter
              </Button>
            </div>
          }
        />
      </Card>
    );
  }

  return (
    <Card
      title={
        <div className="flex items-center justify-between">
          <span>
            PR Summary{" "}
            <span className="text-sm text-gray-500">
              {prFilter.isFiltered
                ? `(${prs.length} of ${allPRs.length} PRs)`
                : `(${prs.length} PRs)`}
            </span>
            {prFilter.isFiltered && (
              <Tooltip
                title={`Filtered by ${
                  effectiveSelectedTickets.length
                } JIRA ticket${
                  effectiveSelectedTickets.length > 1 ? "s" : ""
                }: ${effectiveSelectedTickets.join(", ")}`}
              >
                <Tag
                  color="blue"
                  className="ml-2 cursor-help"
                  style={{ fontSize: "11px" }}
                >
                  <FilterOutlined className="mr-1" />
                  Filtered ({effectiveSelectedTickets.length} ticket
                  {effectiveSelectedTickets.length > 1 ? "s" : ""})
                </Tag>
              </Tooltip>
            )}
            {!hasActionPRs && !prFilter.isFiltered && (
              <span className="ml-2 text-xs text-gray-400">
                (No PRs marked for cherry-pick or excluded)
              </span>
            )}
          </span>
          <div className="flex items-center gap-2">
            {!hasActionPRs && !prFilter.isFiltered && (
              <Button
                type="link"
                size="small"
                onClick={() => setShowAllPRs(!showAllPRs)}
              >
                {showAllPRs ? "Hide" : "Show All PRs"}
              </Button>
            )}
          </div>
        </div>
      }
      className="mb-4"
      size="small"
    >
      <div className="space-y-3">
        {/* JIRA Filter Selector */}
        {availableTickets.length > 0 && (
          <JIRAFilterSelector
            availableTickets={availableTickets}
            selectedTickets={effectiveSelectedTickets}
            onTicketsChange={effectiveSetSelectedTickets}
            onClear={jiraFilter.clearFilter}
            ticketIndex={ticketIndex}
          />
        )}
        {/* Picked PRs */}
        {pickedPRs.length > 0 && (
          <div className="border border-green-200 rounded-lg p-3 bg-green-50">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <CheckCircleOutlined className="text-green-600" />
                <span className="font-medium text-sm text-gray-700">
                  PRs Marked for Cherry-Pick ({pickedPRs.length})
                </span>
                {filteredPickedPRs.length !== pickedPRs.length && (
                  <span className="text-xs text-gray-500">
                    (showing {filteredPickedPRs.length} of {pickedPRs.length})
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="primary"
                  size="small"
                  icon={<CopyOutlined />}
                  onClick={() => handleCopyMultiplePRs(filteredPickedPRs)}
                >
                  Copy All ({pickedPRs.length} PRs)
                </Button>
                <Button
                  type="text"
                  size="small"
                  icon={
                    expandedSections.picked ? <UpOutlined /> : <DownOutlined />
                  }
                  onClick={() => toggleSection("picked")}
                >
                  {expandedSections.picked ? "Collapse" : "Expand"}
                </Button>
              </div>
            </div>
            {expandedSections.picked && renderPRTags(filteredPickedPRs)}
          </div>
        )}

        {/* Skipped PRs */}
        {skippedPRs.length > 0 && (
          <div className="border border-gray-200 rounded-lg p-3 bg-gray-50">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <CloseCircleOutlined className="text-gray-500" />
                <span className="font-medium text-sm text-gray-700">
                  Excluded PRs ({skippedPRs.length})
                </span>
                {filteredSkippedPRs.length !== skippedPRs.length && (
                  <span className="text-xs text-gray-500">
                    (showing {filteredSkippedPRs.length} of {skippedPRs.length})
                  </span>
                )}
              </div>
              <Button
                type="text"
                size="small"
                icon={
                  expandedSections.skipped ? <UpOutlined /> : <DownOutlined />
                }
                onClick={() => toggleSection("skipped")}
              >
                {expandedSections.skipped ? "Collapse" : "Expand"}
              </Button>
            </div>
            {expandedSections.skipped && renderPRTags(filteredSkippedPRs)}
          </div>
        )}

        {/* Not Selected PRs - Only show if user wants to see all or has action PRs */}
        {notSelectedPRs.length > 0 && showAllPRs && (
          <div className="border border-blue-200 rounded-lg p-3 bg-blue-50">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="font-medium text-sm text-gray-700">
                  PRs Not Selected ({notSelectedPRs.length})
                </span>
                {filteredNotSelectedPRs.length !== notSelectedPRs.length && (
                  <span className="text-xs text-gray-500">
                    (showing {filteredNotSelectedPRs.length} of{" "}
                    {notSelectedPRs.length})
                  </span>
                )}
                {notSelectedPRs.length > 20 && (
                  <span className="text-xs text-gray-500">
                    - Collapsed by default
                  </span>
                )}
              </div>
              <Button
                type="text"
                size="small"
                icon={
                  expandedSections.notSelected ? (
                    <UpOutlined />
                  ) : (
                    <DownOutlined />
                  )
                }
                onClick={() => toggleSection("notSelected")}
              >
                {expandedSections.notSelected ? "Collapse" : "Expand"}
              </Button>
            </div>
            {expandedSections.notSelected && (
              <div>
                {renderPRTags(filteredNotSelectedPRs, 50)}
                {filteredNotSelectedPRs.length > 50 && (
                  <div className="mt-2 text-xs text-gray-500">
                    Showing first 50 PRs. Use search to find specific PRs.
                  </div>
                )}
              </div>
            )}
            {!expandedSections.notSelected && (
              <div className="text-sm text-gray-600">
                Click "Expand" to view all {notSelectedPRs.length} PRs, or use
                search to find specific PRs.
              </div>
            )}
          </div>
        )}

        {/* Show summary when not selected PRs are hidden */}
        {notSelectedPRs.length > 0 && !showAllPRs && (
          <div className="text-center py-3 text-sm text-gray-600 border-t border-gray-200 bg-gray-50 rounded">
            <span>
              <strong>{notSelectedPRs.length}</strong> PR
              {notSelectedPRs.length > 1 ? "s" : ""} not selected.{" "}
              <Button
                type="link"
                size="small"
                onClick={() => setShowAllPRs(true)}
                className="p-0 h-auto font-medium"
              >
                Show all PRs
              </Button>{" "}
              or use the search bar above to find specific PRs by number.
            </span>
          </div>
        )}
      </div>
    </Card>
  );
};

PRSummary.propTypes = {
  commits: PropTypes.array.isRequired,
  pickList: PropTypes.array.isRequired,
  skipList: PropTypes.array.isRequired,
  updateToPick: PropTypes.func,
  updateToSkip: PropTypes.func,
  isMaster: PropTypes.bool,
  targetBranch: PropTypes.string,
  onPRFilter: PropTypes.func,
  activePRFilter: PropTypes.string,
  selectedTickets: PropTypes.array,
  setSelectedTickets: PropTypes.func,
  allCommitsForJIRA: PropTypes.array, // Combined commits from both branches
  sharedTicketIndex: PropTypes.object, // Pre-built ticket index from parent
};
