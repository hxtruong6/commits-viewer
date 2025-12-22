import { useState, useMemo, useRef, useEffect } from "react";
import PropTypes from "prop-types";
import { Input, AutoComplete, Tag, Space, Button, Tooltip, Badge } from "antd";
import {
  SearchOutlined,
  CloseOutlined,
  FilterOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import { useFilterStore } from "../stores/useFilterStore";
import { normalizeTicketId } from "../utils/ticketUtils";

const { Search } = Input;

/**
 * JIRA Ticket Quick Search Component
 * Provides autocomplete search, filter chips, and popular tickets pills
 */
export const JIRATicketQuickSearch = ({ ticketIndex }) => {
  const filterStore = useFilterStore();
  const [searchValue, setSearchValue] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const searchInputRef = useRef(null);

  const selectedTickets = filterStore.selectedTickets;
  const availableTickets = filterStore.getAvailableTickets();
  const popularTickets = filterStore.getPopularTickets(5);
  const recentTickets = filterStore.getRecentTickets();

  // Filter and sort autocomplete options
  const autocompleteOptions = useMemo(() => {
    if (!searchValue.trim()) {
      // Show recent tickets first (sorted alphabetically), then popular tickets (sorted alphabetically)
      const recentOptions = recentTickets
        .filter((ticket) => ticketIndex[ticket])
        .sort((a, b) => a.localeCompare(b)) // Sort alphabetically
        .map((ticket) => createOption(ticket, ticketIndex[ticket], "recent"));

      const popularOptions = popularTickets
        .filter((ticket) => !recentTickets.includes(ticket))
        .sort((a, b) => a.localeCompare(b)) // Sort alphabetically
        .map((ticket) => createOption(ticket, ticketIndex[ticket], "popular"));

      return [...recentOptions, ...popularOptions].slice(0, 10);
    }

    // Filter by search value and sort alphabetically
    const searchLower = searchValue.toLowerCase().trim();
    const matchingTickets = availableTickets
      .filter((ticket) => ticket.toLowerCase().includes(searchLower))
      .sort((a, b) => a.localeCompare(b)); // Sort alphabetically

    return matchingTickets
      .slice(0, 10)
      .map((ticket) => createOption(ticket, ticketIndex[ticket], "search"));
  }, [
    searchValue,
    availableTickets,
    ticketIndex,
    recentTickets,
    popularTickets,
  ]);

  // Create option object for autocomplete
  function createOption(ticket, ticketData, type = "search") {
    const prCount = ticketData?.prs?.length || 0;
    const commitCount = ticketData?.totalCommits || 0;
    const orphanedCount = ticketData?.orphanedCommits?.length || 0;

    let countText = "";
    if (prCount > 0 && orphanedCount > 0) {
      countText = `${prCount} PR${
        prCount > 1 ? "s" : ""
      }, ${orphanedCount} commit${orphanedCount > 1 ? "s" : ""}`;
    } else if (prCount > 0) {
      countText = `${prCount} PR${prCount > 1 ? "s" : ""}`;
    } else if (orphanedCount > 0) {
      countText = `${orphanedCount} commit${orphanedCount > 1 ? "s" : ""}`;
    }

    const typeLabel =
      type === "recent" ? "Recent" : type === "popular" ? "Popular" : "";

    return {
      value: ticket,
      label: (
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <span className="font-medium">{ticket}</span>
            {typeLabel && (
              <Tag color={type === "recent" ? "blue" : "orange"} size="small">
                {typeLabel}
              </Tag>
            )}
          </div>
          {countText && (
            <span className="text-xs text-gray-500 ml-2">{countText}</span>
          )}
        </div>
      ),
      ticket,
      prCount,
      commitCount,
    };
  }

  // Handle ticket selection from autocomplete
  const handleSelect = (value, option) => {
    const normalizedTicket = normalizeTicketId(value);
    if (normalizedTicket && !selectedTickets.includes(normalizedTicket)) {
      filterStore.addTicket(normalizedTicket);
    }
    setSearchValue("");
    setIsDropdownOpen(false);
  };

  // Handle manual input (Enter key)
  const handleSearch = (value) => {
    if (!value.trim()) return;

    const normalizedTicket = normalizeTicketId(value.trim());
    if (normalizedTicket) {
      if (!selectedTickets.includes(normalizedTicket)) {
        filterStore.addTicket(normalizedTicket);
      }
      setSearchValue("");
      setIsDropdownOpen(false);
    }
  };

  // Handle popular ticket click
  const handlePopularTicketClick = (ticket) => {
    if (!selectedTickets.includes(ticket)) {
      filterStore.addTicket(ticket);
    } else {
      filterStore.removeTicket(ticket);
    }
  };

  // Keyboard shortcut: Cmd/Ctrl + K to focus (only if no input is already focused)
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Only handle if Cmd/Ctrl + K and no input/textarea is currently focused
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key === "k" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        // Only focus if this component's input exists and isn't already focused
        if (
          searchInputRef.current &&
          document.activeElement !== searchInputRef.current.input
        ) {
          searchInputRef.current.focus();
          setIsDropdownOpen(true);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Calculate filtered PR count
  const filteredPRCount = useMemo(() => {
    if (selectedTickets.length === 0) return 0;
    const uniquePRs = new Set();
    selectedTickets.forEach((ticket) => {
      const ticketData = ticketIndex[ticket];
      if (ticketData?.prs) {
        ticketData.prs.forEach((pr) => uniquePRs.add(pr.prNumber));
      }
    });
    return uniquePRs.size;
  }, [selectedTickets, ticketIndex]);

  if (availableTickets.length === 0) {
    return null; // Don't show if no tickets available
  }

  return (
    <div className="mb-4 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <FilterOutlined className="text-blue-600" />
          <span className="font-medium text-sm text-gray-700">
            JIRA Ticket Quick Search
          </span>
          {selectedTickets.length > 0 && (
            <Badge
              count={selectedTickets.length}
              style={{ backgroundColor: "#1890ff" }}
              className="ml-2"
            />
          )}
          {filteredPRCount > 0 && (
            <span className="text-xs text-gray-600 ml-2">
              ({filteredPRCount} PR{filteredPRCount > 1 ? "s" : ""} match)
            </span>
          )}
        </div>
        {selectedTickets.length > 0 && (
          <Tooltip title="Clear all filters (Cmd/Ctrl + K to search)">
            <Button
              type="link"
              size="small"
              icon={<CloseOutlined />}
              onClick={() => {
                filterStore.clearJIRAFilter();
              }}
              className="p-0 h-auto text-gray-600 hover:text-red-600"
            >
              Clear All
            </Button>
          </Tooltip>
        )}
      </div>

      {/* Search Input with Autocomplete */}
      <div className="mb-3">
        <AutoComplete
          value={searchValue}
          options={autocompleteOptions}
          onSelect={handleSelect}
          onSearch={setSearchValue}
          open={isDropdownOpen}
          onOpenChange={setIsDropdownOpen}
          style={{ width: "100%" }}
          filterOption={false} // We handle filtering in useMemo
          notFoundContent={
            searchValue.trim() ? (
              <div className="text-center py-2 text-sm text-gray-500">
                No tickets found matching "{searchValue}"
              </div>
            ) : (
              <div className="text-center py-2 text-sm text-gray-500">
                Start typing to search tickets...
              </div>
            )
          }
        >
          <Search
            ref={searchInputRef}
            placeholder="Search JIRA tickets (e.g., FRONT-1234) or press Cmd/Ctrl + K"
            allowClear
            enterButton="Add"
            onSearch={handleSearch}
            size="large"
            prefix={<SearchOutlined />}
            onFocus={() => {
              // Only open dropdown if not already open to prevent duplicate opens
              if (!isDropdownOpen) {
                setIsDropdownOpen(true);
              }
            }}
            onChange={(e) => {
              // Open dropdown when user starts typing
              if (e.target.value && !isDropdownOpen) {
                setIsDropdownOpen(true);
              }
            }}
          />
        </AutoComplete>
        <div className="text-xs text-gray-500 mt-1">
          💡 Tip: Click ticket links in commits to add them quickly
        </div>
      </div>

      {/* Active Filter Chips */}
      {selectedTickets.length > 0 && (
        <div className="mb-3">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-medium text-gray-700">
              Active Filters:
            </span>
          </div>
          <Space size={[8, 8]} wrap>
            {[...selectedTickets]
              .sort((a, b) => a.localeCompare(b))
              .map((ticket) => {
                const ticketData = ticketIndex[ticket];
                const prCount = ticketData?.prs?.length || 0;
                const commitCount = ticketData?.totalCommits || 0;

                return (
                  <Tooltip
                    key={ticket}
                    title={
                      prCount > 0
                        ? `${prCount} PR${
                            prCount > 1 ? "s" : ""
                          }, ${commitCount} commit${commitCount > 1 ? "s" : ""}`
                        : `${commitCount} commit${commitCount > 1 ? "s" : ""}`
                    }
                  >
                    <Tag
                      closable
                      onClose={(e) => {
                        e.stopPropagation();
                        filterStore.removeTicket(ticket);
                      }}
                      color="blue"
                      className="cursor-pointer hover:shadow-md transition-shadow"
                      style={{
                        fontSize: "12px",
                        padding: "4px 8px",
                        borderRadius: "4px",
                      }}
                    >
                      {ticket}
                      {prCount > 0 && (
                        <span className="ml-1 text-xs opacity-75">
                          ({prCount} PR{prCount > 1 ? "s" : ""})
                        </span>
                      )}
                    </Tag>
                  </Tooltip>
                );
              })}
          </Space>
        </div>
      )}

      {/* Popular Tickets Pills */}
      {popularTickets.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-2">
            <ThunderboltOutlined className="text-orange-500 text-xs" />
            <span className="text-xs font-medium text-gray-700">
              Popular Tickets:
            </span>
          </div>
          <Space size={[8, 8]} wrap>
            {popularTickets.map((ticket) => {
              const ticketData = ticketIndex[ticket];
              const prCount = ticketData?.prs?.length || 0;
              const commitCount = ticketData?.totalCommits || 0;
              const isSelected = selectedTickets.includes(ticket);

              return (
                <Tooltip
                  key={ticket}
                  title={`${prCount} PR${
                    prCount > 1 ? "s" : ""
                  }, ${commitCount} commit${
                    commitCount > 1 ? "s" : ""
                  } - Click to ${isSelected ? "remove" : "add"} filter`}
                >
                  <Tag
                    onClick={() => handlePopularTicketClick(ticket)}
                    color={isSelected ? "blue" : "default"}
                    className="cursor-pointer hover:shadow-md transition-all"
                    style={{
                      fontSize: "12px",
                      padding: "4px 10px",
                      borderRadius: "4px",
                      border: isSelected
                        ? "2px solid #1890ff"
                        : "1px solid #d9d9d9",
                    }}
                  >
                    {ticket}
                    <span className="ml-1 text-xs opacity-75">
                      (
                      {prCount > 0
                        ? `${prCount} PRs`
                        : `${commitCount} commits`}
                      )
                    </span>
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

JIRATicketQuickSearch.propTypes = {
  ticketIndex: PropTypes.object.isRequired,
};
