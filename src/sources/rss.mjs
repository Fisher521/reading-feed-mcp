// RSS source — pull from any RSS feed URL
// Requires: feeds array (strings)

export async function search({ feeds = [], query, limit = 20 }) {
  if (!Array.isArray(feeds) || feeds.length === 0) {
    throw new Error('rss requires feeds array')
  }
  const all = []
  await Promise.all(feeds.map(async feed => {
    try {
      const resp = await fetch(feed, { headers: { 'User-Agent': 'reading-feed-mcp/0.1' } })
      if (!resp.ok) return
      const xml = await resp.text()
      const feedTitle = extractTag(xml.slice(0, 4000), 'title') || new URL(feed).hostname
      for (const m of xml.matchAll(/<item[\s\S]*?<\/item>|<entry[\s\S]*?<\/entry>/gi)) {
        const block = m[0]
        const title = extractTag(block, 'title') || '(untitled)'
        const linkMatch = block.match(/<link[^>]*href=["']([^"']+)["']/i) || block.match(/<link>([^<]+)<\/link>/i)
        const link = linkMatch ? (linkMatch[1] || linkMatch[0]) : ''
        const pubDate = extractTag(block, 'pubDate') || extractTag(block, 'updated') || extractTag(block, 'published')
        const summary = stripHtml(extractTag(block, 'description') || extractTag(block, 'summary') || extractTag(block, 'content') || '')
        all.push({
          source: 'rss',
          title,
          url: link,
          feed: feedTitle,
          saved_at: pubDate,
          summary: summary.slice(0, 500),
        })
      }
    } catch {}
  }))

  const q = (query || '').toLowerCase()
  const filtered = q
    ? all.filter(i => i.title.toLowerCase().includes(q) || i.summary.toLowerCase().includes(q))
    : all
  return filtered
    .sort((a, b) => new Date(b.saved_at || 0) - new Date(a.saved_at || 0))
    .slice(0, limit)
}

export async function listRecent(cfg) {
  return search({ ...cfg, query: null })
}

function extractTag(s, tag) {
  const m = s.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'))
  if (!m) return ''
  return m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim()
}
function stripHtml(s) {
  return s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
}
