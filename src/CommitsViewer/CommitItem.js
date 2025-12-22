import { useState } from "react";
import PropTypes from "prop-types";
import { Button, Checkbox, Badge, Tooltip, Avatar } from "antd";
import {
  CopyOutlined,
  StarOutlined,
  StarFilled,
  CloseOutlined,
  CheckOutlined,
  DownOutlined,
  UpOutlined,
} from "@ant-design/icons";
import { CopyCherryCommit } from "./CopyCherryCommit";
import {
  JIRA_REGEX,
  PR_REGEX,
  JIRA_BASE_URL,
  GITHUB_BASE_URL,
  GITHUB_ORG,
} from "../config/constants";
import { formatRelativeTime, shortenSha } from "../utils/dateUtils";
import copy from "copy-to-clipboard";

/**
 * Parse commit message and render with React components
 * Extracts JIRA tickets and PR numbers, converts them to proper links
 */
const CommitMessageLine = ({ repos, message, index }) => {
  const parts = [];
  let lastIndex = 0;
  let currentIndex = 0;

  // Find all JIRA and PR matches
  const jiraMatches = [];
  const prMatches = [];

  // Find JIRA matches
  let jiraMatch;
  const jiraRegex = new RegExp(JIRA_REGEX.source, JIRA_REGEX.flags + "g");
  while ((jiraMatch = jiraRegex.exec(message)) !== null) {
    jiraMatches.push({
      index: jiraMatch.index,
      length: jiraMatch[0].length,
      text: jiraMatch[0],
      type: "jira",
    });
  }

  // Find PR matches
  let prMatch;
  const prRegex = new RegExp(PR_REGEX.source, PR_REGEX.flags + "g");
  while ((prMatch = prRegex.exec(message)) !== null) {
    prMatches.push({
      index: prMatch.index,
      length: prMatch[0].length,
      text: prMatch[0],
      number: prMatch[1],
      type: "pr",
    });
  }

  // Combine and sort all matches by position
  const allMatches = [...jiraMatches, ...prMatches].sort(
    (a, b) => a.index - b.index
  );

  // Build React elements
  currentIndex = 0;

  allMatches.forEach((match) => {
    // Add text before match
    if (match.index > currentIndex) {
      const textBefore = message.substring(currentIndex, match.index);
      if (textBefore) {
        parts.push(<span key={`text-${currentIndex}`}>{textBefore}</span>);
      }
    }

    // Add the link
    if (match.type === "jira") {
      const rawTicket = match.text.replace(/\s/, "-");
      const upperTicket = rawTicket.toUpperCase();
      const ticket = upperTicket.startsWith("FRONT")
        ? upperTicket.replace(/^FRONT/, "FRONT")
        : upperTicket.replace(/^FRON/, "FRON");
      const jiraUrl = `${JIRA_BASE_URL}/${ticket}`;

      parts.push(
        <a
          key={`jira-${match.index}`}
          href={jiraUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-800 underline font-medium"
        >
          {match.text}
        </a>
      );
    } else if (match.type === "pr") {
      const prUrl = `${GITHUB_BASE_URL}/${GITHUB_ORG}/${repos}/pull/${match.number}/files`;
      parts.push(
        <a
          key={`pr-${match.index}`}
          href={prUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-800 underline font-medium"
        >
          {match.text}
        </a>
      );
    }

    currentIndex = match.index + match.length;
  });

  // Add remaining text
  if (currentIndex < message.length) {
    const remainingText = message.substring(currentIndex);
    if (remainingText) {
      parts.push(<span key={`text-${currentIndex}`}>{remainingText}</span>);
    }
  }

  return (
    <div className="flex-1 text-sm">
      <span className="text-gray-500 mr-1">{index + 1}.</span>
      {parts.length > 0 ? parts : <span>{message}</span>}
    </div>
  );
};

CommitMessageLine.propTypes = {
  repos: PropTypes.string.isRequired,
  message: PropTypes.string.isRequired,
  index: PropTypes.number.isRequired,
};

export const CommitItem = ({
  repos,
  commit,
  index,
  isDup,
  isSkip,
  updateToSkip,
  isPick,
  updateToPick,
  targetBranch,
  isSelected,
  onCheckboxChange,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [shaCopied, setShaCopied] = useState(false);

  const handleExpand = () => {
    setExpanded(!expanded);
  };

  const handleCopySha = () => {
    copy(commit.sha);
    setShaCopied(true);
    setTimeout(() => setShaCopied(false), 2000);
  };

  // Extract commit data
  const sha = commit.sha;
  const message = commit.commit.message;
  const authorName = commit.commit.author.name;
  const authorDate = commit.commit.author.date;
  const authorAvatar = commit.author?.avatar_url;
  const authorLogin = commit.author?.login || authorName;
  const htmlUrl = commit.html_url;

  // Extract PR number from commit message
  const prMatch = message.match(PR_REGEX);
  const prNumber = prMatch ? prMatch[1] : null;
  const prUrl = prNumber
    ? `${GITHUB_BASE_URL}/${GITHUB_ORG}/${repos}/pull/${prNumber}`
    : null;

  // Split the message by lines and parse the content
  const lines = message.split("\n");
  const defaultLine = lines[0];
  const detailLines = lines.slice(1).join("\n").split("\r\n\r\n");

  // Determine status badge
  // Note: isDup: true means the commit is UNIQUE to this branch (not a duplicate)
  const getStatusBadge = () => {
    if (isSkip) {
      return <Badge status="default" text="Skipped" />;
    }
    if (isPick) {
      return <Badge status="success" text="Picked" />;
    }
    if (isDup) {
      // isDup: true means unique to this branch
      return <Badge status="processing" text="Unique" />;
    }
    // isDup: false means this commit exists in both branches (duplicate)
    return <Badge status="warning" text="Duplicate" />;
  };

  return (
    <div
      className={`px-4 py-3 rounded-lg border transition-all duration-200 ${
        isSelected
          ? "border-blue-500 bg-blue-50 shadow-md"
          : isSkip
          ? "border-gray-300 bg-gray-100"
          : isDup
          ? "border-yellow-300 bg-yellow-50"
          : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm"
      }`}
    >
      {/* Header Row */}
      <div className="flex items-start gap-3 mb-2">
        <Checkbox
          checked={isSelected}
          onChange={onCheckboxChange}
          className="mt-1"
        />

        <div className="flex-1 min-w-0">
          {/* Commit Metadata Row */}
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            {/* SHA Badge */}
            <Tooltip
              title={
                shaCopied
                  ? "SHA copied to clipboard!"
                  : "Click to copy full commit SHA to clipboard"
              }
            >
              <span
                onClick={handleCopySha}
                className="px-2 py-0.5 bg-blue-500 text-white text-xs font-mono rounded cursor-pointer hover:bg-blue-600 transition-colors"
              >
                {shortenSha(sha)}
              </span>
            </Tooltip>

            {/* PR Badge */}
            {prNumber && (
              <Tooltip title={`View Pull Request #${prNumber} on GitHub`}>
                <a
                  href={prUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2 py-0.5 bg-purple-500 text-white text-xs font-semibold rounded hover:bg-purple-600 transition-colors inline-block"
                  onClick={(e) => e.stopPropagation()}
                >
                  PR #{prNumber}
                </a>
              </Tooltip>
            )}

            {/* Status Badge */}
            <Tooltip
              title={
                isSkip
                  ? "This commit is marked as skipped and won't be included in cherry-pick commands"
                  : isPick
                  ? "This commit is marked as picked and will be included in cherry-pick commands"
                  : isDup
                  ? "This commit is unique to this branch - it doesn't exist in the other branch"
                  : "This commit exists in both branches (duplicate) - same commit in both branches"
              }
            >
              {getStatusBadge()}
            </Tooltip>

            {/* Author */}
            <div className="flex items-center gap-1 text-sm text-gray-600">
              {authorAvatar && (
                <Avatar src={authorAvatar} size={16} className="mr-1" />
              )}
              <span className="font-medium">{authorLogin}</span>
            </div>

            {/* Date */}
            <span className="text-xs text-gray-500">
              {formatRelativeTime(authorDate)}
            </span>
          </div>

          {/* Commit Message */}
          <div className="mb-1">
            <CommitMessageLine
              repos={repos}
              message={defaultLine}
              index={index}
            />
          </div>
        </div>
      </div>

      {/* Action Buttons Row */}
      <div className="flex items-center justify-end gap-2 mt-2 pt-2 border-t border-gray-200">
        <CopyCherryCommit sha={sha} targetBranch={targetBranch} />

        {detailLines?.length && JSON.stringify(detailLines) !== '[""]' && (
          <Tooltip
            title={
              expanded
                ? "Hide commit details and description"
                : "Show full commit details and description"
            }
          >
            <Button
              type="text"
              size="small"
              icon={expanded ? <UpOutlined /> : <DownOutlined />}
              onClick={handleExpand}
            >
              {expanded ? "Collapse" : "Expand"}
            </Button>
          </Tooltip>
        )}

        <Tooltip
          title={
            isPick
              ? "Remove from pick list - This commit won't be included in cherry-pick commands"
              : "Mark as picked - This commit will be included when copying cherry-pick commands"
          }
        >
          <Button
            type="text"
            size="small"
            icon={isPick ? <StarFilled /> : <StarOutlined />}
            onClick={updateToPick}
            className={isPick ? "text-orange-500" : ""}
          >
            {isPick ? "Un-Pick" : "Pick"}
          </Button>
        </Tooltip>

        <Tooltip
          title={
            isSkip
              ? "Remove from skip list - This commit can be cherry-picked again"
              : "Mark as skipped - This commit will be excluded from cherry-pick commands"
          }
        >
          <Button
            type="text"
            size="small"
            icon={isSkip ? <CheckOutlined /> : <CloseOutlined />}
            onClick={updateToSkip}
            className={isSkip ? "text-gray-500" : ""}
          >
            {isSkip ? "No-Skip" : "Skip"}
          </Button>
        </Tooltip>

        {htmlUrl && (
          <Tooltip title="Open this commit on GitHub in a new tab">
            <Button
              type="link"
              size="small"
              href={htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              View on GitHub
            </Button>
          </Tooltip>
        )}
      </div>

      {expanded && (
        <div>
          {detailLines.map((line, index) => (
            <div key={index}>
              {line.startsWith("* ") ? (
                <p>
                  <strong>{line.slice(2)}</strong>
                </p>
              ) : line.startsWith("Co-authored-by:") ? (
                <p>{line}</p>
              ) : (
                <ul>
                  {line.split("\r\n").map((subLine, subIndex) => (
                    <li key={subIndex}>{subLine}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

CommitItem.propTypes = {
  repos: PropTypes.string.isRequired,
  commit: PropTypes.object.isRequired,
  index: PropTypes.number.isRequired,
  isDup: PropTypes.bool,
  isSkip: PropTypes.bool,
  updateToSkip: PropTypes.func.isRequired,
  isPick: PropTypes.bool,
  updateToPick: PropTypes.func.isRequired,
  targetBranch: PropTypes.string.isRequired,
  isSelected: PropTypes.bool,
  onCheckboxChange: PropTypes.func.isRequired,
};

CommitItem.defaultProps = {
  isDup: false,
  isSkip: false,
  isPick: false,
  isSelected: false,
};
