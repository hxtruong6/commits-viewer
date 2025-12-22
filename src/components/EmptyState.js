import PropTypes from "prop-types";
import { Empty, Button } from "antd";
import { SearchOutlined, InfoCircleOutlined } from "@ant-design/icons";

/**
 * Empty State Component
 * Shows helpful message when no commits are found
 */
export const EmptyState = ({ onFetch, isLoading, hasError }) => {
  if (hasError) {
    return (
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description={
          <div>
            <p className="text-lg font-semibold mb-2">Unable to Load Commits</p>
            <p className="text-gray-600 mb-4">
              There was an error fetching commits. Please check:
            </p>
            <ul className="text-left text-gray-600 list-disc list-inside space-y-1 mb-4">
              <li>The repository name is correct</li>
              <li>The branch names exist in the repository</li>
              <li>Your network connection is working</li>
              <li>You have access to the repository</li>
            </ul>
            <Button
              type="primary"
              icon={<SearchOutlined />}
              onClick={onFetch}
              loading={isLoading}
            >
              Try Again
            </Button>
          </div>
        }
      />
    );
  }

  return (
    <Empty
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description={
        <div>
          <p className="text-lg font-semibold mb-2">No Commits Loaded</p>
          <p className="text-gray-600 mb-4">
            Select a repository and branches, then click "Fetch Commits" to
            compare commits between branches.
          </p>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4 text-left">
            <div className="flex items-start gap-2">
              <InfoCircleOutlined className="text-blue-500 mt-0.5" />
              <div className="text-sm text-gray-700">
                <p className="font-medium mb-1">How to use:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Select the repository you want to compare</li>
                  <li>
                    Choose two branches to compare (e.g., develop and master)
                  </li>
                  <li>Click "Fetch Commits" to load the commit history</li>
                  <li>Review unique commits and cherry-pick as needed</li>
                </ol>
              </div>
            </div>
          </div>
          <Button
            type="primary"
            icon={<SearchOutlined />}
            onClick={onFetch}
            loading={isLoading}
            size="large"
          >
            Fetch Commits
          </Button>
        </div>
      }
    />
  );
};

EmptyState.propTypes = {
  onFetch: PropTypes.func.isRequired,
  isLoading: PropTypes.bool,
  hasError: PropTypes.bool,
};

EmptyState.defaultProps = {
  isLoading: false,
  hasError: false,
};
