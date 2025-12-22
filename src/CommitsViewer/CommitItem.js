import { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { Button, Checkbox, Badge, Tooltip, Avatar } from "antd";
import {
  StarOutlined,
  StarFilled,
  CloseOutlined,
  CheckOutlined,
  DownOutlined,
  UpOutlined,
  FilterOutlined,
  GithubOutlined,
  SafetyCertificateOutlined,
  FileTextOutlined,
} from "@ant-design/icons";
import { CopyCherryCommit } from "./CopyCherryCommit";
import {
  JIRA_REGEX,
  PR_REGEX,
  JIRA_BASE_URL,
  GITHUB_BASE_URL,
  GITHUB_ORG,
} from "../config/constants";
import { formatRelativeTime, formatDate, shortenSha } from "../utils/dateUtils";
import { normalizeTicketId } from "../utils/ticketUtils";
import { fetchPRDetails } from "../services/githubService";
import copy from "copy-to-clipboard";

/**
 * Parse commit message and render with React components
 * Extracts JIRA tickets and PR numbers, converts them to proper links
 */
const CommitMessageLine = ({
  repos,
  message,
  index,
  onJIRATicketClick,
  selectedTickets,
}) => {
  // Ensure selectedTickets is always an array
  const safeSelectedTickets = Array.isArray(selectedTickets)
    ? selectedTickets
    : [];
  const parts = [];
  let lastIndex = 0;
  let currentIndex = 0;

  // Find all JIRA and PR matches
  const jiraMatches = [];
  const prMatches = [];

  // Find JIRA matches
  let jiraMatch;
  // JIRA_REGEX already has global flag, so use its flags directly without adding "g" again
  const jiraRegex = new RegExp(JIRA_REGEX.source, JIRA_REGEX.flags);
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
      // Use the same normalization as ticketUtils for consistency
      const ticket = normalizeTicketId(match.text);

      // Skip if ticket normalization failed
      if (!ticket) {
        // Add the text as-is if normalization failed
        parts.push(<span key={`jira-text-${match.index}`}>{match.text}</span>);
        currentIndex = match.index + match.length;
      } else {
        const jiraUrl = `${JIRA_BASE_URL}/${ticket}`;

        const handleJIRAClick = (e) => {
          // If onJIRATicketClick is provided, handle click for filtering
          if (onJIRATicketClick) {
            e.preventDefault();
            e.stopPropagation();
            onJIRATicketClick(ticket);
          }
          // Otherwise, let default link behavior happen (open JIRA in new tab)
        };

        const isTicketSelected = safeSelectedTickets.includes(ticket);
        const tooltipText = isTicketSelected
          ? `Click to remove from filter (or right-click to open JIRA). Currently filtering by this ticket.`
          : onJIRATicketClick
          ? `Click to filter commits by this ticket (or right-click to open JIRA)`
          : "Open JIRA ticket";

        parts.push(
          <a
            key={`jira-${match.index}`}
            href={jiraUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleJIRAClick}
            className={`underline font-medium cursor-pointer transition-all ${
              isTicketSelected
                ? "text-blue-700 hover:text-blue-900 font-semibold bg-blue-100 px-1 rounded"
                : "text-blue-600 hover:text-blue-800"
            }`}
            title={tooltipText}
          >
            {match.text}
            {isTicketSelected && <FilterOutlined className="ml-1 text-xs" />}
          </a>
        );
      }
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

  // Truncate long messages for better readability
  const MAX_MESSAGE_LENGTH = 100;
  const shouldTruncate = message.length > MAX_MESSAGE_LENGTH;
  const displayMessage = shouldTruncate
    ? message.substring(0, MAX_MESSAGE_LENGTH) + "..."
    : message;

  return (
    <div className="flex-1">
      <Tooltip title={shouldTruncate ? message : null}>
        <div className="text-base font-medium line-clamp-2">
          <span className="text-gray-500 mr-1 text-sm">{index + 1}.</span>
          {parts.length > 0 ? (
            shouldTruncate ? (
              <span>{displayMessage}</span>
            ) : (
              parts
            )
          ) : (
            <span>{displayMessage}</span>
          )}
        </div>
      </Tooltip>
    </div>
  );
};

CommitMessageLine.propTypes = {
  repos: PropTypes.string.isRequired,
  message: PropTypes.string.isRequired,
  index: PropTypes.number.isRequired,
  onJIRATicketClick: PropTypes.func,
  selectedTickets: PropTypes.array,
};

export const CommitItem = ({
  repos,
  commit,
  index,
  isDup = false,
  isSkip = false,
  updateToSkip,
  isPick = false,
  updateToPick,
  targetBranch,
  isSelected = false,
  onCheckboxChange,
  onJIRATicketClick,
  selectedTickets = [],
}) => {
  // Ensure selectedTickets is always an array
  const safeSelectedTickets = Array.isArray(selectedTickets)
    ? selectedTickets
    : [];

  const [expanded, setExpanded] = useState(false);
  const [shaCopied, setShaCopied] = useState(false);
  const [prBranchName, setPrBranchName] = useState(null);
  const [isLoadingBranch, setIsLoadingBranch] = useState(false);

  const handleExpand = () => {
    setExpanded(!expanded);
  };

  const handleCopySha = () => {
    copy(commit.sha);
    setShaCopied(true);
    setTimeout(() => setShaCopied(false), 2000);
  };

  // Extract commit data first (before useEffect that depends on prNumber)
  const sha = commit.sha;
  const message = commit.commit.message;
  const authorName = commit.commit.author.name;
  const authorDate = commit.commit.author.date;
  const authorAvatar = commit.author?.avatar_url;
  const authorLogin = commit.author?.login || authorName;
  const htmlUrl = commit.html_url;

  // Extract committer info
  const committerName = commit.commit.committer?.name;
  const committerLogin = commit.committer?.login;
  const committerDate = commit.commit.committer?.date;
  const isCommitterDifferent =
    committerName &&
    committerName !== authorName &&
    committerLogin !== authorLogin;

  // Extract verification status
  const verification = commit.commit.verification;
  const isVerified = verification?.verified === true;
  const verificationReason = verification?.reason;

  // Extract stats and files (if available)
  // Note: Files and stats are not included in the basic commits list API response
  // They would require fetching individual commit details: GET /repos/{owner}/{repo}/commits/{sha}
  // For now, we show them if available, but they may be null
  const stats = commit.stats; // May not be available in basic commit list
  const files = commit.files; // May not be available in basic commit list
  const filesChanged = files?.length || null;

  // Extract PR number from commit message (must be before useEffect that uses it)
  const prMatch = message.match(PR_REGEX);
  const prNumber = prMatch ? prMatch[1] : null;

  // Fetch PR branch name lazily when PR badge is visible
  useEffect(() => {
    if (prNumber && !prBranchName && !isLoadingBranch) {
      setIsLoadingBranch(true);
      fetchPRDetails(repos, prNumber)
        .then((prDetails) => {
          if (prDetails && prDetails.branch) {
            setPrBranchName(prDetails.branch);
          }
        })
        .catch((error) => {
          console.warn(`Failed to fetch PR branch for #${prNumber}:`, error);
          // Silently fail - UI will work without branch name
        })
        .finally(() => {
          setIsLoadingBranch(false);
        });
    }
  }, [prNumber, repos, prBranchName, isLoadingBranch]);
  const prUrl = prNumber
    ? `${GITHUB_BASE_URL}/${GITHUB_ORG}/${repos}/pull/${prNumber}`
    : null;

  // Split the message by lines and parse the content
  const lines = message.split("\n");
  const defaultLine = lines[0];
  const detailLines = lines.slice(1).join("\n").split("\r\n\r\n");

  // Determine status badge with simplified, action-oriented labels
  // Note: isDup: true means the commit is UNIQUE to this branch (not a duplicate)
  const getStatusBadge = () => {
    if (isSkip) {
      return <Badge status="default" text="Excluded" />;
    }
    if (isPick) {
      return <Badge status="success" text="Marked" />;
    }
    if (isDup) {
      // isDup: true means unique to this branch - can cherry-pick
      return <Badge status="processing" text="Can Cherry-Pick" />;
    }
    // isDup: false means this commit exists in both branches (duplicate)
    // Use default (gray) instead of warning (orange) - it's informational, not a warning
    return <Badge status="default" text="Already in Target" />;
  };

  const hasDetails =
    detailLines?.length && JSON.stringify(detailLines) !== '[""]';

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
      {/* Header Row - Compact Layout */}
      <div className="flex items-start gap-3 mb-2">
        <Tooltip title="Select for bulk action">
          <Checkbox
            checked={isSelected}
            onChange={onCheckboxChange}
            className="mt-1"
          />
        </Tooltip>

        <div className="flex-1 min-w-0">
          {/* Row 1: Status + PR Badge - All on one line */}
          <div className="flex items-center gap-2 mb-2 flex-nowrap overflow-hidden w-full">
            {/* Status Badge - Most Important */}
            <div className="flex items-center gap-2 mb-2 flex-nowrap overflow-hidden min-w-[300px]">
              <Tooltip
                title={
                  isSkip
                    ? "This commit is excluded from cherry-pick commands"
                    : isPick
                    ? "This commit is marked for cherry-picking"
                    : isDup
                    ? "This commit can be cherry-picked to the other branch"
                    : "This commit already exists in both branches"
                }
              >
                <div className="flex-shrink-0">{getStatusBadge()}</div>
              </Tooltip>

              {/* Verification Badge - Show if verified */}
              {isVerified && (
                <Tooltip
                  title={`GPG verified commit. Reason: ${
                    verificationReason || "valid"
                  }`}
                >
                  <div className="flex-shrink-0">
                    <Badge
                      status="success"
                      text={
                        <span className="text-xs inline-flex items-center whitespace-nowrap">
                          <SafetyCertificateOutlined className="mr-1 color-green-500" />
                        </span>
                      }
                    />
                  </div>
                </Tooltip>
              )}
            </div>

            {/* PR Badge */}
            {prNumber && (
              <Tooltip
                title={
                  prBranchName
                    ? `View Pull Request #${prNumber} from branch "${prBranchName}" on GitHub`
                    : `View Pull Request #${prNumber} on GitHub`
                }
              >
                <a
                  href={prUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block flex-shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="px-2 py-1 bg-purple-500 text-white text-xs font-semibold rounded hover:bg-purple-600 transition-colors whitespace-nowrap">
                    PR #{prNumber}
                  </div>
                </a>
              </Tooltip>
            )}
          </div>

          {/* Row 2: Commit Message - Most Prominent */}
          <div className="mb-2">
            <CommitMessageLine
              repos={repos}
              message={defaultLine}
              index={index}
              onJIRATicketClick={onJIRATicketClick}
              selectedTickets={safeSelectedTickets}
            />
          </div>

          {/* Bottom Row: SHA, Author, Time, Committer, Files - Condensed */}
          <div className="flex items-center gap-1.5 text-xs flex-wrap">
            {/* SHA - More Subtle */}
            <Tooltip
              title={
                shaCopied
                  ? "SHA copied to clipboard!"
                  : "Click to copy full commit SHA"
              }
            >
              <span
                onClick={handleCopySha}
                className="px-1.5 py-0.5 bg-gray-50 text-gray-400 font-mono text-xs rounded cursor-pointer hover:bg-gray-100 hover:text-gray-500 transition-colors"
              >
                {shortenSha(sha)}
              </span>
            </Tooltip>

            <span className="text-gray-300">•</span>

            {/* Author + Time - Condensed */}
            <div className="flex items-center gap-1 text-gray-500">
              {authorAvatar && <Avatar src={authorAvatar} size={12} />}
              <span className="text-gray-600">{authorLogin}</span>
              <span className="text-gray-300">•</span>
              <Tooltip title={formatDate(authorDate)}>
                <span className="text-gray-500 cursor-help">
                  {formatRelativeTime(authorDate)}
                </span>
              </Tooltip>
            </div>

            {/* Committer Info - Show if different from author */}
            {isCommitterDifferent && (
              <>
                <span className="text-gray-300">•</span>
                <Tooltip
                  title={
                    committerLogin === "web-flow" || committerName === "GitHub"
                      ? `Merged via GitHub web interface. Original author: ${authorLogin}. Merged on ${formatDate(
                          committerDate
                        )} (${formatRelativeTime(committerDate)})`
                      : `Committed by ${
                          committerLogin || committerName
                        } on ${formatDate(committerDate)} (${formatRelativeTime(
                          committerDate
                        )})`
                  }
                >
                  <span className="text-gray-500 text-xs cursor-help">
                    {committerLogin === "web-flow" || committerName === "GitHub"
                      ? "Merged via GitHub"
                      : `Committed by ${committerLogin || committerName}`}
                  </span>
                </Tooltip>
              </>
            )}

            {/* Files Changed Count - Show if available */}
            {filesChanged !== null && filesChanged > 0 && (
              <>
                <span className="text-gray-300">•</span>
                <Tooltip
                  title={`${filesChanged} file${
                    filesChanged > 1 ? "s" : ""
                  } changed in this commit`}
                >
                  <span className="text-gray-500 text-xs flex items-center gap-1">
                    <FileTextOutlined className="text-xs" />
                    {filesChanged} file{filesChanged > 1 ? "s" : ""}
                  </span>
                </Tooltip>
              </>
            )}

            {/* Stats - Show if available */}
            {stats && (stats.additions > 0 || stats.deletions > 0) && (
              <>
                <span className="text-gray-300">•</span>
                <Tooltip
                  title={`${stats.additions} additions, ${stats.deletions} deletions`}
                >
                  <span className="text-gray-500 text-xs">
                    +{stats.additions} -{stats.deletions}
                  </span>
                </Tooltip>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons Row - Compact with Primary Actions */}
      <div className="flex items-center justify-end gap-2 mt-2 pt-2 border-t border-gray-200">
        {/* Primary Actions - Always Visible */}
        <Tooltip
          title={
            isPick
              ? "Unmark this commit - Remove from cherry-pick list"
              : "Mark for cherry-pick - Include in cherry-pick commands"
          }
        >
          <Button
            type="text"
            size="small"
            icon={isPick ? <StarFilled /> : <StarOutlined />}
            onClick={updateToPick}
            className={isPick ? "text-orange-500" : ""}
          >
            {isPick ? "Unmark" : "Mark"}
          </Button>
        </Tooltip>

        <Tooltip
          title={
            isSkip
              ? "Include this commit - Remove from exclusion list"
              : "Exclude from cherry-pick - Won't be included in commands"
          }
        >
          <Button
            type="text"
            size="small"
            icon={isSkip ? <CheckOutlined /> : <CloseOutlined />}
            onClick={updateToSkip}
            className={isSkip ? "text-gray-500" : ""}
          >
            {isSkip ? "Include" : "Exclude"}
          </Button>
        </Tooltip>

        {/* Secondary Actions - Compact */}
        <CopyCherryCommit sha={sha} targetBranch={targetBranch} />

        {hasDetails && (
          <Tooltip
            title={
              expanded ? "Hide commit details" : "Show full commit details"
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

        {htmlUrl && (
          <Tooltip title="View on GitHub">
            <Button
              type="link"
              size="small"
              icon={<GithubOutlined />}
              href={htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
            />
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
  onJIRATicketClick: PropTypes.func,
  selectedTickets: PropTypes.array,
};

// Default props removed - using JavaScript default parameters instead
