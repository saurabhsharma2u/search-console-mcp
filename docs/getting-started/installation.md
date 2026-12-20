---
title: "Installation"
description: "Install Search Console MCP with npx, the MCPB bundle, or a manual client configuration for Claude Desktop, Cursor, and VS Code."
---

Search Console MCP runs as a local `stdio` MCP server. You can launch it with `npx`, import it as an MCPB bundle in Claude Desktop, or configure your client manually.

## Prerequisites

1. **Node.js 20.18.1 or newer** (needed for the `npx` installation path; dependencies require Node 20.18+).
2. **At least one platform credential** — a Google Search Console property, Bing Webmaster Tools site, GA4 property, or AdSense publisher account. You can also connect accounts after installation.

## Step 1: Run the setup wizard

```bash
npx search-console-mcp setup
```

The wizard presents the available integrations:

| Option | Engine flag | What you connect |
| --- | --- | --- |
| Google Search Console | `--engine=google` | Google OAuth desktop flow or a service account |
| Google Analytics 4 | `--engine=ga4` | GA4 service account and property ID |
| Bing Webmaster Tools | `--engine=bing` | Bing API key |
| Google AdSense | `--engine=adsense` | Google OAuth with read-only AdSense scope |
| PageSpeed Insights | `--engine=pagespeed` | Optional API key for higher PageSpeed quota |

You can jump directly to one integration:

```bash
npx search-console-mcp setup --engine=google
npx search-console-mcp setup --engine=bing
```

Run `setup` again whenever you want to add another account or platform. Existing accounts are preserved.

## Step 2: Add the server to your MCP client

The setup wizard prints a snippet you can copy. The standard configuration for clients that launch local servers is:

```json
{
  "mcpServers": {
    "search-console": {
      "command": "npx",
      "args": ["-y", "search-console-mcp"]
    }
  }
}
```

Credentials saved by `setup` are loaded from your local config, so no secrets need to appear in the client configuration.

### Claude Desktop

Edit `claude_desktop_config.json` (or let the wizard show you the snippet):

```json
{
  "mcpServers": {
    "search-console": {
      "command": "npx",
      "args": ["-y", "search-console-mcp"]
    }
  }
}
```

If you prefer environment-variable credentials instead of the saved config, add them under `env`:

```json
{
  "mcpServers": {
    "search-console": {
      "command": "npx",
      "args": ["-y", "search-console-mcp"],
      "env": {
        "BING_API_KEY": "your-bing-api-key",
        "GOOGLE_APPLICATION_CREDENTIALS": "/path/to/service-account.json",
        "PAGESPEED_API_KEY": "your-pagespeed-key"
      }
    }
  }
}
```

### Cursor

1. Open **Cursor Settings** (`Cmd + ,` on macOS, `Ctrl + ,` on Windows/Linux).
2. Go to **Features** → **MCP**.
3. Click **+ Add New MCP Server**.
4. Set **Name** to `Search Console`, **Type** to `command`, and **Command** to `npx -y search-console-mcp`.
5. Optionally open the server settings to add environment variables such as `BING_API_KEY` or `PAGESPEED_API_KEY`.

### VS Code

Create `.vscode/mcp.json` in your workspace:

```json
{
  "servers": {
    "search-console": {
      "command": "npx",
      "args": ["-y", "search-console-mcp"],
      "env": {
        "BING_API_KEY": "your-bing-api-key",
        "GOOGLE_APPLICATION_CREDENTIALS": "/path/to/service-account.json",
        "PAGESPEED_API_KEY": "your-pagespeed-key"
      }
    }
  }
}
```

Alternatively, open the Command Palette, run **MCP: Add Server**, and enter `npx -y search-console-mcp`.

<Tip>
  If the client reports `command not found`, use the absolute path to your Node/npx executable or install the package globally with `npm install -g search-console-mcp` and use `search-console-mcp` as the command.
</Tip>

## Optional: MCPB bundle for Claude Desktop

If you do not want to manage a Node.js installation manually, download the packaged bundle:

1. Download [`search-console-mcp.mcpb`](https://github.com/saurabhsharma2u/search-console-mcp/releases/latest/download/search-console-mcp.mcpb).
2. Drag and drop it into Claude Desktop, or import it from **Settings → Extensions**.
3. Fill in the optional environment fields (`GOOGLE_APPLICATION_CREDENTIALS`, `BING_API_KEY`, `PAGESPEED_API_KEY`) if you use environment-based auth.

## Verify the installation

Check the machine-readable configuration status:

```bash
npx search-console-mcp setup --status
```

The command returns JSON with booleans for `google`, `bing`, `ga4`, `adsense`, and `pagespeed`, plus an `accounts` array showing each account's `id`, `alias`, `engine`, `websites`, `ga4PropertyId`, `adsenseAccountId`, `serviceAccountPath`, and `keyFileMissing`.

You can also list connected sites:

```bash
npx search-console-mcp accounts list
```

Then restart your MCP client and call the `get_started` tool or ask your agent to list sites.

## Run tools without an MCP client

Every registered MCP tool is also callable from the terminal:

```bash
npx search-console-mcp run --help
npx search-console-mcp run sites_list --engine=all --format=table
```

See the [CLI overview](/cli/overview) and [CLI commands](/cli/commands) for argument parsing, formats, and examples.

## Next steps

- [Authentication](/getting-started/authentication) — choose OAuth, service account, or API key auth.
- [Managing Accounts](/getting-started/accounts) — list, restrict, and remove credentials.
- [First Queries](/getting-started/first-queries) — validate the connection with real prompts.
- [Troubleshooting](/getting-started/troubleshooting) — resolve setup and connection errors.
