import { useRef, useState, useEffect } from "react";
import PropTypes from "prop-types";
import { Tooltip, Button } from "antd";
import copy from "copy-to-clipboard";

export const CopyCherryCommitList = ({ shaList, targetBranch }) => {
  const timeoutRef = useRef(null);
  const [isCopied, setIsCopied] = useState(false);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleCopy = () => {
    const cherryPickCmd = shaList.join(" ");

    copy(`git checkout ${targetBranch}
git cherry-pick ${cherryPickCmd}`);

    setIsCopied(true);

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      setIsCopied(false);
    }, 2000);
  };

  return (
    <Tooltip
      placement="bottom"
      title={
        <div className="max-w-xs">
          <p className="mb-1">
            <strong>
              Copy cherry-pick commands for {shaList.length} commit
              {shaList.length > 1 ? "s" : ""}
            </strong>
          </p>
          <p className="text-xs mb-1">
            This will copy git commands to cherry-pick all selected commits{" "}
            <strong>TO {targetBranch}</strong> branch in order.
          </p>
          <p className="text-xs mb-1 border-t border-gray-300 pt-1 mt-1">
            <strong>Command:</strong>
            <br />
            <code className="text-xs bg-gray-800 text-white px-1 rounded">
              git checkout {targetBranch}
              <br />
              git cherry-pick{" "}
              {shaList
                .slice(0, 3)
                .map((s) => s.substring(0, 7))
                .join(" ")}
              {shaList.length > 3 ? " ..." : ""}
            </code>
          </p>
          <p className="text-xs">
            <strong>Next steps:</strong> Paste and run in your terminal, then
            push to GitHub and create a PR for review.
          </p>
        </div>
      }
    >
      <Button type="primary" onClick={handleCopy} size="small">
        {isCopied ? "✓ Copied!" : `Copy ${shaList.length} Commands`}
      </Button>
    </Tooltip>
  );
};

CopyCherryCommitList.propTypes = {
  shaList: PropTypes.arrayOf(PropTypes.string).isRequired,
  targetBranch: PropTypes.string.isRequired,
};
