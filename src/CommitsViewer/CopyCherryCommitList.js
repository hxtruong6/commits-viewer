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
        <span>
          Copy cherry-pick command to branch <b>{targetBranch}</b>. Run this in
          your terminal to cherry-pick multiple commits. After cherry-picking,
          push to GitHub and merge through PR interface.
        </span>
      }
    >
      <Button type="link" onClick={handleCopy}>
        {isCopied ? "Copied" : "Copy"}
      </Button>
    </Tooltip>
  );
};

CopyCherryCommitList.propTypes = {
  shaList: PropTypes.arrayOf(PropTypes.string).isRequired,
  targetBranch: PropTypes.string.isRequired,
};
