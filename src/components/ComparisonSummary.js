import { useMemo } from "react";
import PropTypes from "prop-types";
import { Card, Statistic, Row, Col, Badge } from "antd";
import {
  FileTextOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  StarOutlined,
} from "@ant-design/icons";

/**
 * Comparison Summary Component
 * Displays statistics about the commit comparison
 */
export const ComparisonSummary = ({
  branch1Name,
  branch2Name,
  branch1Commits,
  branch2Commits,
  branch1SkipList,
  branch2SkipList,
  branch1PickList,
  branch2PickList,
}) => {
  // Note: isDup === true means the commit is UNIQUE to this branch (not a duplicate)
  // Safety checks to ensure we have valid arrays
  const branch1CommitsArray = Array.isArray(branch1Commits)
    ? branch1Commits
    : [];
  const branch2CommitsArray = Array.isArray(branch2Commits)
    ? branch2Commits
    : [];
  const branch1SkipListArray = Array.isArray(branch1SkipList)
    ? branch1SkipList
    : [];
  const branch2SkipListArray = Array.isArray(branch2SkipList)
    ? branch2SkipList
    : [];
  const branch1PickListArray = Array.isArray(branch1PickList)
    ? branch1PickList
    : [];
  const branch2PickListArray = Array.isArray(branch2PickList)
    ? branch2PickList
    : [];

  // Memoize calculations to prevent unnecessary recalculations on re-renders
  const stats = useMemo(() => {
    // Note: isDup === true means the commit is UNIQUE to this branch (not a duplicate)
    const branch1Unique = branch1CommitsArray.filter(
      (c) => c && c.isDup === true
    ).length;
    const branch2Unique = branch2CommitsArray.filter(
      (c) => c && c.isDup === true
    ).length;
    const branch1Total = branch1CommitsArray.length;
    const branch2Total = branch2CommitsArray.length;

    return {
      branch1Unique,
      branch2Unique,
      branch1Total,
      branch2Total,
    };
  }, [branch1CommitsArray, branch2CommitsArray]);

  const { branch1Unique, branch2Unique, branch1Total, branch2Total } = stats;

  return (
    <Card title="Comparison Summary" className="mb-4">
      <Row gutter={[16, 16]}>
        {/* Branch 1 Stats */}
        <Col xs={24} sm={12} lg={6}>
          <Card size="small" className="text-center">
            <Statistic
              title={
                <span>
                  <FileTextOutlined className="mr-1" />
                  {branch1Name}
                </span>
              }
              value={branch1Total}
              suffix="commits"
              valueStyle={{ color: "#1890ff" }}
            />
            <div className="mt-2">
              <Badge
                status="processing"
                text={`${branch1Unique} can cherry-pick`}
                className="text-xs"
              />
            </div>
            <div className="mt-1 text-xs text-gray-500">
              <span>{branch1SkipListArray.length} excluded</span> •{" "}
              <span>{branch1PickListArray.length} marked for cherry-pick</span>
            </div>
          </Card>
        </Col>

        {/* Branch 2 Stats */}
        <Col xs={24} sm={12} lg={6}>
          <Card size="small" className="text-center">
            <Statistic
              title={
                <span>
                  <FileTextOutlined className="mr-1" />
                  {branch2Name}
                </span>
              }
              value={branch2Total}
              suffix="commits"
              valueStyle={{ color: "#1890ff" }}
            />
            <div className="mt-2">
              <Badge
                status="processing"
                text={`${branch2Unique} can cherry-pick`}
                className="text-xs"
              />
            </div>
            <div className="mt-1 text-xs text-gray-500">
              <span>{branch2SkipListArray.length} excluded</span> •{" "}
              <span>{branch2PickListArray.length} marked for cherry-pick</span>
            </div>
          </Card>
        </Col>

        {/* Summary Stats */}
        <Col xs={24} sm={24} lg={12}>
          <Row gutter={[8, 8]}>
            <Col span={12}>
              <div className="text-center p-2 bg-blue-50 rounded">
                <div className="text-lg font-semibold text-blue-600">
                  {branch1Unique}
                </div>
                <div className="text-xs text-gray-600">
                  Unique in {branch1Name}
                </div>
              </div>
            </Col>
            <Col span={12}>
              <div className="text-center p-2 bg-green-50 rounded">
                <div className="text-lg font-semibold text-green-600">
                  {branch2Unique}
                </div>
                <div className="text-xs text-gray-600">
                  Unique in {branch2Name}
                </div>
              </div>
            </Col>
            <Col span={12}>
              <div className="text-center p-2 bg-orange-50 rounded">
                <div className="text-lg font-semibold text-orange-600">
                  {branch1PickListArray.length + branch2PickListArray.length}
                </div>
                <div className="text-xs text-gray-600">
                  Total Marked for Cherry-Pick
                </div>
              </div>
            </Col>
            <Col span={12}>
              <div className="text-center p-2 bg-gray-50 rounded">
                <div className="text-lg font-semibold text-gray-600">
                  {branch1SkipListArray.length + branch2SkipListArray.length}
                </div>
                <div className="text-xs text-gray-600">Total Excluded</div>
              </div>
            </Col>
          </Row>
        </Col>
      </Row>
    </Card>
  );
};

ComparisonSummary.propTypes = {
  branch1Name: PropTypes.string.isRequired,
  branch2Name: PropTypes.string.isRequired,
  branch1Commits: PropTypes.array.isRequired,
  branch2Commits: PropTypes.array.isRequired,
  branch1SkipList: PropTypes.array.isRequired,
  branch2SkipList: PropTypes.array.isRequired,
  branch1PickList: PropTypes.array.isRequired,
  branch2PickList: PropTypes.array.isRequired,
};
