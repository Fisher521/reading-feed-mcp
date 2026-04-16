# /reading-feed — Search your reading queue from Claude Code

Trigger: user says /reading-feed, "search my reading", "what did I save about X", "find that article I saved"

## What this skill does

Searches across all configured reading sources (Burn 451, Readwise, Karakeep, RSS, local markdown notes) using the `reading-feed-mcp` server.

## Setup

Install the MCP server once:
```bash
claude mcp add reading-feed -- npx reading-feed-mcp
```

Set env vars for whatever sources you use (at least one required):
```bash
export BURN_MCP_TOKEN=bmcp_xxx          # burn451.cloud
export READWISE_TOKEN=xxx               # readwise.io/access_token
export KARAKEEP_URL=https://xxx.app
export KARAKEEP_TOKEN=xxx
export READING_FEED_RSS="https://feed1,https://feed2"
export READING_FEED_MARKDOWN_DIR=~/notes
```

## When to use

- **Active research** — user asks about a topic they might have saved context on
- **"That article I read..."** — user vaguely remembers something
- **Before writing** — search their own knowledge before inventing from scratch
- **Morning context load** — pull recent items as session context

## Example prompts

### Search everything
```
> Find articles I saved about MCP authentication

Calls: search_reading(query="MCP authentication")
Result: combined results from all 5 sources
```

### Restrict to specific source
```
> Show me the 10 most recent Readwise items

Calls: list_recent(source="readwise", limit=10)
```

### Check what's configured
```
> What reading sources do I have set up?

Calls: list_sources()
```

## Display format

Return results as a compact table grouped by source:

```markdown
### 🔥 From Burn (3 matches)
| Title | URL | Status | Summary |
|---|---|---|---|
| ... | ... | flame 2h | ... |

### 📚 From Readwise (2 matches)
...

### 📡 From RSS feeds (1 match)
...
```

Include the URL so user can click through. Always include the summary — it's the whole point (fast decision without opening each link).

## Tips

- If `search_reading` returns nothing, try broader keywords (single-word)
- Burn results include `status` (flame = urgent, vault = kept, spark = read) — surface this
- For "what's new", use `list_recent` per source instead of `search_reading`
