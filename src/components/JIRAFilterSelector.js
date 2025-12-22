import PropTypes from "prop-types";
import { Select, Tag, Button, Space, Tooltip, Badge } from "antd";
import {
  CloseOutlined,
  FilterOutlined,
  CheckCircleOutlined,
  InfoCircleOutlined,
} from "@ant-design/icons";

/**
 * JIRA Ticket Filter Selector Component
 * Allows users to select JIRA tickets to filter PRs
 */
export const JIRAFilterSelector = ({
  availableTickets,
  selectedTickets,
  onTicketsChange,
  onClear,
  ticketIndex,
}) => {
  // Build options for Select component with PR counts
  const options = availableTickets.map((ticket) => {
    const ticketData = ticketIndex[ticket];
    const prCount = ticketData?.prs.length || 0;
    const orphanedCount = ticketData?.orphanedCommits?.length || 0;
    const hasPRs = prCount > 0;
    const hasOrphaned = orphanedCount > 0;

    let countText = "";
    if (hasPRs && hasOrphaned) {
      countText = `${prCount} PRs, ${orphanedCount} commit${
        orphanedCount > 1 ? "s" : ""
      } without PR`;
    } else if (hasPRs) {
      countText = `${prCount} PR${prCount > 1 ? "s" : ""}`;
    } else if (hasOrphaned) {
      countText = `${orphanedCount} commit${
        orphanedCount > 1 ? "s" : ""
      } (no PR)`;
    }

    return {
      value: ticket,
      label: (
        <div className="flex items-center justify-between">
          <span>{ticket}</span>
          {countText && (
            <span className="text-xs text-gray-500 ml-2">({countText})</span>
          )}
        </div>
      ),
    };
  });

  // Calculate total PRs for selected tickets
  const totalPRsForSelected = selectedTickets.reduce((total, ticket) => {
    return total + (ticketIndex[ticket]?.prs.length || 0);
  }, 0);

  // Get unique PR count (a PR might have multiple selected tickets)
  const uniquePRCount =
    selectedTickets.length > 0
      ? new Set(
          selectedTickets.flatMap(
            (ticket) => ticketIndex[ticket]?.prs.map((pr) => pr.prNumber) || []
          )
        ).size
      : 0;

  return (
    <div className="mb-4 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <FilterOutlined className="text-blue-600" />
          <span className="font-medium text-sm text-gray-700">
            Filter by JIRA Ticket
          </span>
          {selectedTickets.length > 0 && (
            <Badge
              count={selectedTickets.length}
              style={{ backgroundColor: "#1890ff" }}
              className="ml-2"
            />
          )}
        </div>
        {selectedTickets.length > 0 && (
          <div className="flex items-center gap-2">
            {uniquePRCount > 0 && (
              <span className="text-xs text-gray-600">
                {uniquePRCount} PR{uniquePRCount > 1 ? "s" : ""} found
              </span>
            )}
            <Tooltip title="Clear all selected tickets">
              <Button
                type="link"
                size="small"
                icon={<CloseOutlined />}
                onClick={onClear}
                className="p-0 h-auto text-gray-600 hover:text-red-600"
              >
                Clear Filter
              </Button>
            </Tooltip>
          </div>
        )}
      </div>

      <Select
        mode="multiple"
        placeholder="Select JIRA tickets (e.g., FRONT-1234) or click ticket links in commits"
        value={selectedTickets}
        onChange={onTicketsChange}
        options={options}
        style={{ width: "100%" }}
        showSearch
        filterOption={(input, option) =>
          option.value.toLowerCase().includes(input.toLowerCase())
        }
        notFoundContent={(input) =>
          availableTickets.length === 0 ? (
            <div className="text-center py-2">
              <InfoCircleOutlined className="text-gray-400 mb-1" />
              <div className="text-sm text-gray-500">
                No JIRA tickets found in commits
              </div>
            </div>
          ) : (
            <div className="text-center py-2 text-sm text-gray-500">
              No tickets found matching "{input || ""}"
            </div>
          )
        }
        maxTagCount="responsive"
        suffixIcon={<FilterOutlined />}
      />

      {selectedTickets.length > 0 && (
        <div className="mt-3 pt-3 border-t border-blue-200">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircleOutlined className="text-green-600 text-xs" />
            <span className="text-xs font-medium text-gray-700">
              Selected Tickets ({selectedTickets.length}):
            </span>
          </div>
          <Space size={[8, 8]} wrap>
            {selectedTickets.map((ticket) => {
              const ticketData = ticketIndex[ticket];
              const prCount = ticketData?.prs.length || 0;
              const orphanedCount = ticketData?.orphanedCommits?.length || 0;
              let tooltipText = "";
              if (prCount > 0 && orphanedCount > 0) {
                tooltipText = `${prCount} PR${
                  prCount > 1 ? "s" : ""
                } and ${orphanedCount} commit${
                  orphanedCount > 1 ? "s" : ""
                } without PR contain this ticket`;
              } else if (prCount > 0) {
                tooltipText = `${prCount} PR${
                  prCount > 1 ? "s" : ""
                } contain this ticket`;
              } else if (orphanedCount > 0) {
                tooltipText = `${orphanedCount} commit${
                  orphanedCount > 1 ? "s" : ""
                } contain this ticket (no PR numbers found)`;
              } else {
                tooltipText = "This ticket appears in commits";
              }
              return (
                <Tooltip key={ticket} title={tooltipText}>
                  <Tag
                    closable
                    onClose={(e) => {
                      e.stopPropagation();
                      onTicketsChange(
                        selectedTickets.filter((t) => t !== ticket)
                      );
                    }}
                    color="blue"
                    className="cursor-pointer hover:shadow-md transition-shadow"
                    style={{
                      fontSize: "12px",
                      padding: "2px 8px",
                      borderRadius: "4px",
                    }}
                  >
                    {ticket}
                    {prCount > 0 && (
                      <span className="ml-1 text-xs opacity-75">
                        ({prCount})
                      </span>
                    )}
                  </Tag>
                </Tooltip>
              );
            })}
          </Space>
        </div>
      )}
    </div>
  );
};

JIRAFilterSelector.propTypes = {
  availableTickets: PropTypes.arrayOf(PropTypes.string).isRequired,
  selectedTickets: PropTypes.arrayOf(PropTypes.string).isRequired,
  onTicketsChange: PropTypes.func.isRequired,
  onClear: PropTypes.func.isRequired,
  ticketIndex: PropTypes.object.isRequired,
};
