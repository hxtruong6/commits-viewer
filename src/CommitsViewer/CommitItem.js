import { useState } from "react";
import PropTypes from "prop-types";
import { Button, Checkbox } from "antd";
import { CopyCherryCommit } from "./CopyCherryCommit";
import {
  JIRA_REGEX,
  PR_REGEX,
  JIRA_BASE_URL,
  GITHUB_BASE_URL,
  GITHUB_ORG,
} from "../config/constants";
import { createSafeLink, sanitizeHtml } from "../utils/sanitize";

const JiraLine = ({ repos, defaultLine, index }) => {
  let line = defaultLine;

  // --- JIRA ---
  const jiraMatch = line.match(JIRA_REGEX);
  if (jiraMatch) {
    const rawTicket = jiraMatch[0].replace(/\s/, "-"); // normalize Fron 12607 → Fron-12607
    const upperTicket = rawTicket.toUpperCase();

    // only force FRONT prefix if it's really FRONT
    const ticket = upperTicket.startsWith("FRONT")
      ? upperTicket.replace(/^FRONT/, "FRONT")
      : upperTicket.replace(/^FRON/, "FRON");

    const jiraUrl = `${JIRA_BASE_URL}/${ticket}`;
    const safeLink = createSafeLink(jiraUrl, jiraMatch[0]);
    line = line.replace(jiraMatch[0], safeLink);
  }

  // --- PR ---
  const prMatch = line.match(PR_REGEX);
  if (prMatch) {
    const prNumber = prMatch[1];
    const prUrl = `${GITHUB_BASE_URL}/${GITHUB_ORG}/${repos}/pull/${prNumber}/files`;
    const safeLink = createSafeLink(prUrl, `#${prNumber}`);
    line = line.replace(prMatch[0], safeLink);
  }

  // Sanitize the entire line before rendering
  const sanitizedLine = sanitizeHtml(`${index + 1}. ${line}`);

  return (
    <div
      className="flex-1"
      dangerouslySetInnerHTML={{
        __html: sanitizedLine,
      }}
    />
  );
};

JiraLine.propTypes = {
  repos: PropTypes.string.isRequired,
  defaultLine: PropTypes.string.isRequired,
  index: PropTypes.number.isRequired,
};

export const CommitItem = ({
  repos,
  sha,
  index,
  data,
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

  const handleExpand = () => {
    setExpanded(!expanded);
  };

  // Split the data by lines and parse the content
  const lines = data.split("\n");
  const defaultLine = lines[0];
  const detailLines = lines.slice(1).join("\n").split("\r\n\r\n");

  return (
    <div
      className={`px-6 py-3 rounded border border-stone-200 ${
        isSkip ? " bg-gray-200" : isDup ? "bg-yellow-100" : ""
      }`}
    >
      <div className="flex justify-between items-center">
        <Checkbox
          checked={isSelected}
          onChange={onCheckboxChange}
          className="mr-2"
        />
        <JiraLine repos={repos} index={index} defaultLine={defaultLine} />
        <CopyCherryCommit sha={sha} targetBranch={targetBranch} />
        {detailLines?.length && JSON.stringify(detailLines) !== '[""]' && (
          <Button type="link" onClick={handleExpand}>
            {expanded ? "Collapse" : "Expand"}
          </Button>
        )}
        <Button
          type="link"
          onClick={updateToPick}
          className={`${isPick ? " text-red-500" : ""}`}
        >
          {isPick ? "Un-Pick" : "Pick"}
        </Button>
        <Button type="link" onClick={updateToSkip}>
          {isSkip ? "No-Skip" : "Skip"}
        </Button>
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
  sha: PropTypes.string.isRequired,
  index: PropTypes.number.isRequired,
  data: PropTypes.string.isRequired,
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
