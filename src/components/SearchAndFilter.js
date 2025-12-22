import { useEffect, useCallback } from "react";
import PropTypes from "prop-types";
import { Input, Select, Space, Button, Badge } from "antd";
import {
  SearchOutlined,
  ClearOutlined,
  FilterOutlined,
} from "@ant-design/icons";
import { useFilterStore } from "../stores/useFilterStore";

const { Search } = Input;

/**
 * Search and Filter Component for Commits
 * Now uses Zustand filter store for state management
 */
export const SearchAndFilter = ({
  commits,
  onFilterChange,
  searchPlaceholder = "Search by commit message, PR, or author...",
  isMaster = false, // Required to know which branch's filter state to use
  externalClearTrigger, // External trigger to clear filters
}) => {
  const filterStore = useFilterStore();

  // Get filter state from store
  const searchText = filterStore.getSearchText(isMaster);
  const statusFilter = filterStore.getStatusFilter(isMaster);
  const pickStatusFilter = filterStore.getPickStatusFilter(isMaster);

  // Handle external clear trigger
  useEffect(() => {
    if (externalClearTrigger) {
      filterStore.clearFilters(isMaster);
      onFilterChange(commits);
    }
  }, [externalClearTrigger, commits, onFilterChange, isMaster, filterStore]);

  const applyFilters = useCallback(
    (search, status, pickStatus) => {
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
          if (pickStatus === "none")
            return !commit.isPicked && !commit.isSkipped;
          return true;
        });
      }

      onFilterChange(filtered);
    },
    [commits, onFilterChange]
  );

  const handleSearch = (value) => {
    filterStore.setSearchText(value, isMaster);
    // Get updated values from store and apply filters
    const currentStatusFilter = filterStore.getStatusFilter(isMaster);
    const currentPickStatusFilter = filterStore.getPickStatusFilter(isMaster);
    applyFilters(value, currentStatusFilter, currentPickStatusFilter);
  };

  const handleStatusFilter = (value) => {
    filterStore.setStatusFilter(value, isMaster);
    const currentSearchText = filterStore.getSearchText(isMaster);
    const currentPickStatusFilter = filterStore.getPickStatusFilter(isMaster);
    applyFilters(currentSearchText, value, currentPickStatusFilter);
  };

  const handlePickStatusFilter = (value) => {
    filterStore.setPickStatusFilter(value, isMaster);
    const currentSearchText = filterStore.getSearchText(isMaster);
    const currentStatusFilter = filterStore.getStatusFilter(isMaster);
    applyFilters(currentSearchText, currentStatusFilter, value);
  };

  // Apply filters when store state changes (for external updates)
  useEffect(() => {
    applyFilters(searchText, statusFilter, pickStatusFilter);
  }, [searchText, statusFilter, pickStatusFilter, applyFilters]);

  const handleClear = () => {
    filterStore.clearFilters(isMaster);
    onFilterChange(commits);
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
  isMaster: PropTypes.bool.isRequired, // Required to know which branch's filter state
  externalClearTrigger: PropTypes.any, // External trigger to clear filters
};
