import { useRef, useState, useEffect } from "react";
import PropTypes from "prop-types";
import { Tooltip, Button } from "antd";
import copy from "copy-to-clipboard";
import { formatCopyText } from "../utils/copyFormat";
import { STORAGE_KEYS, DEFAULT_COPY_FORMAT } from "../config/constants";
import { getStorageItem } from "../utils/storage";

export const CopyCherryCommit = ({ sha, targetBranch }) => {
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
    // Read directly from localStorage to always get the latest value
    // This ensures the setting is always up-to-date even if changed in settings
    const copyFormat = getStorageItem(
      STORAGE_KEYS.COPY_FORMAT,
      DEFAULT_COPY_FORMAT
    );
    const copyText = formatCopyText([sha], targetBranch, copyFormat);
    copy(copyText);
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
            <strong>Copy cherry-pick command</strong>
          </p>
          <p className="text-xs mb-1">
            This will copy git commands to cherry-pick this commit{" "}
            <strong>TO {targetBranch}</strong> branch.
          </p>
          <p className="text-xs mb-1 border-t border-gray-300 pt-1 mt-1">
            <strong>Command preview:</strong>
            <br />
            <code className="text-xs bg-gray-800 text-white px-1 rounded block mt-1">
              git checkout {targetBranch}
              <br />
              git cherry-pick [SHA]
            </code>
          </p>
          <p className="text-xs">
            <strong>Next steps:</strong> Paste and run in your terminal, then
            push to GitHub and create a PR for review.
          </p>
        </div>
      }
    >
      <Button type="link" onClick={handleCopy} size="small">
        {isCopied ? "✓ Copied!" : "Copy Command"}
      </Button>
    </Tooltip>
  );
};

CopyCherryCommit.propTypes = {
  sha: PropTypes.string.isRequired,
  targetBranch: PropTypes.string.isRequired,
};
