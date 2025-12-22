# JIRA Ticket Search - UX Flow Proposal

## Current Issues

1. **JIRA search is mixed with general commit search** - Users can't easily search specifically for JIRA tickets
2. **No quick access** - Users must scroll through dropdown or click tickets in commits
3. **No smart suggestions** - No autocomplete or recent tickets
4. **Poor discoverability** - JIRA filtering is hidden in PR Summary section
5. **No quick filter chips** - Can't quickly toggle common tickets

---

## Proposed UX Flow: **Dedicated JIRA Quick Search Bar**

### 🎯 Core Concept

A **separate, prominent JIRA ticket search bar** that:

- Lives above the commit lists (not in PR Summary)
- Provides instant autocomplete/search
- Shows quick filter chips for selected tickets
- Integrates seamlessly with existing click-to-filter behavior

---

## Flow 1: **Quick Search Bar with Autocomplete** (RECOMMENDED)

### Visual Design

```
┌─────────────────────────────────────────────────────────────┐
│ 🔍 Search JIRA Tickets (e.g., FRONT-1234)                  │
│ [Input field with autocomplete dropdown]                    │
│                                                             │
│ Active Filters: [FRONT-1234] [FRONT-5678] [×] [×]          │
└─────────────────────────────────────────────────────────────┘
```

### User Flow

**Step 1: User types in search bar**

- User types "FRONT" → Shows autocomplete dropdown with:
  - Recent tickets (if any)
  - Matching tickets from commits (sorted by frequency)
  - Each option shows: `FRONT-1234 (5 PRs, 12 commits)`

**Step 2: User selects ticket**

- Click ticket or press Enter → Ticket added to active filters
- Filter chips appear below search bar
- Commits/PRs update instantly

**Step 3: User can add more tickets**

- Type another ticket → Add to existing filters
- OR click ticket link in commit message → Auto-adds to filter

**Step 4: User removes filters**

- Click × on filter chip → Removes that ticket
- Click "Clear All" → Removes all tickets

### Key Features

1. **Smart Autocomplete**
   - Shows tickets from current commits
   - Sorted by: Most PRs → Most commits → Alphabetical
   - Shows metadata: `FRONT-1234 (3 PRs, 8 commits)`
   - Highlights matching text

2. **Quick Filter Chips**
   - Visual chips for selected tickets
   - Shows count: `FRONT-1234 (3 PRs)`
   - Click × to remove
   - Click chip to highlight related commits

3. **Keyboard Shortcuts**
   - `Cmd/Ctrl + K` → Focus search bar
   - `Enter` → Add first suggestion
   - `Esc` → Clear search or close dropdown
   - `Tab` → Navigate suggestions

4. **Visual Feedback**
   - Selected tickets highlighted in commit messages
   - Filtered commit count shown: "Showing 45 of 200 commits"
   - PR Summary shows filtered count

---

## Flow 2: **Quick Filter Pills** (Alternative/Complementary)

### Visual Design

```
┌─────────────────────────────────────────────────────────────┐
│ Popular Tickets:                                            │
│ [FRONT-1234 (12)] [FRONT-5678 (8)] [FRONT-9999 (5)] ...    │
│                                                             │
│ All Tickets: [Show All ▼]                                  │
└─────────────────────────────────────────────────────────────┘
```

### User Flow

**Step 1: User sees popular tickets**

- Most common tickets shown as clickable pills
- Shows commit count: `FRONT-1234 (12 commits)`
- Click pill → Toggles filter on/off

**Step 2: User wants more tickets**

- Click "Show All" → Expands to show all tickets
- Search within expanded list
- Select multiple tickets

**Step 3: User manages active filters**

- Active tickets shown as highlighted pills
- Click to remove
- Shows combined results

---

## Flow 3: **Enhanced Click-to-Filter** (Improvement to Current)

### Current Behavior

- Click ticket in commit → Adds to filter
- No visual feedback until PR Summary updates

### Improved Behavior

**Step 1: User clicks ticket in commit**

