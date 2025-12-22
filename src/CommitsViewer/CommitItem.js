import { useState } from 'react';
import { Button, Checkbox } from 'antd';
import { CopyCherryCommit } from './CopyCherryCommit';

const JiraLine = ({ repos, defaultLine, index }) => {
  // Regex for Jira ticket (FRON-12653, Fron 12607, Front 23)
  const jiraRegex = /(FRON[T]?[-\s]?\d+)/i;
  const prRegex = /#(\d+)/;

  let line = defaultLine;

  // --- JIRA ---
  const jiraMatch = line.match(jiraRegex);
  if (jiraMatch) {
    const rawTicket = jiraMatch[0].replace(/\s/, "-"); // normalize Fron 12607 → Fron-12607
    const upperTicket = rawTicket.toUpperCase();

    // only force FRONT prefix if it's really FRONT
    const ticket = upperTicket.startsWith("FRONT")
      ? upperTicket.replace(/^FRONT/, "FRONT")
      : upperTicket.replace(/^FRON/, "FRON");

    const jiraUrl = `https://frontierco.atlassian.net/browse/${ticket}`;
    line = line.replace(
      jiraMatch[0],
      `<a href="${jiraUrl}" target="_blank" class="text-blue-600 underline">${jiraMatch[0]}</a>`
    );
  }

  // --- PR ---
  const prMatch = line.match(prRegex);
  if (prMatch) {
    const prNumber = prMatch[1];
    const prUrl = `https://github.com/32S-Dental/${repos}/pull/${prNumber}/files`;
    line = line.replace(
      prMatch[0],
      `<a href="${prUrl}" target="_blank" class="text-blue-600 underline">#${prNumber}</a>`
    );
  }

  return (
    <div
      className="flex-1"
      dangerouslySetInnerHTML={{
        __html: `${index + 1}. ${line}`,
      }}
    />
  );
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
  const lines = data.split('\n');
  const defaultLine = lines[0];
  const detailLines = lines.slice(1).join('\n').split('\r\n\r\n');

  return (
    <div
      className={`px-6 py-3 rounded border border-stone-200 ${isSkip ? ' bg-gray-200' : isDup ? 'bg-yellow-100' : ''}`}
    >
      <div className='flex justify-between items-center'>
        <Checkbox checked={isSelected} onChange={onCheckboxChange} className='mr-2' />
        <JiraLine repos={repos} index={index} defaultLine={defaultLine} />
        <CopyCherryCommit sha={sha} targetBranch={targetBranch} />
        {detailLines?.length && JSON.stringify(detailLines) !== '[""]' &&
          <Button type="link" onClick={handleExpand}>
            {expanded ? 'Collapse' : 'Expand'}
          </Button>
        }
        <Button type="link" onClick={updateToPick} className={`${isPick ? ' text-red-500' : ''}`}>
          {isPick ? 'Un-Pick' : 'Pick'}
        </Button>
        <Button type="link" onClick={updateToSkip}>
          {isSkip ? 'No-Skip' : 'Skip'}
        </Button>
      </div>

      {expanded && (
        <div>
          {detailLines.map((line, index) => (
            <div key={index}>
              {line.startsWith('* ') ? (
                <p>
                  <strong>{line.slice(2)}</strong>
                </p>
              ) : line.startsWith('Co-authored-by:') ? (
                <p>{line}</p>
              ) : (
                <ul>
                  {line.split('\r\n').map((subLine, subIndex) => (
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
