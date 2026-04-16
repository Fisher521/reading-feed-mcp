// Readwise source — https://readwise.io
// Requires READWISE_TOKEN (readwise.io/access_token)

const API_BASE = 'https://readwise.io/api/v3/list/'

export async function search({ token, query, limit = 20 }) {
  if (!token) throw new Error('READWISE_TOKEN required')
  // Readwise Reader API doesn't have full-text search; fetch + filter client-side
  const url = `${API_BASE}?pageSize=50`
  const resp = await fetch(url, { headers: { Authorization: `Token ${token}` } })
  if (!resp.ok) throw new Error(`Readwise API ${resp.status}`)
  const data = await resp.json()
  const docs = data.results || []
  const q = (query || '').toLowerCase()
  const filtered = q
    ? docs.filter(d => (d.title || '').toLowerCase().includes(q) || (d.summary || '').toLowerCase().includes(q))
    : docs
  return filtered.slice(0, limit).map(d => ({
    source: 'readwise',
    id: d.id,
    title: d.title || '(untitled)',
    url: d.source_url || d.url || '',
    status: d.location,
    saved_at: d.saved_at,
    summary: (d.summary || '').slice(0, 500),
  }))
}

export async function listRecent({ token, location = 'later', limit = 20 }) {
  if (!token) throw new Error('READWISE_TOKEN required')
  const url = `${API_BASE}?location=${encodeURIComponent(location)}&pageSize=${limit}`
  const resp = await fetch(url, { headers: { Authorization: `Token ${token}` } })
  if (!resp.ok) throw new Error(`Readwise API ${resp.status}`)
  const data = await resp.json()
  return (data.results || []).map(d => ({
    source: 'readwise',
    id: d.id,
    title: d.title || '(untitled)',
    url: d.source_url || d.url || '',
    status: d.location,
    saved_at: d.saved_at,
    summary: (d.summary || '').slice(0, 500),
  }))
}
