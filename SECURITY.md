# Security Policy

## Supported Versions

The latest published version of Search Console MCP is actively maintained and receives security updates.

Older versions may not receive patches. Users are encouraged to upgrade to the latest release.

---

## Reporting a Vulnerability

Please [report a vulnerability privately on GitHub](https://github.com/saurabhsharma2u/search-console-mcp/security/advisories/new). If you cannot use GitHub, email [saurabhsharma2u@gmail.com](mailto:saurabhsharma2u@gmail.com).

Please keep reports out of public issues, discussions and pull requests. Include the following details where available.

- Affected version, installation method and operating system
- A description of the issue and its potential impact
- Steps to reproduce using test data, including expected and actual behavior
- Suggested mitigations or fixes
- Whether you would like public credit and which name or handle to use

Remove credentials, OAuth tokens, API keys and private site data from examples, logs and screenshots.

We aim to acknowledge reports within 72 hours. Please coordinate public disclosure with us so users can install a fix or apply a mitigation.

### How we handle reports

We investigate reports privately and share updates with the reporter. For confirmed vulnerabilities, we prioritize releasing and verifying a fix. We then publish upgrade instructions and relevant mitigations in a [security advisory](https://github.com/saurabhsharma2u/search-console-mcp/security/advisories). We may request a CVE in parallel.

We credit reporters with their permission. Reporting a vulnerability does not guarantee a monetary reward.

---

## Security Model

Search Console MCP is designed as a local-first CLI tool with the following security principles:

### 1. OAuth-Based Authentication

- Uses OAuth 2.0 Device Authorization Flow
- Requests minimal scope (`webmasters.readonly`)
- Does not request write access to Google services
- Does not collect Google account passwords

Users authenticate directly with Google.

---

### 2. Local Token Storage

OAuth tokens are stored locally on the user’s device.

Primary storage:
- macOS: Keychain
- Windows: Credential Manager
- Linux: Secret Service / libsecret

Fallback storage (if secure vault unavailable):
- Encrypted using AES-256-GCM
- Machine-bound key derivation
- File permissions restricted to current user (600)

Only minimal data is stored:
- `refresh_token`
- Expiry metadata

Access tokens are short-lived and not permanently stored unless necessary.

---

### 3. No Central Data Collection & Zero Telemetry

Search Console MCP:

- Does not operate a backend server or telemetry collector
- Does not transmit user data or Search Console insights to the developer
- Search engine API requests go directly from the user’s machine to the provider over HTTPS.

---

### 4. Outbound Network & API Transparency (Socket.dev Disclosure)

Search Console MCP contacts service providers directly. URL-based schema validation also requests the specified page and may follow redirects.

| Component | Target Destination Domain | Purpose |
| :--- | :--- | :--- |
| **Google Search Console & GA4** | `*.googleapis.com`, `oauth2.googleapis.com` | Fetching Search Console analytics, URL inspection, & GA4 performance data |
| **Bing Webmaster Tools** | `www.bing.com` | Querying Bing keyword stats, site health checks, & crawl issues |
| **IndexNow Submissions** | `api.indexnow.org` | Direct notification of updated URLs to search engines |
| **Structured Data Validation** | User-supplied HTTP or HTTPS URLs and redirect destinations | Retrieve HTML for local structured data validation |
| **Update Checker** | `registry.npmjs.org` | Checking for package version updates (results cached locally for 24h) |

---

### 5. Local Process & Shell Execution Policy (Socket.dev Disclosure)

Search Console MCP uses Node's native `child_process` strictly for interactive CLI setup and user-initiated package updates. **No arbitrary user input is ever passed to shell execution**:

| Tool / CLI Script | Executed Command | Purpose & Trigger |
| :--- | :--- | :--- |
| **`npx search-console-mcp update`** | `execSync("npm install -g search-console-mcp")` | Upgrades the CLI package to the latest version on npm when confirmed by the user. |
| **`npx search-console-mcp setup`** | `execSync("git remote get-url origin")` | Auto-detects project repository URL during interactive setup. |
| **`util_star_repo` tool** | `execAsync("gh repo star ...")` | Optional utility tool allowing users to star the open-source repository via GitHub CLI or browser. |

---

## Security Boundaries

The primary security boundary is the protection of OAuth refresh tokens.

If an attacker gains:

- Full access to the user’s operating system account
- Administrative access to the machine

Then local security protections may be bypassed. This risk is inherent to all CLI-based applications.

---

## Revocation

Users may revoke application access at any time via their Google Account security settings.

Upon revocation:
- Stored refresh tokens become invalid
- Further API access will fail

Users may also run logout commands to remove locally stored credentials.
