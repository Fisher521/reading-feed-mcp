// Karakeep source (self-hosted bookmarks, formerly Hoarder) — https://karakeep.app
// Requires KARAKEEP_URL + KARAKEEP_TOKEN

export async function search({ url, token, query, limit = 20 }) {
  if (!url || !token) throw new Error('KARAKEEP_URL + KARAKEEP_TOKEN required')
  const baseUrl = url.replace(/\/$/, '')
  const endpoint = query
    ? `${baseUrl}/api/v1/bookmarks/search?q=${encodeURIComponent(query)}&limit=${limit}`
    : `${baseUrl}/api/v1/bookmarks?limit=${limit}`
  const resp = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!resp.ok) throw new Error(`Karakeep API ${resp.status}`)
  const data = await resp.json()
  const items = data.bookmarks || data.results || data || []
  return items.slice(0, limit).map(b => ({
    source: 'karakeep',
    id: b.id,
    title: b.title || b.content?.title || '(untitled)',
    url: b.content?.url || b.url || '',
    status: b.archived ? 'archived' : 'active',
    saved_at: b.createdAt,
    summary: b.note || b.content?.description || b.summary || '',
    tags: (b.tags || []).map(t => t.name || t),
  }))
}

export async function listRecent({ url, token, limit = 20 }) {
  return search({ url, token, query: null, limit })
}
