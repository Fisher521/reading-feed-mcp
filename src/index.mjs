#!/usr/bin/env node
// reading-feed-mcp — Vendor-neutral MCP server for reading queues
//
// Exposes 3 tools:
//   search_reading   — full-text search across all configured sources
//   list_recent      — latest items from a specific source
//   list_sources     — which sources are configured

import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js'

import * as burn from './sources/burn.mjs'
import * as readwise from './sources/readwise.mjs'
import * as karakeep from './sources/karakeep.mjs'
import * as rss from './sources/rss.mjs'
import * as markdown from './sources/markdown.mjs'

// --- Build enabled-sources map from env ---
function getConfig() {
  const cfg = {}
  if (process.env.BURN_MCP_TOKEN) {
    cfg.burn = { token: process.env.BURN_MCP_TOKEN, adapter: burn }
  }
  if (process.env.READWISE_TOKEN) {
    cfg.readwise = { token: process.env.READWISE_TOKEN, adapter: readwise }
  }
  if (process.env.KARAKEEP_URL && process.env.KARAKEEP_TOKEN) {
    cfg.karakeep = { url: process.env.KARAKEEP_URL, token: process.env.KARAKEEP_TOKEN, adapter: karakeep }
  }
  if (process.env.READING_FEED_RSS) {
    cfg.rss = { feeds: process.env.READING_FEED_RSS.split(',').map(s => s.trim()), adapter: rss }
  }
  if (process.env.READING_FEED_MARKDOWN_DIR) {
    cfg.markdown = { dir: process.env.READING_FEED_MARKDOWN_DIR, adapter: markdown }
  }
  return cfg
}

const server = new Server(
  { name: 'reading-feed-mcp', version: '0.1.0' },
  { capabilities: { tools: {} } }
)

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'search_reading',
      description: 'Full-text search across all configured reading sources (Burn/Readwise/Karakeep/RSS/markdown). Returns matching articles with title, URL, source, summary.',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query (keywords)' },
          sources: { type: 'array', items: { type: 'string' }, description: 'Optional: restrict to specific sources (burn, readwise, karakeep, rss, markdown)' },
          limit: { type: 'number', description: 'Max results per source (default 10)', default: 10 },
        },
        required: ['query'],
      },
    },
    {
      name: 'list_recent',
      description: 'List the most recent articles from a specific source. Use this to see what is new in your reading queue.',
      inputSchema: {
        type: 'object',
        properties: {
          source: { type: 'string', description: 'Source name (burn, readwise, karakeep, rss, markdown)' },
          limit: { type: 'number', description: 'Max results (default 20)', default: 20 },
        },
        required: ['source'],
      },
    },
    {
      name: 'list_sources',
      description: 'List all configured reading sources. Use this to know what sources are available.',
      inputSchema: { type: 'object', properties: {} },
    },
  ],
}))

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args = {} } = req.params
  const cfg = getConfig()

  if (name === 'list_sources') {
    return {
      content: [{ type: 'text', text: JSON.stringify({ configured: Object.keys(cfg), available_env_vars: ['BURN_MCP_TOKEN', 'READWISE_TOKEN', 'KARAKEEP_URL+KARAKEEP_TOKEN', 'READING_FEED_RSS', 'READING_FEED_MARKDOWN_DIR'] }, null, 2) }],
    }
  }

  if (name === 'search_reading') {
    const { query, sources, limit = 10 } = args
    const activeSources = sources && sources.length ? sources.filter(s => cfg[s]) : Object.keys(cfg)
    if (activeSources.length === 0) {
      return { content: [{ type: 'text', text: 'No sources configured. Set env vars (see list_sources).' }] }
    }
    const results = await Promise.all(activeSources.map(async s => {
      try {
        return await cfg[s].adapter.search({ ...cfg[s], query, limit })
      } catch (e) {
        return [{ source: s, error: e.message }]
      }
    }))
    const flat = results.flat()
    return { content: [{ type: 'text', text: JSON.stringify({ query, total: flat.length, results: flat }, null, 2) }] }
  }

  if (name === 'list_recent') {
    const { source, limit = 20 } = args
    if (!cfg[source]) {
      return { content: [{ type: 'text', text: `Source "${source}" not configured. Available: ${Object.keys(cfg).join(', ') || 'none'}` }] }
    }
    try {
      const items = await cfg[source].adapter.listRecent({ ...cfg[source], limit })
      return { content: [{ type: 'text', text: JSON.stringify({ source, count: items.length, items }, null, 2) }] }
    } catch (e) {
      return { content: [{ type: 'text', text: `Error: ${e.message}` }] }
    }
  }

  return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true }
})

const transport = new StdioServerTransport()
await server.connect(transport)
console.error('[reading-feed-mcp] ready — stdio')
