# Zustand Refactoring Plan

## Current State Management Issues

### 1. **CommitsViewer Component** (Main Problem Area)

**Current Issues:**

- 8+ `useLocalStorage` hooks managing separate pieces of state
- 2 separate `useCommits` hooks (one per branch)
- Complex prop drilling through 3 component levels
- 13+ props passed to `BranchItem`
- Multiple callbacks (`updateToSkip`, `updateToPick`, `handleJIRATicketClick`) passed down
- State synchronization issues between branches

**Lines of Code:** ~500 lines with complex state management

### 2. **BranchItem Component** (High Complexity)

**Current Issues:**

- Receives 13+ props from parent
- Manages local filtering state (`filteredCommits`, `baseFilteredCommits`, `filterState`)
- Manages commit selection state (`selectedCommitIndexs`)
- Complex prop passing to `CommitItem` (9+ props)
- Duplicate filtering logic

**Lines of Code:** ~400 lines

### 3. **CommitItem Component** (Moderate Complexity)

**Current Issues:**

- Receives 9+ props
- Many boolean flags (`isDup`, `isSkip`, `isPick`, `isSelected`)
- Multiple callbacks (`updateToSkip`, `updateToPick`, `onCheckboxChange`, `onJIRATicketClick`)
- Props like `selectedTickets` passed through multiple levels

**Lines of Code:** ~600 lines

### 4. **Hooks Complexity**

- `useCommits` - manages commits fetching (could be in store)
- `useCommitComparison` - compares commits (could be computed in store)
- `useJIRAFilter` - manages JIRA filtering (should be in store)
- `usePRFilter` - filters PRs (could be computed in store)

---

## Recommended Zustand Stores

### ✅ **Priority 1: Core App State Store** (HIGHEST PRIORITY)

**Store Name:** `useAppStore` or `useCommitsStore`

**What to Move:**

1. **Repository & Branch Configuration**
   - `repos`, `branch1`, `branch2`, `perPage`
   - Currently: 4 `useLocalStorage` hooks in `CommitsViewer`

2. **Commits Data**
   - `branch1Commits`, `branch2Commits`
   - `branch1Loading`, `branch2Loading`
   - `branch1Error`, `branch2Error`
   - Currently: 2 `useCommits` hooks in `CommitsViewer`

3. **Skip/Pick Lists**
   - `skipDevelop`, `skipMaster`, `pickDevelop`, `pickMaster`
   - Currently: 4 `useLocalStorage` hooks in `CommitsViewer`
   - **Actions:** `toggleSkip(sha, isMaster)`, `togglePick(sha, isMaster)`

4. **Pagination State**
   - `paginationState` (page, per_page)
   - Currently: `useState` in `CommitsViewer`

**Benefits:**

- Eliminates 10+ state variables in `CommitsViewer`
- Removes need for `updateToSkip` and `updateToPick` callbacks
- Components can directly access commits without prop drilling
- Easier to add features like "select all commits in branch"

**Files to Refactor:**

- `src/CommitsViewer/index.js` - Remove most state, use store
- `src/CommitsViewer/BranchItem.js` - Access store directly
- `src/CommitsViewer/CommitItem.js` - Access store directly

---

### ✅ **Priority 2: Filter & Selection Store** (HIGH PRIORITY)

**Store Name:** `useFilterStore`

**What to Move:**

1. **JIRA Filter State**
   - `selectedTickets`
   - `ticketIndex` (computed from commits)
   - Currently: `useJIRAFilter` hook

2. **Search & Filter State** (per branch)
   - `searchText`, `statusFilter`, `pickStatusFilter`
   - `activePRFilter`
   - Currently: Local state in `BranchItem`

3. **Commit Selection State** (per branch)
   - `selectedCommitIndexs` (or `selectedCommitSHAs`)
   - Currently: Local state in `BranchItem`

**Benefits:**

- Filter state persists across component unmounts
- Can share filter state between branches if needed
- Easier to implement "save filter presets"
- Removes prop drilling of `selectedTickets`, `setSelectedTickets`

**Files to Refactor:**

- `src/CommitsViewer/BranchItem.js` - Use store for filters
- `src/components/SearchAndFilter.js` - Use store
- `src/components/JIRAFilterSelector.js` - Use store
- `src/components/PRSummary.js` - Use store

---

### ⚠️ **Priority 3: UI State Store** (OPTIONAL - Lower Priority)

**Store Name:** `useUIStore`

**What to Move:**

1. **Component UI State**
   - `expanded` state per commit (if you want persistence)
   - `shaCopied` state (temporary, probably keep local)
   - `prBranchName` cache (could be useful)

**Consideration:**

- Most UI state is temporary and doesn't need global state
- Only move if you want features like "remember expanded commits"
- **Recommendation:** Keep most UI state local for now

---

## Implementation Strategy

### Phase 1: Core App State Store (Start Here)

1. Create `src/stores/useCommitsStore.js`
2. Move repository, branch, and commits state
3. Move skip/pick lists with actions
4. Refactor `CommitsViewer` to use store
5. Refactor `BranchItem` and `CommitItem` to access store directly

