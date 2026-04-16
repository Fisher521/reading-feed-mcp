// Local markdown source — read URLs from a local markdown notes directory
// Requires: dir (path to directory with .md files containing URLs)

import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

export async function search({ dir, query, limit = 20 }) {
  if (!dir) throw new Error('markdown.dir required')

  const files = walkDir(dir).filter(f => f.endsWith('.md'))
  const items = []

  for (const file of files) {
    try {
      const content = readFileSync(file, 'utf8')
      const stat = statSync(file)
      const urls = content.match(/https?:\/\/[^\s)\]]+/g) || []
      // Extract title from first heading or filename
      const titleMatch = content.match(/^#\s+(.+)$/m)
      const title = titleMatch ? titleMatch[1] : file.split('/').pop()

      for (const url of urls) {
        items.push({
          source: 'markdown',
          title,
          url,
          file: file.replace(dir, '').replace(/^\//, ''),
          saved_at: stat.mtime.toISOString(),
          summary: content.slice(0, 500),
        })
      }
    } catch {}
  }

  const q = (query || '').toLowerCase()
  const filtered = q
    ? items.filter(i => i.title.toLowerCase().includes(q) || i.summary.toLowerCase().includes(q) || i.url.toLowerCase().includes(q))
    : items
  return filtered
    .sort((a, b) => new Date(b.saved_at || 0) - new Date(a.saved_at || 0))
    .slice(0, limit)
}

export async function listRecent(cfg) {
  return search({ ...cfg, query: null })
}

function walkDir(dir, files = []) {
  try {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry)
      const s = statSync(full)
      if (s.isDirectory()) walkDir(full, files)
      else files.push(full)
    }
  } catch {}
  return files
}
