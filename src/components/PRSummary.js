import { useState } from "react";
import PropTypes from "prop-types";
import { Card, Tag, Space, Tooltip, Button, Input, Collapse } from "antd";
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  DownOutlined,
  UpOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { PR_REGEX } from "../config/constants";

const { Panel } = Collapse;
const { Search } = Input;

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
export const PRSummary = ({ commits, pickList, skipList }) => {
  const [prSearchText, setPrSearchText] = useState("");
  const [expandedSections, setExpandedSections] = useState({
    picked: true,
    skipped: true,
    notSelected: false, // Collapsed by default for large lists
  });

  const prs = extractPRs(commits);

  // Mark PRs as picked or skipped if any of their commits are picked/skipped
  prs.forEach((pr) => {
    pr.isPicked = pr.commits.some((sha) => pickList.includes(sha));
    pr.isSkipped = pr.commits.some((sha) => skipList.includes(sha));
  });

  const pickedPRs = prs.filter((pr) => pr.isPicked && !pr.isSkipped);
  const skippedPRs = prs.filter((pr) => pr.isSkipped);
  const notSelectedPRs = prs.filter((pr) => !pr.isPicked && !pr.isSkipped);

  // Filter PRs by search text
  const filterPRs = (prList) => {
    if (!prSearchText) return prList;
    const searchLower = prSearchText.toLowerCase();
    return prList.filter((pr) => pr.number.toLowerCase().includes(searchLower));
  };

  const filteredPickedPRs = filterPRs(pickedPRs);
  const filteredSkippedPRs = filterPRs(skippedPRs);
  const filteredNotSelectedPRs = filterPRs(notSelectedPRs);

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  if (prs.length === 0) {
    return null;
  }

  // Show summary view when collapsed
  const renderPRTags = (prList, maxVisible = 20) => {
    if (prList.length === 0) return null;

    const visiblePRs = prList.slice(0, maxVisible);
    const remainingCount = prList.length - maxVisible;

    return (
      <div>
        <Space size={[8, 8]} wrap>
          {visiblePRs.map((pr) => (
            <Tooltip
              key={pr.number}
              title={`PR #${pr.number} - ${pr.commits.length} commit(s)`}
            >
              <Tag
                color={
                  pr.isPicked ? "green" : pr.isSkipped ? "default" : "blue"
                }
                className="cursor-pointer hover:opacity-80"
              >
                PR #{pr.number}
              </Tag>
            </Tooltip>
          ))}
        </Space>
        {remainingCount > 0 && (
          <div className="mt-2 text-sm text-gray-500">
            + {remainingCount} more PR{remainingCount > 1 ? "s" : ""}
          </div>
        )}
      </div>
    );
  };

  // Only show "Not Selected" section if there are picked/skipped PRs, or if user wants to see all
  const hasActionPRs = pickedPRs.length > 0 || skippedPRs.length > 0;
  const [showAllPRs, setShowAllPRs] = useState(hasActionPRs);

  if (prs.length === 0) {
    return null;
  }

  return (
    <Card
      title={
        <div className="flex items-center justify-between">
          <span>
            PR Summary{" "}
            <span className="text-sm text-gray-500">({prs.length} PRs)</span>
            {!hasActionPRs && (
              <span className="ml-2 text-xs text-gray-400">
                (No PRs picked or skipped)
              </span>
            )}
          </span>
          <div className="flex items-center gap-2">
            {prSearchText && (
              <Button
                type="link"
                size="small"
                onClick={() => setPrSearchText("")}
              >
                Clear Search
              </Button>
            )}
            {!hasActionPRs && (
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
      {/* PR Search */}
      <div className="mb-3">
        <Search
          placeholder="Search PR by number (e.g., 1878)"
          allowClear
          value={prSearchText}
          onChange={(e) => setPrSearchText(e.target.value)}
          prefix={<SearchOutlined />}
          size="small"
        />
      </div>

      <div className="space-y-3">
        {/* Picked PRs */}
        {pickedPRs.length > 0 && (
          <div className="border border-green-200 rounded-lg p-3 bg-green-50">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <CheckCircleOutlined className="text-green-600" />
                <span className="font-medium text-sm text-gray-700">
                  Picked PRs ({pickedPRs.length})
                </span>
                {filteredPickedPRs.length !== pickedPRs.length && (
                  <span className="text-xs text-gray-500">
                    (showing {filteredPickedPRs.length} of {pickedPRs.length})
                  </span>
                )}
              </div>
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
                  Skipped PRs ({skippedPRs.length})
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
                  Not Selected PRs ({notSelectedPRs.length})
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
              {notSelectedPRs.length} PR{notSelectedPRs.length > 1 ? "s" : ""}{" "}
              not selected.{" "}
              <Button
                type="link"
                size="small"
                onClick={() => setShowAllPRs(true)}
                className="p-0 h-auto font-medium"
              >
                Show all PRs
              </Button>{" "}
              or use search above to find specific PRs.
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
};
