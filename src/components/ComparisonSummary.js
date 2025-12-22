import PropTypes from "prop-types";
import { Card, Statistic, Row, Col, Badge, Tooltip } from "antd";
import {
  FileTextOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  StarOutlined,
  InfoCircleOutlined,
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
  const branch1Unique = branch1Commits.filter((c) => c.isDup).length;
  const branch2Unique = branch2Commits.filter((c) => c.isDup).length;
  const branch1Total = branch1Commits.length;
  const branch2Total = branch2Commits.length;

  return (
    <Card
      title={
        <div className="flex items-center gap-2">
          <span>Comparison Summary</span>
          <Tooltip
            title="Overview of commits in each branch. Unique commits are those that exist in one branch but not the other."
            placement="top"
          >
            <InfoCircleOutlined className="text-gray-400 text-sm" />
          </Tooltip>
        </div>
      }
      className="mb-4"
    >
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
              <Tooltip title="Commits that exist only in this branch">
                <Badge
                  status="processing"
                  text={`${branch1Unique} unique`}
                  className="text-xs cursor-help"
                />
              </Tooltip>
            </div>
            <div className="mt-1 text-xs text-gray-500">
              <Tooltip title="Number of commits marked as skipped">
                <span className="cursor-help">
                  {branch1SkipList.length} skipped
                </span>
              </Tooltip>{" "}
              •{" "}
              <Tooltip title="Number of commits marked as picked">
                <span className="cursor-help">
                  {branch1PickList.length} picked
                </span>
              </Tooltip>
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
              <Tooltip title="Commits that exist only in this branch">
                <Badge
                  status="processing"
                  text={`${branch2Unique} unique`}
                  className="text-xs cursor-help"
                />
              </Tooltip>
            </div>
            <div className="mt-1 text-xs text-gray-500">
              <Tooltip title="Number of commits marked as skipped">
                <span className="cursor-help">
                  {branch2SkipList.length} skipped
                </span>
              </Tooltip>{" "}
              •{" "}
              <Tooltip title="Number of commits marked as picked">
                <span className="cursor-help">
                  {branch2PickList.length} picked
                </span>
              </Tooltip>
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
                  {branch1PickList.length + branch2PickList.length}
                </div>
                <div className="text-xs text-gray-600">Total Picked</div>
              </div>
            </Col>
            <Col span={12}>
              <div className="text-center p-2 bg-gray-50 rounded">
                <div className="text-lg font-semibold text-gray-600">
                  {branch1SkipList.length + branch2SkipList.length}
                </div>
                <div className="text-xs text-gray-600">Total Skipped</div>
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