- Ticket immediately added to filter
- Toast notification: "Filtering by FRONT-1234"
- Ticket link changes to highlighted state
- Quick filter chip appears at top

**Step 2: User sees instant feedback**

- Related commits highlighted
- PR Summary updates immediately
- Filter count shown: "3 PRs match"

**Step 3: User can click again**

- Click same ticket → Removes from filter
- Visual state toggles
- Results update instantly

---

## Recommended Implementation: **Hybrid Approach**

### Component Structure

```
┌─────────────────────────────────────────────────────────────┐
│ JIRA Ticket Quick Search                                    │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ [🔍 Search tickets...] [Recent: FRONT-1234, FRONT-5678]    │
│                                                             │
│ Active Filters:                                             │
│ [FRONT-1234 (3 PRs) ×] [FRONT-5678 (2 PRs) ×] [Clear All]  │
│                                                             │
│ Quick Access (Top 5):                                       │
│ [FRONT-9999 (5)] [FRONT-8888 (4)] [FRONT-7777 (3)] ...     │
└─────────────────────────────────────────────────────────────┘
```

### Features to Implement

1. **JIRATicketQuickSearch Component** (New)
   - Search input with autocomplete
   - Recent tickets dropdown
   - Active filter chips
   - Quick access pills for top tickets

2. **Enhanced CommitItem Integration**
   - Click ticket → Instant add to filter
   - Visual highlight for selected tickets
   - Tooltip shows filter status

3. **Smart Suggestions**
   - Recent tickets (last 5 used)
   - Popular tickets (most commits)
   - Tickets from current branch comparison

4. **Visual Feedback**
   - Filtered commit count badge
   - Highlighted tickets in commits
   - PR count in filter chips

---

## Technical Implementation Plan

### Phase 1: Create JIRATicketQuickSearch Component

- Autocomplete search input
- Filter chips display
- Integration with filter store

### Phase 2: Enhance Click-to-Filter

- Improve visual feedback
- Instant filter updates
- Better state management

### Phase 3: Add Smart Features

- Recent tickets tracking
- Popular tickets calculation
- Keyboard shortcuts

### Phase 4: Polish & Optimize

- Performance optimization
- Better error handling
- Accessibility improvements

---

## Benefits

✅ **Separate from general search** - Doesn't clutter commit search  
✅ **Quick access** - Type and go, no scrolling  
✅ **Visual feedback** - See what's filtered instantly  
✅ **Smart suggestions** - Find tickets faster  
✅ **Keyboard friendly** - Power user shortcuts  
✅ **Discoverable** - Prominent placement  
✅ **Non-intrusive** - Can be collapsed/hidden  

---

## Placement Options

### Option A: Above Commit Lists (RECOMMENDED)

- Between branch selector and commit lists
- Always visible
- Easy to access

### Option B: Sticky Header

- Stays visible when scrolling
- Always accessible
- Doesn't take up vertical space

### Option C: Collapsible Panel

- Can be expanded/collapsed
- Saves space when not needed
- Good for advanced users

---

## User Scenarios

### Scenario 1: Quick Release Prep

1. User types "FRONT-1234" in search
2. Autocomplete shows ticket with PR count
3. User presses Enter → Filter applied
4. User sees only related PRs
5. User marks PRs for cherry-pick

### Scenario 2: Multiple Tickets

1. User clicks ticket in commit → Added to filter
2. User types another ticket → Adds to filter
3. User sees both tickets as chips
4. User clicks × on one → Removes that filter
5. Results update instantly

### Scenario 3: Discover Tickets

1. User sees "Popular Tickets" section
2. User clicks "FRONT-9999 (5 commits)"
3. Filter applied, commits shown
4. User explores related PRs

---

## Next Steps

1. **Review this proposal** - Get feedback on UX flow
2. **Choose placement** - Decide where component lives
3. **Implement Phase 1** - Build basic quick search
4. **Test with users** - Get feedback
5. **Iterate** - Improve based on usage
