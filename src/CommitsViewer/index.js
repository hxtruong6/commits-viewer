import { useState, useCallback } from "react";
import { Button, Spin, message, Alert, Card, Tooltip } from "antd";
import {
  InfoCircleOutlined,
  SearchOutlined,
  QuestionCircleOutlined,
} from "@ant-design/icons";
import { BranchItem } from "./BranchItem";
import { SyncSelect } from "./SyncSelect";
import { ComparisonSummary } from "../components/ComparisonSummary";
import { EmptyState } from "../components/EmptyState";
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
        message="Cherry-Pick Preparation Tool"
        description={
          <div>
            <p className="mb-2">
              This tool helps you{" "}
              <strong>identify and cherry-pick commits</strong> between
              branches. Here's how it works:
            </p>
            <ol className="list-decimal list-inside space-y-1 text-sm mb-2">
              <li>
                <strong>Compare branches</strong> - See which commits are unique
                to each branch
              </li>
              <li>
                <strong>Select commits</strong> - Choose commits you want to
                cherry-pick (use checkboxes or Pick button)
              </li>
              <li>
                <strong>Copy commands</strong> - Copy the cherry-pick commands
                to your clipboard
              </li>
              <li>
                <strong>Run locally</strong> - Execute the commands in your
                terminal
              </li>
              <li>
                <strong>Merge on GitHub</strong> - Push changes and create a
                Pull Request on{" "}
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 underline font-medium"
                >
                  GitHub
                </a>{" "}
                for review and final merge
              </li>
            </ol>
            <p className="text-xs text-gray-600 mt-2">
              <strong>Note:</strong> This tool only prepares cherry-pick
              commands. All merges must be done through GitHub's PR interface
              for security and audit purposes.
            </p>
          </div>
        }
        type="info"
        icon={<InfoCircleOutlined />}
        showIcon
        className="mb-4"
        closable
      />
      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Tooltip
              title="Select the GitHub repository you want to compare commits from"
              placement="top"
            >
              <span className="font-medium flex items-center gap-1">
                Repository
                <QuestionCircleOutlined className="text-gray-400 text-xs" />
              </span>
            </Tooltip>
            <SyncSelect
              value={repos}
              setValue={setRepos}
              storageValueKey={STORAGE_KEYS.REPOS}
              defaultReposOptions={DEFAULT_REPOS_OPTIONS}
              className="w-64"
            />
          </div>
          <div className="flex items-center gap-2">
            <Tooltip
              title="Number of commits to fetch per page. Higher numbers may take longer to load."
              placement="top"
            >
              <span className="font-medium flex items-center gap-1">
                Commits per Page
                <QuestionCircleOutlined className="text-gray-400 text-xs" />
              </span>
            </Tooltip>
            <SyncSelect
              value={perPage}
              setValue={setPerPage}
              storageValueKey={STORAGE_KEYS.PER_PAGE}
              defaultReposOptions={PER_PAGE_OPTIONS}
              className="w-24"
              hideAddOption
            />
          </div>
          <Tooltip
            title="Click to fetch and compare commits from the selected branches"
            placement="top"
          >
            <Button
              type="primary"
              icon={<SearchOutlined />}
              onClick={handleFetchCommits}
              loading={isLoading}
              size="large"
            >
              Fetch Commits
            </Button>
          </Tooltip>
        </div>
      </Card>

      {hasError && (
        <Alert
          message="Error Loading Commits"
          description={
            <div>
              <p className="mb-2">
                Unable to fetch commits. Please check the following:
              </p>
              <ul className="list-disc list-inside space-y-1 mb-2">
                {branch1CommitsHook.error && (
                  <li>
                    <strong>{branch1} branch:</strong>{" "}
                    {branch1CommitsHook.error}
                  </li>
                )}
                {branch2CommitsHook.error && (
                  <li>
                    <strong>{branch2} branch:</strong>{" "}
                    {branch2CommitsHook.error}
                  </li>
                )}
              </ul>
              <p className="text-sm mt-2">
                Common issues: Branch doesn't exist, repository name is
                incorrect, or network connection problem.
              </p>
            </div>
          }
          type="error"
          showIcon
          className="mb-4"
          action={
            <Button size="small" onClick={handleFetchCommits}>
              Retry
            </Button>
          }
        />
      )}

      {/* Comparison Summary */}
      {branch1NetCommits.length > 0 && branch2NetCommits.length > 0 && (
        <ComparisonSummary
          branch1Name={branch1}
          branch2Name={branch2}
          branch1Commits={branch1NetCommits}
          branch2Commits={branch2NetCommits}
          branch1SkipList={skipDevelop}
          branch2SkipList={skipMaster}
          branch1PickList={pickDevelop}
          branch2PickList={pickMaster}
        />
      )}

      {/* Show empty state if no commits loaded */}
      {branch1NetCommits.length === 0 &&
        branch2NetCommits.length === 0 &&
        !isLoading &&
        !hasError && (
          <EmptyState
            onFetch={handleFetchCommits}
            isLoading={isLoading}
            hasError={hasError}
          />
        )}

      {/* Show branches comparison if commits are loaded */}
      {(branch1NetCommits.length > 0 || branch2NetCommits.length > 0) && (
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
          ].map((v, index) => {
            const sourceBranch = v.branch;
            const targetBranch = index === 0 ? branch2 : branch1;
            return (
              <div className="w-1/2" key={v.storageKey}>
                <Card
                  title={
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-lg font-semibold">
                          Branch: {sourceBranch}
                        </span>
                        <Tooltip
                          title={`Commits unique to ${sourceBranch} branch. Select commits to cherry-pick to ${targetBranch}.`}
                        >
                          <QuestionCircleOutlined className="text-gray-400" />
                        </Tooltip>
                      </div>
                      <div className="text-xs text-gray-600 bg-blue-50 px-2 py-1 rounded border border-blue-200">
                        <span className="font-medium">
                          Cherry-pick direction:
                        </span>{" "}
                        <span className="text-blue-700">
                          FROM <strong>{sourceBranch}</strong> → TO{" "}
                          <strong>{targetBranch}</strong>
                        </span>
                      </div>
                    </div>
                  }
                  className="h-full"
                >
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
                </Card>
              </div>
            );
          })}
        </div>
      )}

      {branch1NetCommits.length > 0 && (
        <div className="flex justify-center items-center p-6">
          <Tooltip title="Load more commits from both branches">
            <Button
              loading={isLoading}
              onClick={handleLoadMore}
              disabled={hasError}
              size="large"
            >
              Load More Commits
            </Button>
          </Tooltip>
        </div>
      )}
    </div>
  );
};

export default CommitsViewer;
