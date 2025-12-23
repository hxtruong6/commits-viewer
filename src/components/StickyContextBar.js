import { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { Button, Tag, Space, Tooltip, Badge, Dropdown, message } from "antd";
import {
  UpOutlined,
  ClearOutlined,
  SearchOutlined,
  FilterOutlined,
  StarFilled,
  CloseCircleOutlined,
  CopyOutlined,
  DownOutlined,
} from "@ant-design/icons";

/**
 * Sticky Context Bar Component
 * Shows active search, filters, and selection counts that stay visible when scrolling
 */
export const StickyContextBar = ({
  searchText,
  statusFilter,
  pickStatusFilter,
  selectedCount,
  pickedCount,
  excludedCount,
  totalCount,
  filteredCount,
  onClearFilters,
  onScrollToTop,
  showScrollToTop = false,
  // New props for interactive badges
  onClearAllMarked,
  onClearAllExcluded,
  onFilterToMarked,
  onFilterToExcluded,
  onCopyMarkedCommands,
  targetBranch,
  isMaster,
}) => {
  const [isSticky, setIsSticky] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Show sticky bar after scrolling 200px
      setIsSticky(window.scrollY > 200);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const hasActiveFilters =
    searchText || statusFilter !== "all" || pickStatusFilter !== "all";
  const hasSelections =
    selectedCount > 0 || pickedCount > 0 || excludedCount > 0;

  // Don't show if no active filters or selections and not scrolled
  if (!isSticky && !hasActiveFilters && !hasSelections) {
    return null;
  }

  const getStatusFilterLabel = () => {
    if (statusFilter === "unique") return "Can Cherry-Pick";
    if (statusFilter === "duplicate") return "Already in Target";
    return null;
  };

  const getPickStatusFilterLabel = () => {
    if (pickStatusFilter === "picked") return "Marked for Cherry-Pick";
    if (pickStatusFilter === "skipped") return "Excluded";
    if (pickStatusFilter === "none") return "Not Selected";
    return null;
  };

  return (
    <>
      <div
        className={`${
          isSticky ? "fixed top-0 left-0 right-0 z-50 shadow-md" : ""
        } bg-white border-b border-gray-200 transition-all duration-300`}
        style={{
          ...(isSticky && {
            backdropFilter: "blur(10px)",
            backgroundColor: "rgba(255, 255, 255, 0.95)",
          }),
        }}
      >
        <div className="max-w-full mx-auto px-4 py-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            {/* Left side: Active filters and search */}
            <div className="flex items-center gap-2 flex-wrap">
              {searchText && (
                <Tag icon={<SearchOutlined />} color="blue" className="text-sm">
                  Search: <strong>"{searchText}"</strong>
                </Tag>
              )}

              {statusFilter !== "all" && (
                <Tag icon={<FilterOutlined />} color="cyan" className="text-sm">
                  Status: {getStatusFilterLabel()}
                </Tag>
              )}

              {pickStatusFilter !== "all" && (
                <Tag
                  icon={<FilterOutlined />}
                  color="purple"
                  className="text-sm"
                >
                  Cherry-Pick: {getPickStatusFilterLabel()}
                </Tag>
              )}

              {filteredCount !== totalCount && (
                <Tag color="default" className="text-sm">
                  Showing <strong>{filteredCount}</strong> of{" "}
                  <strong>{totalCount}</strong> commits
                </Tag>
              )}
            </div>

            {/* Right side: Counts and actions */}
            <div className="flex items-center gap-3">
              {/* Selection counts */}
              {hasSelections && (
                <Space size="small" className="text-sm">
                  {selectedCount > 0 && (
                    <Tooltip title="Number of commits selected with checkboxes">
                      <Badge
                        count={selectedCount}
                        style={{ backgroundColor: "#1890ff" }}
                        showZero={false}
                      >
                        <span className="text-gray-600">Selected</span>
                      </Badge>
                    </Tooltip>
                  )}

                  {pickedCount > 0 && (
                    <Dropdown
                      menu={{
                        items: [
                          {
                            key: "filter",
                            label: "Show only marked commits",
                            icon: <FilterOutlined />,
                            onClick: onFilterToMarked,
                          },
                          {
                            key: "copy",
                            label: "Copy all marked commands",
                            icon: <CopyOutlined />,
                            onClick: onCopyMarkedCommands,
                          },
                          {
                            type: "divider",
                          },
                          {
                            key: "clear",
                            label: "Clear all marked",
                            danger: true,
                            icon: <ClearOutlined />,
                            onClick: () => {
                              if (
                                window.confirm(
                                  `Are you sure you want to unmark all ${pickedCount} commit(s)?`
                                )
                              ) {
                                onClearAllMarked();
                                message.success(
                                  `Cleared ${pickedCount} marked commit(s)`
                                );
                              }
                            },
                          },
                        ],
                      }}
                      trigger={["click"]}
                    >
                      <Tooltip title="Click for actions on marked commits">
                        <Badge
                          count={pickedCount}
                          style={{ backgroundColor: "#52c41a" }}
                          showZero={false}
                        >
                          <span
                            className="text-gray-600 flex items-center gap-1 cursor-pointer hover:text-blue-600 transition-colors"
                            style={{ userSelect: "none" }}
                          >
                            <StarFilled className="text-orange-500" />
                            Marked
                            <DownOutlined className="text-xs" />
                          </span>
                        </Badge>
                      </Tooltip>
                    </Dropdown>
                  )}

                  {excludedCount > 0 && (
                    <Dropdown
                      menu={{
                        items: [
                          {
                            key: "filter",
                            label: "Show only excluded commits",
                            icon: <FilterOutlined />,
                            onClick: onFilterToExcluded,
                          },
                          {
                            type: "divider",
                          },
                          {
                            key: "clear",
                            label: "Clear all excluded",
                            danger: true,
                            icon: <ClearOutlined />,
                            onClick: () => {
                              if (
                                window.confirm(
                                  `Are you sure you want to remove exclusion from all ${excludedCount} commit(s)?`
                                )
                              ) {
                                onClearAllExcluded();
                                message.success(
                                  `Cleared ${excludedCount} excluded commit(s)`
                                );
                              }
                            },
                          },
                        ],
                      }}
                      trigger={["click"]}
                    >
                      <Tooltip title="Click for actions on excluded commits">
                        <Badge
                          count={excludedCount}
                          style={{ backgroundColor: "#8c8c8c" }}
                          showZero={false}
                        >
                          <span
                            className="text-gray-600 flex items-center gap-1 cursor-pointer hover:text-blue-600 transition-colors"
                            style={{ userSelect: "none" }}
                          >
                            <CloseCircleOutlined />
                            Excluded
                            <DownOutlined className="text-xs" />
                          </span>
                        </Badge>
                      </Tooltip>
                    </Dropdown>
                  )}
                </Space>
              )}

              {/* Action buttons */}
              <Space size="small">
                {hasActiveFilters && (
                  <Tooltip title="Clear all active filters and search">
                    <Button
                      type="text"
                      size="small"
                      icon={<ClearOutlined />}
                      onClick={onClearFilters}
                    >
                      Clear Filters
                    </Button>
                  </Tooltip>
                )}

                {showScrollToTop && isSticky && (
                  <Tooltip title="Scroll to top">
                    <Button
                      type="primary"
                      size="small"
                      icon={<UpOutlined />}
                      onClick={onScrollToTop}
                    >
                      Top
                    </Button>
                  </Tooltip>
                )}
              </Space>
            </div>
          </div>
        </div>
      </div>
      {/* Spacer to prevent content jump when sticky */}
      {isSticky && <div style={{ height: "60px" }} />}
    </>
  );
};

StickyContextBar.propTypes = {
  searchText: PropTypes.string,
  statusFilter: PropTypes.string,
  pickStatusFilter: PropTypes.string,
  selectedCount: PropTypes.number,
  pickedCount: PropTypes.number,
  excludedCount: PropTypes.number,
  totalCount: PropTypes.number,
  filteredCount: PropTypes.number,
  onClearFilters: PropTypes.func,
  onScrollToTop: PropTypes.func,
  showScrollToTop: PropTypes.bool,
  onClearAllMarked: PropTypes.func,
  onClearAllExcluded: PropTypes.func,
  onFilterToMarked: PropTypes.func,
  onFilterToExcluded: PropTypes.func,
  onCopyMarkedCommands: PropTypes.func,
  targetBranch: PropTypes.string,
  isMaster: PropTypes.bool,
};

StickyContextBar.defaultProps = {
  searchText: "",
  statusFilter: "all",
  pickStatusFilter: "all",
  selectedCount: 0,
  pickedCount: 0,
  excludedCount: 0,
  totalCount: 0,
  filteredCount: 0,
  showScrollToTop: true,
  onClearAllMarked: () => {},
  onClearAllExcluded: () => {},
  onFilterToMarked: () => {},
  onFilterToExcluded: () => {},
  onCopyMarkedCommands: () => {},
  targetBranch: "",
  isMaster: false,
};
