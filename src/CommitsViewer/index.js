import { useState, useCallback } from "react";
import { Button, Spin, message, Alert } from "antd";
import { InfoCircleOutlined } from "@ant-design/icons";
import { BranchItem } from "./BranchItem";
import { SyncSelect } from "./SyncSelect";
import {
  useLocalStorage,
  useLocalStorageString,
} from "../hooks/useLocalStorage";
import { useCommits } from "../hooks/useCommits";
import { useCommitComparison } from "../hooks/useCommitComparison";
import {
  STORAGE_KEYS,
  DEFAULT_REPOS,
  DEFAULT_BRANCH,
  DEFAULT_PER_PAGE,
  DEFAULT_REPOS_OPTIONS,
  DEFAULT_BRANCH_OPTIONS,
  PER_PAGE_OPTIONS,
  MAX_PER_PAGE,
} from "../config/constants";

const CommitsViewer = () => {
  // Repository and branch state
  const [repos, setRepos] = useLocalStorageString(
    STORAGE_KEYS.REPOS,
    DEFAULT_REPOS
  );
  const [branch1, setBranch1] = useLocalStorageString(
    STORAGE_KEYS.BRANCH1,
    DEFAULT_BRANCH
  );
  const [branch2, setBranch2] = useLocalStorageString(
    STORAGE_KEYS.BRANCH2,
    DEFAULT_BRANCH
  );
  const [perPage, setPerPage] = useLocalStorage(
    STORAGE_KEYS.PER_PAGE,
    DEFAULT_PER_PAGE
  );

  // Skip and pick lists
  const [skipDevelop, setSkipDevelop] = useLocalStorage(
    STORAGE_KEYS.SKIP_DEVELOP,
    []
  );
  const [skipMaster, setSkipMaster] = useLocalStorage(
    STORAGE_KEYS.SKIP_MASTER,
    []
  );
  const [pickDevelop, setPickDevelop] = useLocalStorage(
    STORAGE_KEYS.PICK_DEVELOP,
    []
  );
  const [pickMaster, setPickMaster] = useLocalStorage(
    STORAGE_KEYS.PICK_MASTER,
    []
  );

  // Commits hooks
  const branch1CommitsHook = useCommits(repos, branch1);
  const branch2CommitsHook = useCommits(repos, branch2);

  // Pagination state - Fixed: argsState should be an object, not a number
  const [paginationState, setPaginationState] = useState({
    page: 1,
    per_page: MAX_PER_PAGE,
  });

  // Update skip list
  const updateToSkip = useCallback(
    (sha, isMaster) => {
      if (isMaster) {
        const newData = skipMaster.includes(sha)
          ? skipMaster.filter((a) => a !== sha)
          : [...skipMaster, sha];
        setSkipMaster(newData);
      } else {
        const newData = skipDevelop.includes(sha)
          ? skipDevelop.filter((a) => a !== sha)
          : [...skipDevelop, sha];
        setSkipDevelop(newData);
      }
    },
    [skipMaster, skipDevelop, setSkipMaster, setSkipDevelop]
  );

  // Update pick list
  const updateToPick = useCallback(
    (sha, isMaster) => {
      if (isMaster) {
        const newData = pickMaster.includes(sha)
          ? pickMaster.filter((a) => a !== sha)
          : [...pickMaster, sha];
        setPickMaster(newData);
      } else {
        const newData = pickDevelop.includes(sha)
          ? pickDevelop.filter((a) => a !== sha)
          : [...pickDevelop, sha];
        setPickDevelop(newData);
      }
    },
    [pickMaster, pickDevelop, setPickMaster, setPickDevelop]
  );

  // Handle fetch commits
  const handleFetchCommits = useCallback(async () => {
    if (!repos || !branch1 || !branch2) {
      message.warning("Please select repository and branches");
      return;
    }

    const totalCount = Math.min(perPage, 500); // Limit to prevent memory issues

    try {
      await Promise.all([
        branch1CommitsHook.fetchAll(totalCount),
        branch2CommitsHook.fetchAll(totalCount),
      ]);

      // Reset pagination state
      setPaginationState({ page: 1, per_page: MAX_PER_PAGE });
    } catch (error) {
      message.error("Failed to fetch commits. Please try again.");
    }
  }, [
    repos,
    branch1,
    branch2,
    perPage,
    branch1CommitsHook,
    branch2CommitsHook,
  ]);

  // Handle load more
  const handleLoadMore = useCallback(async () => {
    const nextPage = paginationState.page + 1;
    const nextState = { ...paginationState, page: nextPage };

    try {
      await Promise.all([
        branch1CommitsHook.loadMore(nextPage, MAX_PER_PAGE),
        branch2CommitsHook.loadMore(nextPage, MAX_PER_PAGE),
      ]);

      setPaginationState(nextState);
    } catch (error) {
      message.error("Failed to load more commits. Please try again.");
    }
  }, [paginationState, branch1CommitsHook, branch2CommitsHook]);

  // Commit comparison
  const { branch1NetCommits, branch2NetCommits } = useCommitComparison(
    branch1CommitsHook.commits,
    branch2CommitsHook.commits
  );

  const isLoading =
    branch1CommitsHook.isLoading || branch2CommitsHook.isLoading;
  const hasError = branch1CommitsHook.error || branch2CommitsHook.error;

  return (
    <div className="p-4">
      <Alert
        message="Cherry-Pick Tool - Final Merge on GitHub"
        description={
          <span>
            This tool helps you <strong>cherry-pick commits</strong> to prepare
            your branch. After cherry-picking locally, push your changes and
            perform the{" "}
            <strong>
              final merge through{" "}
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 underline"
              >
                GitHub's PR interface
              </a>
            </strong>{" "}
            for proper reviews and audit trail.
          </span>
        }
        type="info"
        icon={<InfoCircleOutlined />}
        showIcon
        className="mb-4"
        closable
      />
      <div className="py-8 flex items-center w-full gap-4">
        <div>Repos:</div>
        <SyncSelect
          value={repos}
          setValue={setRepos}
          storageValueKey={STORAGE_KEYS.REPOS}
          defaultReposOptions={DEFAULT_REPOS_OPTIONS}
          className="w-96"
        />
        <div>Per Page:</div>
        <SyncSelect
          value={perPage}
          setValue={setPerPage}
          storageValueKey={STORAGE_KEYS.PER_PAGE}
          defaultReposOptions={PER_PAGE_OPTIONS}
          className="w-24"
          hideAddOption
        />
        <Button type="primary" onClick={handleFetchCommits}>
          Submit
        </Button>
        <Spin spinning={isLoading} />
      </div>

      {hasError && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded text-red-700">
          {branch1CommitsHook.error && (
            <div>Branch 1 Error: {branch1CommitsHook.error}</div>
          )}
          {branch2CommitsHook.error && (
            <div>Branch 2 Error: {branch2CommitsHook.error}</div>
          )}
        </div>
      )}

      <div className="flex space-x-4">
        {[
          {
            branch: branch1,
            setBranch: setBranch1,
            commits: branch1NetCommits,
            skipList: skipDevelop,
            pickList: pickDevelop,
            storageKey: STORAGE_KEYS.BRANCH1,
            hasError: !!branch1CommitsHook.error,
            isMaster: false,
            commitsHook: branch1CommitsHook,
          },
          {
            branch: branch2,
            setBranch: setBranch2,
            commits: branch2NetCommits,
            skipList: skipMaster,
            pickList: pickMaster,
            storageKey: STORAGE_KEYS.BRANCH2,
            hasError: !!branch2CommitsHook.error,
            isMaster: true,
            commitsHook: branch2CommitsHook,
          },
        ].map((v, index) => (
          <div className="w-1/2" key={v.storageKey}>
            <BranchItem
              repos={repos}
              updateToSkip={updateToSkip}
              updateToPick={updateToPick}
              branch={v.branch}
              setBranch={v.setBranch}
              commits={v.commits}
              skipList={v.skipList}
              pickList={v.pickList}
              storageKey={v.storageKey}
              hasError={v.hasError}
              targetBranch={index === 0 ? branch2 : branch1}
              isMaster={v.isMaster}
            />
          </div>
        ))}
      </div>

      {branch1NetCommits.length > 0 && (
        <div className="flex justify-center items-center p-6">
          <Button
            loading={isLoading}
            onClick={handleLoadMore}
            disabled={hasError}
          >
            Load more
          </Button>
        </div>
      )}
    </div>
  );
};

export default CommitsViewer;
