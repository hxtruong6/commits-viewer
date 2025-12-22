# Security Considerations

## Application Context

**Important**: This tool is designed for **cherry-picking commits** to prepare branches. The **final merge step** must be performed through GitHub's official interface for security and audit purposes.

### Tool Purpose

- ✅ View and compare commits between branches
- ✅ Generate cherry-pick commands (main purpose)
- ✅ Identify unique commits for cherry-picking
- ✅ Prepare branches by cherry-picking commits locally
- ❌ **NO final merge operations** (must be done on GitHub)
- ❌ **NO direct push/merge to production** (must go through GitHub PR/merge interface)

### Workflow

1. **Use this tool**: View commits, identify what to cherry-pick, copy cherry-pick commands
2. **Local execution**: Run cherry-pick commands in your local terminal
3. **GitHub review**: Push changes and create/update PR on GitHub
4. **Final merge**: Perform merge through GitHub's official interface (with reviews/approvals)

## API Token Exposure

### Current Status

⚠️ **MODERATE RISK**: The application currently uses GitHub API tokens in client-side code. While this is a security concern, the risk is **mitigated** because:

1. **Read-only operations**: The tool only performs read operations (fetching commits)
2. **No write access**: Cannot modify repositories, merge branches, or push code
3. **Limited scope**: Token can only be used to read commit history

### Remaining Risks

- API tokens are exposed in the browser's JavaScript bundle
- Anyone can inspect the code and extract the token
- Tokens can be misused to:
  - Exhaust GitHub API rate limits
  - Access private repository commit history (if token has access)
  - Potentially read sensitive commit messages or metadata
- No way to revoke access without changing the token

**Note**: Since cherry-picking is done locally and final merges go through GitHub's interface, the risk of unauthorized repository modifications is mitigated.

### Current Implementation

The token is accessed via `process.env.REACT_APP_GITHUB_TOKEN` in:

- `src/services/githubService.js`

### Recommended Solutions (Priority Order)

#### Option 1: Backend Proxy (Recommended for Production)

**Priority: Medium** (Lower urgency due to read-only nature, but still recommended)

Create a backend API server that:

1. Stores the GitHub token securely on the server
2. Acts as a proxy for GitHub API requests
3. Implements rate limiting
4. Adds authentication/authorization
5. Validates and sanitizes requests
6. Provides audit logging

**Example Backend Structure:**

```text
backend/
  ├── server.js          # Express/Node.js server
  ├── routes/
  │   └── github.js       # GitHub API proxy routes
  ├── middleware/
  │   ├── auth.js         # Authentication middleware
  │   └── rateLimit.js    # Rate limiting
  └── config/
      └── secrets.js      # Secure token storage
```

**Frontend Changes:**

- Update `src/services/githubService.js` to call backend API instead of GitHub directly
- Remove `REACT_APP_GITHUB_TOKEN` from environment variables
- Add backend API base URL configuration

#### Option 2: GitHub OAuth (For User-Specific Access)

**Priority: Low** (Nice to have, but not critical for read-only operations)

If users should use their own GitHub accounts:

1. Implement GitHub OAuth flow
2. Store user tokens securely (encrypted, server-side)
3. Use tokens per user session
4. Users authenticate with their own GitHub accounts

#### Option 3: Read-Only Token with Limited Scope (Quick Win)

**Priority: High** (Immediate action)

If keeping client-side token:

1. Create a GitHub Personal Access Token with **read-only** permissions
2. Limit token scope to only necessary repositories
3. Set token expiration date
4. Rotate token regularly
5. Monitor token usage in GitHub settings

### Immediate Actions

1. ✅ Documented the security issue
2. ✅ Created service layer that can be easily switched to backend
3. ✅ **DONE**: Clarified tool is read-only (no merge operations)
4. ⚠️ **RECOMMENDED**: Use read-only GitHub token with limited scope
5. ⚠️ **RECOMMENDED**: Add environment variable validation
6. ⚠️ **FUTURE**: Consider backend proxy for production (lower priority)
7. ⚠️ **UI/UX**: Enhance UI to clearly indicate read-only nature (see below)

### Environment Variables

- `REACT_APP_GITHUB_TOKEN`:
  - **Current**: Used in client-side code (moderate risk, mitigated by read-only nature)
  - **Recommended**: Use read-only token with minimal scope
  - **Future**: Move to backend proxy for enhanced security
  - **Validation**: Add check to ensure token exists and warn if missing

### Additional Security Considerations

#### XSS Prevention

- ✅ HTML sanitization implemented in `src/utils/sanitize.js`
- ✅ Safe link creation with `createSafeLink()`
- ⚠️ Still using `dangerouslySetInnerHTML` but with sanitization

#### Input Validation

- Add validation for repository names, branch names
- Prevent injection attacks through URL parameters
- Validate pagination parameters

#### Rate Limiting

- Current: No rate limiting on client side
- Recommended: Implement on backend proxy
- Add retry logic with exponential backoff (✅ implemented)

#### Error Handling

- ✅ Comprehensive error handling added
- ✅ User-friendly error messages
- ⚠️ Consider not exposing detailed error messages in production

### UI/UX Security Enhancements

To make it clear that cherry-picking is allowed but final merge must be on GitHub:

1. **Visual Indicators**:
   - Add prominent banner/notice: "Cherry-pick tool - Final merge must be done on GitHub"
   - Use clear styling for copy buttons (primary action)
   - Add tooltips explaining the workflow: cherry-pick locally → review on GitHub → merge on GitHub

2. **Clear Messaging**:
   - "Cherry-pick commits to prepare your branch - Final merge via GitHub PR"
   - "This tool generates cherry-pick commands for local execution"
   - "After cherry-picking, push to GitHub and merge through PR interface"
   - "No direct merges to production - all merges go through GitHub"

3. **Workflow Guidance**:
   - Show clear workflow: View → Cherry-pick (local) → Review (GitHub) → Merge (GitHub)
   - Link to GitHub's PR/merge interface
   - Emphasize that final merge requires GitHub's review/approval process

4. **User Education**:
   - Add help text explaining the complete workflow
   - Clarify that cherry-picking is the main purpose
   - Explain that final merge on GitHub ensures proper reviews and audit trail

### Security Checklist

**High Priority:**

- [x] Documented read-only nature of tool
- [ ] Use read-only GitHub token with limited scope
- [ ] Add environment variable validation
- [ ] Enhance UI to clearly indicate read-only status
- [ ] Add input validation for repository/branch names

**Medium Priority:**

- [ ] Implement rate limiting (client-side or backend)
- [ ] Review and minimize error message exposure
- [ ] Add security headers (CSP, X-Frame-Options, etc.)
- [ ] Regular dependency vulnerability scanning

**Low Priority (Future Enhancements):**

- [ ] Implement backend proxy for API calls (if needed)
- [ ] Add authentication/authorization (if multi-user)
- [ ] Regular security audits
- [ ] Consider GitHub OAuth for user-specific access
