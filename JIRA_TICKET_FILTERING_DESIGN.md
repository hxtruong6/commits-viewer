# JIRA Ticket Filtering Feature - Design Document

## Executive Summary

This document outlines the design and implementation plan for a JIRA ticket-based filtering feature that allows users to select specific JIRA tickets and view only the Pull Requests (PRs) linked to those tickets. This feature is critical for release management workflows where release PRs contain multiple PRs related to specific JIRA tickets.

**Version:** 1.0  
**Date:** 2024  
**Author:** Senior Architecture Team  
**Status:** Design Phase

---

## Table of Contents

1. [Problem Statement](#problem-statement)
2. [Goals & Objectives](#goals--objectives)
3. [User Stories & Scenarios](#user-stories--scenarios)
4. [User Flow](#user-flow)
5. [Architecture Overview](#architecture-overview)
6. [Technical Design](#technical-design)
7. [Data Model](#data-model)
8. [UI/UX Design](#uiux-design)
9. [Implementation Plan](#implementation-plan)
10. [Edge Cases & Error Handling](#edge-cases--error-handling)
11. [Performance Considerations](#performance-considerations)
12. [Security Considerations](#security-considerations)
13. [Testing Strategy](#testing-strategy)
14. [Future Enhancements](#future-enhancements)

---

## Problem Statement

### Current State

- Users can view all commits and PRs in a branch comparison
- PRs are displayed in a summary view grouped by PR number
- JIRA tickets are parsed from commit messages and displayed as links
- **No way to filter PRs by JIRA ticket association**
- **No way to see which PRs belong to a specific release (JIRA ticket)**

### Pain Points

1. **Release Management Complexity**: When preparing a release PR, users need to manually identify which PRs belong to specific JIRA tickets
2. **Time-Consuming Manual Work**: Users must scan through hundreds of commits/PRs to find those related to specific tickets
3. **Error-Prone Process**: Manual filtering increases the risk of missing PRs or including unrelated PRs in a release
4. **Lack of Visibility**: No clear view of which PRs are associated with which JIRA tickets

### Business Value

- **Time Savings**: Reduce release preparation time from hours to minutes
- **Accuracy**: Ensure all related PRs are included in release PRs
- **Traceability**: Clear mapping between JIRA tickets and PRs
- **Workflow Enhancement**: Streamline the release management process

---

## Goals & Objectives

### Primary Goals

1. **Enable JIRA Ticket Selection**: Allow users to select one or multiple JIRA tickets
2. **Filter PRs by JIRA Association**: Display only PRs that contain commits referencing selected JIRA tickets
3. **Maintain Existing Functionality**: All current features (cherry-pick, exclude, etc.) must continue to work
4. **Performance**: Filtering should be instant (< 100ms) even with thousands of commits

### Success Criteria

- Users can select JIRA tickets and see filtered PR list within 2 seconds
- Filter accuracy: 100% of PRs shown are correctly linked to selected tickets
- No performance degradation when filtering is active
- Feature is discoverable and intuitive for new users

---

## User Stories & Scenarios

### User Story 1: Release Manager Preparing Release PR

**As a** Release Manager  
**I want to** select JIRA tickets for a release (e.g., FRONT-1234, FRONT-5678)  
**So that** I can see only the PRs related to those tickets and include them in my release PR

**Acceptance Criteria:**

- User can input/select JIRA ticket IDs
- System filters and displays only PRs containing commits with those JIRA tickets
- User can see which commits in each PR reference the selected tickets
- User can still mark/unmark PRs for cherry-pick

### User Story 2: Developer Verifying Ticket Coverage

**As a** Developer  
**I want to** verify that all PRs for a specific JIRA ticket are included in a release  
**So that** I can ensure complete feature delivery

**Acceptance Criteria:**

- User can select a single JIRA ticket
- System shows all PRs containing that ticket
- User can see commit count per PR
- User can verify all related commits are present

### User Story 3: QA Testing Specific Features

**As a** QA Engineer  
**I want to** filter PRs by JIRA ticket to test specific features  
**So that** I can focus my testing on the relevant changes

**Acceptance Criteria:**

- User can select multiple JIRA tickets
- System shows combined list of PRs for all selected tickets
- User can see which ticket each PR is associated with
- User can navigate to PR details easily

### Scenario 1: Single Ticket Release

1. User opens Commits Viewer
2. User fetches commits for branch comparison
3. User sees PR Summary with all PRs
4. User clicks "Filter by JIRA Ticket" button
5. User enters "FRONT-1234" in ticket selector
6. System filters and shows only PRs containing FRONT-1234
7. User reviews the filtered PRs
8. User marks relevant PRs for cherry-pick
9. User copies cherry-pick commands

### Scenario 2: Multi-Ticket Release

1. User selects multiple JIRA tickets: ["FRONT-1234", "FRONT-5678", "FRONT-9012"]
2. System shows all PRs that contain ANY of the selected tickets
3. User sees PRs grouped by which tickets they contain
4. User can see ticket badges on each PR showing which tickets it's linked to
5. User can deselect a ticket to refine the filter

### Scenario 3: Ticket Not Found

1. User enters "FRONT-9999" (ticket not in any commit)
2. System shows empty state: "No PRs found for selected JIRA tickets"
3. System suggests: "Try selecting different tickets or check ticket ID format"
4. User can clear filter to see all PRs again

---

## User Flow

### Main Flow: Filter PRs by JIRA Ticket

```
┌─────────────────────────────────────────────────────────────┐
│                    Commits Viewer Page                       │
│  [Repository] [Branch1] [Branch2] [Fetch Commits]          │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    PR Summary Section                        │
│  PR Summary (45 PRs)                                         │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ [Filter by JIRA Ticket ▼] [Clear Filter]            │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                              │
│  [Picked PRs] [Skipped PRs] [Not Selected PRs]             │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼ (User clicks "Filter by JIRA Ticket")
┌─────────────────────────────────────────────────────────────┐
│              JIRA Ticket Selector Modal/Dropdown            │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Select JIRA Tickets:                                 │   │
│  │ [FRONT-1234] [FRONT-5678] [FRONT-9012]              │   │
│  │                                                       │   │
│  │ Available Tickets (from commits):                    │   │
│  │ ☑ FRONT-1234 (5 PRs)                                │   │
│  │ ☐ FRONT-5678 (3 PRs)                                │   │
│  │ ☐ FRONT-9012 (8 PRs)                                │   │
│  │ ☐ FRONT-3456 (1 PR)                                 │   │
│  │ ...                                                  │   │
│  │                                                       │   │
│  │ [Apply Filter] [Cancel]                             │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼ (User selects tickets and applies)
┌─────────────────────────────────────────────────────────────┐
│                    Filtered PR Summary                       │
│  Filtered by: [FRONT-1234] [FRONT-5678] [×] [×]            │
│  Showing 8 PRs (of 45 total)                                │
│                                                              │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ PR #1234 [FRONT-1234] [FRONT-5678]                  │   │
│  │ PR #2345 [FRONT-1234]                               │   │
│  │ PR #3456 [FRONT-5678]                               │   │
│  │ ...                                                  │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### Alternative Flow: Quick Filter from Commit View

```
User viewing commits
    │
    ▼
User sees JIRA ticket link in commit message
    │
    ▼
User clicks JIRA ticket link
    │
    ▼
System automatically filters PRs to show only those containing this ticket
    │
    ▼
User sees filtered view with ticket badge showing active filter
```

---

## Architecture Overview

### High-Level Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                      UI Layer                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ JIRAFilter   │  │ PRSummary    │  │ CommitItem   │      │
│  │ Component    │  │ (Enhanced)   │  │ (Enhanced)   │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│                    Business Logic Layer                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ useJIRA      │  │ usePRFilter  │  │ TicketParser │      │
│  │ Filter       │  │              │  │              │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│                      Data Layer                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Commit Data  │  │ PR Index     │  │ Ticket Index │      │
│  │ (from API)   │  │ (in-memory)  │  │ (in-memory)  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└──────────────────────────────────────────────────────────────┘
```

### Component Hierarchy

```
CommitsViewer (index.js)
├── ComparisonSummary
├── PRSummary (Enhanced)
│   ├── JIRAFilterSelector (NEW)
│   ├── FilteredPRList (NEW)
│   └── PRTags (Enhanced)
└── BranchItem
    └── CommitItem (Enhanced - clickable JIRA links)
```

---

## Technical Design

### 1. Data Structures

#### Ticket-to-PR Mapping

```javascript
// In-memory index built from commits
const ticketToPRIndex = {
  "FRONT-1234": {
    ticketId: "FRONT-1234",
    prs: [
      { prNumber: "1234", commits: ["sha1", "sha2"] },
      { prNumber: "2345", commits: ["sha3"] }
    ],
    totalCommits: 3
  },
  "FRONT-5678": {
    ticketId: "FRONT-5678",
    prs: [
      { prNumber: "3456", commits: ["sha4", "sha5", "sha6"] }
    ],
    totalCommits: 3
  }
}
```

#### PR-to-Ticket Mapping

```javascript
// Reverse index for quick lookup
const prToTicketIndex = {
  "1234": ["FRONT-1234"],
  "2345": ["FRONT-1234"],
  "3456": ["FRONT-5678", "FRONT-9012"] // PR can have multiple tickets
}
```

### 2. Custom Hooks

#### `useJIRAFilter.js`

```javascript
/**
 * Hook for managing JIRA ticket filtering
 * 
 * @param {Array} commits - All commits from both branches
 * @returns {Object} Filter state and methods
 */
const useJIRAFilter = (commits) => {
  const [selectedTickets, setSelectedTickets] = useState([]);
  const [ticketIndex, setTicketIndex] = useState({});
  
  // Build ticket index from commits
  useEffect(() => {
    const index = buildTicketIndex(commits);
    setTicketIndex(index);
  }, [commits]);
  
  // Get available tickets
  const availableTickets = useMemo(() => {
    return Object.keys(ticketIndex).sort();
  }, [ticketIndex]);
  
  // Filter PRs by selected tickets
  const filteredPRs = useMemo(() => {
    if (selectedTickets.length === 0) return null; // No filter
    return filterPRsByTickets(commits, selectedTickets, ticketIndex);
  }, [commits, selectedTickets, ticketIndex]);
  
  return {
    selectedTickets,
    setSelectedTickets,
    availableTickets,
    filteredPRs,
    ticketIndex,
    clearFilter: () => setSelectedTickets([])
  };
};
```

#### `usePRFilter.js`

```javascript
/**
 * Hook for filtering and grouping PRs
 */
const usePRFilter = (commits, selectedTickets, ticketIndex) => {
  // Extract all PRs
  const allPRs = useMemo(() => extractPRs(commits), [commits]);
  
  // Filter PRs if tickets are selected
  const filteredPRs = useMemo(() => {
    if (!selectedTickets || selectedTickets.length === 0) {
      return allPRs;
    }
    return allPRs.filter(pr => {
      const prTickets = getTicketsForPR(pr, commits, ticketIndex);
      return prTickets.some(ticket => selectedTickets.includes(ticket));
    });
  }, [allPRs, selectedTickets, commits, ticketIndex]);
  
  // Group PRs by ticket (for display)
  const prsByTicket = useMemo(() => {
    return groupPRsByTicket(filteredPRs, commits, ticketIndex);
  }, [filteredPRs, commits, ticketIndex]);
  
  return {
    allPRs,
    filteredPRs,
    prsByTicket,
    isFiltered: selectedTickets && selectedTickets.length > 0
  };
};
```

### 3. Utility Functions

#### `ticketUtils.js`

```javascript
/**
 * Extract all JIRA tickets from commits and build index
 */
export const buildTicketIndex = (commits) => {
  const index = {};
  
  commits.forEach(commit => {
    const tickets = extractTicketsFromCommit(commit);
    const prNumber = extractPRNumber(commit);
    
    if (!prNumber) return;
    
    tickets.forEach(ticket => {
      if (!index[ticket]) {
        index[ticket] = {
          ticketId: ticket,
          prs: new Map(),
          totalCommits: 0
        };
      }
      
      const ticketData = index[ticket];
      if (!ticketData.prs.has(prNumber)) {
        ticketData.prs.set(prNumber, []);
      }
      
      ticketData.prs.get(prNumber).push(commit.sha);
      ticketData.totalCommits++;
    });
  });
  
  // Convert Map to Array for easier serialization
  Object.keys(index).forEach(ticket => {
    index[ticket].prs = Array.from(index[ticket].prs.entries()).map(([pr, shas]) => ({
      prNumber: pr,
      commits: shas
    }));
  });
  
  return index;
};

/**
 * Extract JIRA tickets from commit message
 */
export const extractTicketsFromCommit = (commit) => {
  const message = commit.commit.message;
  const matches = message.matchAll(new RegExp(JIRA_REGEX.source, JIRA_REGEX.flags + "g"));
  const tickets = [];
  
  for (const match of matches) {
    const ticket = normalizeTicketId(match[0]);
    if (ticket && !tickets.includes(ticket)) {
      tickets.push(ticket);
    }
  }
  
  return tickets;
};

/**
 * Normalize JIRA ticket ID (handle variations like "FRONT-1234", "FRON-1234", etc.)
 */
export const normalizeTicketId = (ticketString) => {
  // Remove spaces, convert to uppercase
  const cleaned = ticketString.replace(/\s/g, "-").toUpperCase();
  
  // Handle FRON vs FRONT prefix
  if (cleaned.startsWith("FRON-") && !cleaned.startsWith("FRONT-")) {
    return cleaned.replace(/^FRON-/, "FRONT-");
  }
  
  return cleaned;
};

/**
 * Get tickets associated with a PR
 */
export const getTicketsForPR = (pr, commits, ticketIndex) => {
  const tickets = new Set();
  
  pr.commits.forEach(sha => {
    const commit = commits.find(c => c.sha === sha);
    if (commit) {
      const commitTickets = extractTicketsFromCommit(commit);
      commitTickets.forEach(ticket => tickets.add(ticket));
    }
  });
  
  return Array.from(tickets);
};

/**
 * Filter PRs by selected tickets
 */
export const filterPRsByTickets = (commits, selectedTickets, ticketIndex) => {
  const prMap = new Map();
  
  selectedTickets.forEach(ticket => {
    const ticketData = ticketIndex[ticket];
    if (!ticketData) return;
    
    ticketData.prs.forEach(prData => {
      if (!prMap.has(prData.prNumber)) {
        prMap.set(prData.prNumber, {
          number: prData.prNumber,
          commits: [],
          tickets: new Set()
        });
      }
      
      const pr = prMap.get(prData.prNumber);
      prData.commits.forEach(sha => {
        if (!pr.commits.includes(sha)) {
          pr.commits.push(sha);
        }
      });
      pr.tickets.add(ticket);
    });
  });
  
  return Array.from(prMap.values()).map(pr => ({
    ...pr,
    tickets: Array.from(pr.tickets)
  }));
};
```

### 4. Components

#### `JIRAFilterSelector.js` (NEW)

```javascript
import { Select, Tag, Button, Space } from 'antd';
import { CloseOutlined } from '@ant-design/icons';

export const JIRAFilterSelector = ({
  availableTickets,
  selectedTickets,
  onTicketsChange,
  onClear,
  ticketIndex
}) => {
  const options = availableTickets.map(ticket => ({
    value: ticket,
    label: (
      <div className="flex items-center justify-between">
        <span>{ticket}</span>
        <span className="text-xs text-gray-500 ml-2">
          ({ticketIndex[ticket]?.prs.length || 0} PRs)
        </span>
      </div>
    )
  }));

  return (
    <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
      <div className="flex items-center gap-2 mb-2">
        <span className="font-medium text-sm">Filter by JIRA Ticket:</span>
        {selectedTickets.length > 0 && (
          <Button
            type="link"
            size="small"
            icon={<CloseOutlined />}
            onClick={onClear}
          >
            Clear Filter
          </Button>
        )}
      </div>
      
      <Select
        mode="multiple"
        placeholder="Select JIRA tickets (e.g., FRONT-1234)"
        value={selectedTickets}
        onChange={onTicketsChange}
        options={options}
        style={{ width: '100%' }}
        showSearch
        filterOption={(input, option) =>
          option.value.toLowerCase().includes(input.toLowerCase())
        }
      />
      
      {selectedTickets.length > 0 && (
        <div className="mt-2">
          <Space size={[8, 8]} wrap>
            {selectedTickets.map(ticket => (
              <Tag
                key={ticket}
                closable
                onClose={() => {
                  onTicketsChange(selectedTickets.filter(t => t !== ticket));
                }}
                color="blue"
              >
                {ticket}
              </Tag>
            ))}
          </Space>
        </div>
      )}
    </div>
  );
};
```

#### Enhanced `PRSummary.js`

```javascript
// Add JIRA filtering capability
export const PRSummary = ({ commits, pickList, skipList }) => {
  const {
    selectedTickets,
    setSelectedTickets,
    availableTickets,
    ticketIndex,
    clearFilter
  } = useJIRAFilter(commits);
  
  const {
    allPRs,
    filteredPRs,
    isFiltered
  } = usePRFilter(commits, selectedTickets, ticketIndex);
  
  // Use filtered PRs if filter is active
  const displayPRs = isFiltered ? filteredPRs : allPRs;
  
  return (
    <Card
      title={
        <div>
          <span>
            PR Summary{" "}
            <span className="text-sm text-gray-500">
              ({isFiltered ? `${displayPRs.length} of ${allPRs.length}` : displayPRs.length} PRs)
            </span>
            {isFiltered && (
              <span className="ml-2 text-xs text-blue-600">
                (Filtered by JIRA tickets)
              </span>
            )}
          </span>
        </div>
      }
    >
      <JIRAFilterSelector
        availableTickets={availableTickets}
        selectedTickets={selectedTickets}
        onTicketsChange={setSelectedTickets}
        onClear={clearFilter}
        ticketIndex={ticketIndex}
      />
      
      {/* Rest of PRSummary component using displayPRs */}
      {/* ... */}
    </Card>
  );
};
```

#### Enhanced `CommitItem.js`

```javascript
// Make JIRA ticket links clickable to filter
const handleJIRATicketClick = (ticket, e) => {
  e.preventDefault();
  e.stopPropagation();
  
  // Emit event or use context to set filter
  onJIRATicketClick?.(ticket);
};

// In CommitMessageLine component:
if (match.type === "jira") {
  parts.push(
    <a
      key={`jira-${match.index}`}
      href={jiraUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleJIRATicketClick}
      className="text-blue-600 hover:text-blue-800 underline font-medium cursor-pointer"
      title="Click to filter PRs by this ticket"
    >
      {match.text}
    </a>
  );
}
```

---

## Data Model

### State Management

#### Local Storage

```javascript
// Add to constants.js
export const STORAGE_KEYS = {
  // ... existing keys
  JIRA_FILTER_TICKETS: "JIRA_FILTER_TICKETS", // Persist selected tickets
};
```

#### Component State

```javascript
// In CommitsViewer or PRSummary
const [jiraFilterState, setJiraFilterState] = useLocalStorage(
  STORAGE_KEYS.JIRA_FILTER_TICKETS,
  []
);
```

### Data Flow

```
1. Commits fetched from GitHub API
   ↓
2. Commits passed to useJIRAFilter hook
   ↓
3. Hook builds ticket index (ticket → PRs mapping)
   ↓
4. User selects tickets via JIRAFilterSelector
   ↓
5. Selected tickets stored in state (and localStorage)
   ↓
6. usePRFilter hook filters PRs based on selected tickets
   ↓
7. Filtered PRs passed to PRSummary component
   ↓
8. PRSummary displays filtered PR list
```

---

## UI/UX Design

### Visual Design

#### Filter Bar

```
┌─────────────────────────────────────────────────────────────┐
│ Filter by JIRA Ticket: [Select tickets... ▼] [Clear Filter]│
│                                                              │
│ Selected: [FRONT-1234 ×] [FRONT-5678 ×]                    │
└─────────────────────────────────────────────────────────────┘
```

#### PR Display with Ticket Badges

```
┌─────────────────────────────────────────────────────────────┐
│ PR #1234                                                      │
│ [FRONT-1234] [FRONT-5678] 3 commits                         │
│                                                              │
│ PR #2345                                                      │
│ [FRONT-1234] 1 commit                                        │
└─────────────────────────────────────────────────────────────┘
```

#### Empty State

```
┌─────────────────────────────────────────────────────────────┐
│                                                              │
│        🔍 No PRs found for selected JIRA tickets             │
│                                                              │
│   Selected: FRONT-9999                                       │
│                                                              │
│   This ticket doesn't appear in any commits.                 │
│   • Check the ticket ID format                              │
│   • Try selecting different tickets                          │
│   • Clear filter to see all PRs                             │
│                                                              │
│   [Clear Filter]                                             │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### Interaction Patterns

1. **Multi-Select Dropdown**: Use Ant Design Select with `mode="multiple"`
2. **Tag Display**: Show selected tickets as removable tags
3. **Click-to-Filter**: Click JIRA ticket link in commit to auto-filter
4. **Clear Filter**: Prominent "Clear Filter" button when filter is active
5. **Filter Indicator**: Show "Filtered by JIRA tickets" badge in PR Summary header
6. **Count Display**: Show "X of Y PRs" when filtered

### Accessibility

- Keyboard navigation for ticket selector
- ARIA labels for filter controls
- Screen reader announcements when filter changes
- Focus management when opening/closing filter

---

## Implementation Plan

### Phase 1: Core Infrastructure (Week 1)

- [ ] Create `ticketUtils.js` with parsing and indexing functions
- [ ] Create `useJIRAFilter.js` hook
- [ ] Create `usePRFilter.js` hook
- [ ] Add unit tests for utility functions
- [ ] Add unit tests for hooks

### Phase 2: UI Components (Week 1-2)

- [ ] Create `JIRAFilterSelector.js` component
- [ ] Enhance `PRSummary.js` to integrate filtering
- [ ] Enhance `CommitItem.js` with clickable JIRA links
- [ ] Add empty state for no results
- [ ] Add filter indicator badges

### Phase 3: Integration (Week 2)

- [ ] Integrate filtering into `CommitsViewer` component
- [ ] Add localStorage persistence for selected tickets
- [ ] Add click-to-filter from commit JIRA links
- [ ] Update PR display to show ticket badges

### Phase 4: Polish & Testing (Week 2-3)

- [ ] Add loading states
- [ ] Add error handling
- [ ] Performance optimization
- [ ] Integration testing
- [ ] User acceptance testing
- [ ] Documentation updates

### Phase 5: Deployment (Week 3)

- [ ] Code review
- [ ] Merge to main branch
- [ ] Deploy to staging
- [ ] User training/documentation
- [ ] Deploy to production

---

## Edge Cases & Error Handling

### Edge Case 1: No Tickets in Commits

**Scenario**: User fetches commits but no JIRA tickets are found  
**Handling**:

- Show message: "No JIRA tickets found in commits"
- Disable filter selector
- Show all PRs normally

### Edge Case 2: Ticket Format Variations

**Scenario**: Commits have "FRON-1234" instead of "FRONT-1234"  
**Handling**:

- Normalize in `normalizeTicketId()` function
- Treat variations as same ticket
- Display normalized version

### Edge Case 3: PR with Multiple Tickets

**Scenario**: One PR contains commits with different JIRA tickets  
**Handling**:

- Show all ticket badges on PR
- PR appears in filter if ANY selected ticket matches
- Display ticket count: "PR #1234 [3 tickets]"

### Edge Case 4: Ticket in Commit but No PR Number

**Scenario**: Commit has JIRA ticket but no PR number  
**Handling**:

- Include in ticket index but mark as "orphaned"
- Don't show in PR list (PRs require PR number)
- Show count: "X commits with tickets but no PR"

### Edge Case 5: Very Large Number of Tickets

**Scenario**: Hundreds of unique JIRA tickets in commits  
**Handling**:

- Virtualize ticket selector dropdown
- Add search/filter in selector
- Show top N most common tickets first
- Add pagination in selector

### Edge Case 6: Filter Cleared During Operation

**Scenario**: User clears filter while viewing filtered PRs  
**Handling**:

- Smoothly transition to showing all PRs
- Maintain scroll position if possible
- Show notification: "Filter cleared, showing all PRs"

---

## Performance Considerations

### Optimization Strategies

1. **Memoization**
   - Memoize ticket index building (only rebuild when commits change)
   - Memoize filtered PR list (only recalculate when tickets change)
   - Use `useMemo` and `useCallback` extensively

2. **Lazy Computation**
   - Build ticket index only when needed
   - Filter PRs only when tickets are selected
   - Defer expensive operations until user interaction

3. **Indexing**
   - Build ticket-to-PR index once on commit load
   - Use Map/Set for O(1) lookups
   - Cache index in component state

4. **Virtualization**
   - Use virtual scrolling for large ticket lists
   - Limit initial ticket list display (show top 50, load more on scroll)

### Performance Targets

- **Index Building**: < 50ms for 1000 commits
- **Filtering**: < 100ms for 500 PRs
- **Rendering**: < 16ms per frame (60 FPS)
- **Memory**: < 10MB additional memory for indices

### Monitoring

- Add performance markers for key operations
- Log filter operation times
- Monitor memory usage with large datasets
- Add performance warnings in development

---

## Security Considerations

### Input Validation

1. **Ticket ID Validation**
   - Validate ticket format before filtering
   - Sanitize user input
   - Prevent injection attacks

2. **XSS Prevention**
   - Sanitize ticket IDs before display
   - Use React's built-in XSS protection
   - Validate all user inputs

### Data Privacy

- No sensitive data in ticket indices
- Ticket IDs are public information
- No API calls to JIRA (only parsing from commits)

### Rate Limiting

- Filtering is client-side only
- No additional API calls required
- No rate limit concerns

---

## Testing Strategy

### Unit Tests

1. **Utility Functions** (`ticketUtils.test.js`)
   - `buildTicketIndex()` - correct index structure
   - `extractTicketsFromCommit()` - various ticket formats
   - `normalizeTicketId()` - format normalization
   - `filterPRsByTickets()` - filtering logic

2. **Hooks** (`useJIRAFilter.test.js`, `usePRFilter.test.js`)
   - State management
   - Filter application
   - Index building
   - Edge cases

### Integration Tests

1. **Component Integration**
   - JIRAFilterSelector + PRSummary
   - Click-to-filter from CommitItem
   - Filter persistence in localStorage

2. **User Flows**
   - Select tickets → see filtered PRs
   - Clear filter → see all PRs
   - Click ticket link → auto-filter

### E2E Tests

1. **Critical Paths**
   - User selects tickets and views filtered PRs
   - User clicks JIRA link to filter
   - User clears filter

### Test Data

- Create test commits with various ticket formats
- Include edge cases (multiple tickets, no PR, etc.)
- Large dataset for performance testing

---

## Future Enhancements

### Phase 2 Features

1. **JIRA API Integration**
   - Fetch ticket details (title, status, assignee)
   - Show ticket status in filter
   - Link to JIRA ticket details

2. **Advanced Filtering**
   - Filter by ticket status (e.g., "Resolved", "In Progress")
   - Filter by ticket assignee
   - Filter by date range
   - Combine filters (tickets + status + date)

3. **Bulk Operations**
   - "Select all PRs for these tickets"
   - "Mark all filtered PRs for cherry-pick"
   - "Export filtered PR list"

4. **Analytics**
   - Show ticket coverage (X% of tickets have PRs)
   - Show PR distribution per ticket
   - Release readiness dashboard

5. **Export/Import**
   - Export filtered PR list as CSV/JSON
   - Import ticket list from JIRA
   - Save filter presets

6. **Smart Suggestions**
   - Suggest related tickets based on commit history
   - Auto-detect release ticket groups
   - Recommend tickets for release PR

### Technical Improvements

1. **Backend Support**
   - Move ticket indexing to backend
   - Cache ticket-to-PR mappings
   - Real-time updates when new commits arrive

2. **Performance**
   - Web Workers for large dataset processing
   - Incremental index updates
   - Background pre-computation

3. **UI/UX**
   - Drag-and-drop ticket selection
   - Visual ticket grouping
   - Timeline view of tickets/PRs

---

## Appendix

### A. Ticket Format Examples

```
Valid formats:
- FRONT-1234
- FRON-1234 (normalized to FRONT-1234)
- FRONT 1234 (normalized to FRONT-1234)
- front-1234 (normalized to FRONT-1234)

Invalid formats:
- FRONT1234 (missing dash)
- FRONT--1234 (double dash)
- FRONT-ABC (non-numeric)
```

### B. Component Props

#### JIRAFilterSelector

```typescript
interface JIRAFilterSelectorProps {
  availableTickets: string[];
  selectedTickets: string[];
  onTicketsChange: (tickets: string[]) => void;
  onClear: () => void;
  ticketIndex: TicketIndex;
}
```

#### useJIRAFilter

```typescript
interface UseJIRAFilterReturn {
  selectedTickets: string[];
  setSelectedTickets: (tickets: string[]) => void;
  availableTickets: string[];
  filteredPRs: FilteredPR[] | null;
  ticketIndex: TicketIndex;
  clearFilter: () => void;
}
```

### C. Data Types

```typescript
interface TicketIndex {
  [ticketId: string]: {
    ticketId: string;
    prs: Array<{
      prNumber: string;
      commits: string[];
    }>;
    totalCommits: number;
  };
}

interface FilteredPR {
  number: string;
  commits: string[];
  tickets: string[];
}
```

---

## Conclusion

This design document provides a comprehensive plan for implementing JIRA ticket filtering in the Commits Viewer application. The feature will significantly enhance the release management workflow by allowing users to quickly identify and filter PRs related to specific JIRA tickets.

**Key Benefits:**

- ✅ Streamlined release preparation
- ✅ Improved accuracy and traceability
- ✅ Time savings for release managers
- ✅ Better visibility into ticket-to-PR relationships

**Next Steps:**

1. Review and approve this design document
2. Begin Phase 1 implementation
3. Regular progress reviews
4. User feedback collection
5. Iterative improvements

---

**Document Status**: Ready for Review  
**Last Updated**: 2024  
**Next Review**: After Phase 1 completion
