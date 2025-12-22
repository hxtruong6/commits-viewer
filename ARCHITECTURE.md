# Architecture Documentation

## Overview

Commits Viewer is a React application for comparing commits between Git branches. It fetches commits from GitHub repositories and allows users to identify unique commits, cherry-pick commands, and manage commit lists.

## Project Structure

```
src/
├── components/          # Reusable UI components
│   └── ErrorBoundary.js
├── CommitsViewer/       # Main feature components
│   ├── index.js        # Main container component
│   ├── BranchItem.js   # Branch commit list display
│   ├── CommitItem.js   # Individual commit display
│   ├── CopyCherryCommit.js
│   ├── CopyCherryCommitList.js
│   └── SyncSelect.js   # Select with localStorage sync
├── config/             # Configuration and constants
│   └── constants.js
├── hooks/              # Custom React hooks
│   ├── useCommits.js
│   ├── useCommitComparison.js
│   └── useLocalStorage.js
├── services/           # API and external service integrations
│   └── githubService.js
└── utils/              # Utility functions
    ├── errorHandler.js
    ├── sanitize.js
    └── storage.js
```

## Architecture Patterns

### 1. Separation of Concerns

- **Services Layer**: Handles all external API calls (`services/githubService.js`)
- **Hooks Layer**: Manages state and business logic (`hooks/`)
- **Components Layer**: Focuses on UI rendering
- **Utils Layer**: Reusable utility functions

### 2. Custom Hooks

Custom hooks encapsulate complex logic:

- `useCommits`: Manages commit fetching, loading states, and errors
- `useCommitComparison`: Handles commit comparison logic with memoization
- `useLocalStorage`: Provides localStorage abstraction with type safety

### 3. Service Layer

The `githubService` provides:

- Centralized API configuration
- Error handling and retry logic
- Type-safe API methods
- Easy migration path to backend proxy

### 4. State Management

- Local component state for UI-specific data
- localStorage for persistence (via `useLocalStorage` hook)
- No global state management library (can be added if needed)

## Data Flow

```
User Action
    ↓
Component Event Handler
    ↓
Custom Hook (useCommits, etc.)
    ↓
Service Layer (githubService)
    ↓
API Call (GitHub API)
    ↓
Response Processing
    ↓
State Update
    ↓
Component Re-render
```

## Key Components

### CommitsViewer (index.js)

Main container component that:

- Manages repository and branch selection
- Coordinates commit fetching for both branches
- Handles commit comparison
- Manages skip/pick lists

### BranchItem

Displays commits for a single branch:

- Commit list rendering
- Branch selection
- Commit selection (with shift-click support)
- Skip/pick functionality

### CommitItem

Individual commit display:

- Commit message with JIRA/PR link parsing
- Expandable details
- Copy cherry-pick command
- Skip/pick toggles

## API Integration

### GitHub API Service

Located in `src/services/githubService.js`:

**Key Functions:**

- `fetchCommits(repo, branch, options)`: Fetch commits for a branch
- `fetchAllCommits(repo, branch, totalCount)`: Fetch multiple pages

**Features:**

- Automatic retry with exponential backoff
- Error handling and user-friendly messages
- Rate limit awareness
- Configurable timeouts

**Security Note:**
Currently uses client-side tokens. See `SECURITY.md` for migration to backend proxy.

## Error Handling

### Error Boundary

- Catches React component errors
- Prevents full app crashes
- Shows user-friendly error messages
- Logs errors for debugging

### API Error Handling

- Custom `ApiError` class
- User-friendly error messages
- Retry logic with exponential backoff
- Error logging for debugging

## Performance Optimizations

### Memoization

- `useCommitComparison`: Memoizes expensive commit comparison operations
- `useMemo` for derived state calculations
- Prevents unnecessary re-renders

### Pagination

- Loads commits in pages (max 100 per page)
- "Load more" functionality for additional commits
- Limits total fetch to prevent memory issues

### Future Optimizations

- Virtual scrolling for long commit lists (react-window)
- Debouncing for user inputs
- Web Workers for heavy computations
- Code splitting for route-based loading

## Storage

### localStorage Usage

All user preferences stored in localStorage:

- Repository selection
- Branch selections
- Per-page count
- Skip lists (per branch)
- Pick lists (per branch)

**Abstraction**: `useLocalStorage` hook provides type-safe access with error handling.

## Configuration

### Constants

All hardcoded values centralized in `src/config/constants.js`:

- GitHub organization name
- API URLs
- Storage keys
- Default values
- Regex patterns

## Security Considerations

See `SECURITY.md` for detailed security documentation.

Key points:

- API token security (needs backend proxy)
- XSS prevention (HTML sanitization)
- Input validation
- Error message exposure

## Testing Strategy

### Current State

- Basic test setup from Create React App
- No comprehensive test coverage

### Recommended Tests

- Unit tests for utilities and hooks
- Component tests for UI components
- Integration tests for API service
- E2E tests for critical user flows

## Future Improvements

1. **Backend Proxy**: Move API calls to secure backend
2. **Virtual Scrolling**: For better performance with large lists
3. **TypeScript Migration**: Add type safety
4. **State Management**: Consider Zustand or Redux for complex state
5. **Testing**: Comprehensive test coverage
6. **Documentation**: JSDoc comments for all functions
7. **Accessibility**: ARIA labels and keyboard navigation
8. **Internationalization**: Multi-language support

## Dependencies

### Core

- React 18.3.1
- Ant Design 5.27.4 (UI components)
- Axios 1.7.2 (HTTP client)
- dayjs 1.11.12 (date handling)

### Development

- Tailwind CSS 3.4.6 (styling)
- React Scripts 5.0.1 (build tooling)

### Removed

- moment.js (replaced by dayjs for smaller bundle size)
