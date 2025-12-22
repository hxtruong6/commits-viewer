import { useState, useMemo, useEffect } from "react";
import PropTypes from "prop-types";
import { Input, Select, Space, Button, Badge, Tooltip } from "antd";
import {
  SearchOutlined,
  ClearOutlined,
  FilterOutlined,
  QuestionCircleOutlined,
} from "@ant-design/icons";

const { Search } = Input;

/**
 * Search and Filter Component for Commits
 */
export const SearchAndFilter = ({
  commits,
  onFilterChange,
  searchPlaceholder = "Search by commit message, PR, or author...",
  onFilterStateChange, // Callback to expose filter state to parent
  externalClearTrigger, // External trigger to clear filters
}) => {
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [pickStatusFilter, setPickStatusFilter] = useState("all");

  // Expose filter state to parent component
  useEffect(() => {
    if (onFilterStateChange) {
      onFilterStateChange({
        searchText,
        statusFilter,
        pickStatusFilter,
      });
    }
  }, [searchText, statusFilter, pickStatusFilter, onFilterStateChange]);

  // Handle external clear trigger
  useEffect(() => {
    if (externalClearTrigger) {
      setSearchText("");
      setStatusFilter("all");
      setPickStatusFilter("all");
      onFilterChange(commits);
      if (onFilterStateChange) {
        onFilterStateChange({
          searchText: "",
          statusFilter: "all",
          pickStatusFilter: "all",
        });
      }
    }
  }, [externalClearTrigger, commits, onFilterChange, onFilterStateChange]);

  const handleSearch = (value) => {
    setSearchText(value);
    applyFilters(value, statusFilter, pickStatusFilter);
  };

  const handleStatusFilter = (value) => {
    setStatusFilter(value);
    applyFilters(searchText, value, pickStatusFilter);
  };

  const handlePickStatusFilter = (value) => {
    setPickStatusFilter(value);
    applyFilters(searchText, statusFilter, value);
  };

  const applyFilters = (search, status, pickStatus) => {
    let filtered = commits;

    // Search filter
    if (search) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter((commit) => {
        const message = commit.commit.message.toLowerCase();
        const author = commit.commit.author.name.toLowerCase();
        const sha = commit.sha.toLowerCase();
        const prMatch = commit.commit.message.match(/#(\d+)/);
        const prNumber = prMatch ? prMatch[1] : "";

        // Also search for PR in format "PR #123" or just "123"
        const searchIsPrNumber = /^#?\d+$/.test(search.trim());
        const searchPrNumber = search.trim().replace(/^#/, "");

        return (
          message.includes(searchLower) ||
          author.includes(searchLower) ||
          sha.includes(searchLower) ||
          (searchIsPrNumber && prNumber === searchPrNumber) ||
          prNumber.includes(searchPrNumber)
        );
      });
    }

    // Status filter (Unique/Duplicate)
    if (status !== "all") {
      filtered = filtered.filter((commit) => {
        if (status === "unique") return commit.isDup === true;
        if (status === "duplicate") return commit.isDup === false;
        return true;
      });
    }

    // Pick status filter
    if (pickStatus !== "all") {
      filtered = filtered.filter((commit) => {
        if (pickStatus === "picked") return commit.isPicked === true;
        if (pickStatus === "skipped") return commit.isSkipped === true;
        if (pickStatus === "none") return !commit.isPicked && !commit.isSkipped;
        return true;
      });
    }

    onFilterChange(filtered);
  };

  const handleClear = () => {
    setSearchText("");
    setStatusFilter("all");
    setPickStatusFilter("all");
    onFilterChange(commits);
    // Notify parent of cleared state
    if (onFilterStateChange) {
      onFilterStateChange({
        searchText: "",
        statusFilter: "all",
        pickStatusFilter: "all",
      });
    }
  };

  const hasActiveFilters =
    searchText || statusFilter !== "all" || pickStatusFilter !== "all";

  return (
    <div className="mb-4 p-4 bg-gray-50 rounded-lg border">
      <div className="flex items-center gap-2 mb-3">
        <FilterOutlined className="text-gray-600" />
        <span className="font-medium text-gray-700">Search & Filter</span>
        {hasActiveFilters && (
          <Badge
            count={
              (searchText ? 1 : 0) +
              (statusFilter !== "all" ? 1 : 0) +
              (pickStatusFilter !== "all" ? 1 : 0)
            }
            style={{ backgroundColor: "#1890ff" }}
          />
        )}
      </div>

      <Space direction="vertical" className="w-full" size="middle">
        <Search
          placeholder="Search commits by message, PR number (e.g., 1878), author, or SHA..."
          allowClear
          value={searchText}
          onChange={(e) => handleSearch(e.target.value)}
          onSearch={handleSearch}
          prefix={<SearchOutlined />}
          size="large"
        />

        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600 min-w-[80px]">Status:</span>
            <Select
              value={statusFilter}
              onChange={handleStatusFilter}
              style={{ width: 200 }}
              options={[
                { label: "All", value: "all" },
                {
                  label: "Can Cherry-Pick",
                  value: "unique",
                },
                {
                  label: "Already in Target",
                  value: "duplicate",
                },
              ]}
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600 min-w-[100px]">
              Action Status:
            </span>
            <Select
              value={pickStatusFilter}
              onChange={handlePickStatusFilter}
              style={{ width: 200 }}
              options={[
                { label: "All", value: "all" },
                { label: "Marked for Cherry-Pick", value: "picked" },
                { label: "Excluded", value: "skipped" },
                { label: "Not Selected", value: "none" },
              ]}
            />
          </div>

          {hasActiveFilters && (
            <Button icon={<ClearOutlined />} onClick={handleClear} size="small">
              Clear Filters
            </Button>
          )}
        </div>
      </Space>
    </div>
  );
};

SearchAndFilter.propTypes = {
  commits: PropTypes.array.isRequired,
  onFilterChange: PropTypes.func.isRequired,
  searchPlaceholder: PropTypes.string,
  onFilterStateChange: PropTypes.func, // Callback to expose filter state
  externalClearTrigger: PropTypes.any, // External trigger to clear filters
};