### Phase 2: Filter Store

1. Create `src/stores/useFilterStore.js`
2. Move JIRA filter state
3. Move search/filter state
4. Move commit selection state
5. Refactor filter components

### Phase 3: Cleanup

1. Remove unused hooks or convert to store selectors
2. Simplify component props
3. Add TypeScript types (if using TS)

---

## Store Structure Examples

### `useCommitsStore.js` Structure

```javascript
{
  // Configuration
  repos: string,
  branch1: string,
  branch2: string,
  perPage: number,
  
  // Commits Data
  branch1Commits: Commit[],
  branch2Commits: Commit[],
  branch1Loading: boolean,
  branch2Loading: boolean,
  branch1Error: string | null,
  branch2Error: string | null,
  
  // Skip/Pick Lists
  skipDevelop: string[],
  skipMaster: string[],
  pickDevelop: string[],
  pickMaster: string[],
  
  // Computed (derived state)
  branch1NetCommits: Commit[],
  branch2NetCommits: Commit[],
  
  // Actions
  setRepos: (repos: string) => void,
  setBranch1: (branch: string) => void,
  setBranch2: (branch: string) => void,
  fetchCommits: (totalCount: number) => Promise<void>,
  loadMoreCommits: (page: number) => Promise<void>,
  toggleSkip: (sha: string, isMaster: boolean) => void,
  togglePick: (sha: string, isMaster: boolean) => void,
}
```

### `useFilterStore.js` Structure

```javascript
{
  // JIRA Filter
  selectedTickets: string[],
  ticketIndex: Record<string, TicketData>,
  
  // Search & Filter (per branch or global)
  searchText: string,
  statusFilter: 'all' | 'unique' | 'duplicate',
  pickStatusFilter: 'all' | 'picked' | 'skipped' | 'none',
  activePRFilter: string | null,
  
  // Selection (per branch)
  selectedCommitsBranch1: string[],
  selectedCommitsBranch2: string[],
  
  // Actions
  setSelectedTickets: (tickets: string[]) => void,
  setSearchText: (text: string) => void,
  setStatusFilter: (filter: string) => void,
  setPickStatusFilter: (filter: string) => void,
  setActivePRFilter: (prNumber: string | null) => void,
  toggleCommitSelection: (sha: string, branch: 'branch1' | 'branch2') => void,
  clearFilters: () => void,
}
```

---

## Expected Improvements

### Before (Current)

- `CommitsViewer`: 500+ lines, 10+ state variables, complex prop drilling
- `BranchItem`: 400+ lines, 13+ props, local state management
- `CommitItem`: 600+ lines, 9+ props
- **Total Props Passed:** ~30+ props across 3 levels

### After (With Zustand)

- `CommitsViewer`: ~200 lines, minimal state, just renders
- `BranchItem`: ~250 lines, 3-4 props (just branch identifier)
- `CommitItem`: ~400 lines, 2-3 props (just commit data)
- **Total Props Passed:** ~10 props (mostly data, not callbacks)

### Benefits

1. **Reduced Complexity:** 50%+ reduction in prop drilling
2. **Better Maintainability:** State logic centralized
3. **Easier Testing:** Stores can be tested independently
4. **Better Performance:** Components only re-render when their specific store slice changes
5. **Easier Feature Addition:** New features can access state directly

---

## Migration Checklist

- [ ] Install Zustand (already installed ✅)
- [ ] Create `src/stores/` directory
- [ ] Create `useCommitsStore.js` with core state
- [ ] Create `useFilterStore.js` with filter state
- [ ] Refactor `CommitsViewer` to use stores
- [ ] Refactor `BranchItem` to use stores
- [ ] Refactor `CommitItem` to use stores
- [ ] Refactor filter components to use stores
- [ ] Update hooks to use stores or remove if redundant
- [ ] Test all functionality
- [ ] Remove unused props and callbacks
- [ ] Update documentation

---

## Files That Should Use Zustand

### ✅ **MUST REFACTOR:**

1. `src/CommitsViewer/index.js` - Main state management
2. `src/CommitsViewer/BranchItem.js` - Heavy prop drilling
3. `src/CommitsViewer/CommitItem.js` - Many props

### ✅ **SHOULD REFACTOR:**

4. `src/components/SearchAndFilter.js` - Filter state
5. `src/components/JIRAFilterSelector.js` - JIRA filter state
6. `src/components/PRSummary.js` - Uses filter state

### ⚠️ **OPTIONAL:**

7. `src/hooks/useCommits.js` - Can be converted to store actions
8. `src/hooks/useJIRAFilter.js` - Can be converted to store
9. `src/hooks/useCommitComparison.js` - Can be computed in store

---

## Notes

- **Keep `useLocalStorage` hook:** Use it within Zustand stores for persistence
- **Keep UI state local:** Don't move temporary UI state (like `expanded`, `shaCopied`) unless you need persistence
- **Gradual Migration:** You can migrate one store at a time, doesn't need to be all at once
- **Backward Compatibility:** Keep old hooks working during migration, remove after
