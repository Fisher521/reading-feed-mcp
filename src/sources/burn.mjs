// Burn 451 source — https://burn451.cloud
// Requires BURN_MCP_TOKEN (burn451.cloud/settings → MCP Server)

const EXCHANGE_URL = 'https://api.burn451.cloud/api/mcp-exchange'
const SUPABASE_URL = 'https://juqtxylquemiuvvmgbej.supabase.co'
const ANON_KEY = 'sb_publishable_reVgmmCC6ndIo6jFRMM2LQ_wujj5FrO'

let cachedJwt = null
let cachedUntil = 0

async function getJwt(token) {
  if (cachedJwt && Date.now() < cachedUntil) return cachedJwt
  const resp = await fetch(EXCHANGE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  })
  if (!resp.ok) throw new Error(`Burn token exchange failed: ${resp.status}`)
  const { access_token } = await resp.json()
  cachedJwt = access_token
  cachedUntil = Date.now() + 270000 // 4.5 min
  return access_token
}

export async function search({ token, query, limit = 20 }) {
  if (!token) throw new Error('BURN_MCP_TOKEN required')
  const jwt = await getJwt(token)
  const headers = { apikey: ANON_KEY, Authorization: `Bearer ${jwt}` }

  let path
  if (query) {
    const q = encodeURIComponent(`*${query}*`)
    path = `/bookmarks?or=(title.ilike.${q},url.ilike.${q})&order=created_at.desc&limit=${limit}&select=id,title,url,status,created_at,countdown_expires_at,content_metadata`
  } else {
    path = `/bookmarks?order=created_at.desc&limit=${limit}&select=id,title,url,status,created_at,countdown_expires_at,content_metadata`
  }

  const resp = await fetch(`${SUPABASE_URL}/rest/v1${path}`, { headers })
  if (!resp.ok) throw new Error(`Burn API ${resp.status}`)
  const items = await resp.json()
  return items.map(b => ({
    source: 'burn',
    id: b.id,
    title: b.title || '(untitled)',
    url: b.url,
    status: b.status,
    saved_at: b.created_at,
    expires_at: b.countdown_expires_at,
    summary: b.content_metadata?.ai_summary_en || b.content_metadata?.ai_summary || '',
  }))
}

export async function listRecent({ token, status = 'active', limit = 20 }) {
  if (!token) throw new Error('BURN_MCP_TOKEN required')
  const jwt = await getJwt(token)
  const headers = { apikey: ANON_KEY, Authorization: `Bearer ${jwt}` }
  const path = `/bookmarks?status=eq.${status}&order=created_at.desc&limit=${limit}&select=id,title,url,status,created_at,countdown_expires_at,content_metadata`
  const resp = await fetch(`${SUPABASE_URL}/rest/v1${path}`, { headers })
  if (!resp.ok) throw new Error(`Burn API ${resp.status}`)
  const items = await resp.json()
  return items.map(b => ({
    source: 'burn',
    id: b.id,
    title: b.title || '(untitled)',
    url: b.url,
    status: b.status,
    saved_at: b.created_at,
    expires_at: b.countdown_expires_at,
    summary: b.content_metadata?.ai_summary_en || b.content_metadata?.ai_summary || '',
  }))
}
