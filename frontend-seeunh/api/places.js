// HeyYumi MCP를 서버에서 호출해 정문 근처 가게의 최신 영업시간·리뷰 수를 돌려준다.
// 키는 Vercel 환경 변수 HEYYUMI_API_KEY에만 두고 브라우저로 보내지 않는다.
const URL_ = process.env.HEYYUMI_MCP_URL || 'https://mcp.heyyumi.ai/mcp'
const GATE = { lat: 37.6185, lng: 127.0597 }

async function rpc(key, sid, method, params, id) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', Authorization: `Bearer ${key}` }
  if (sid) headers['Mcp-Session-Id'] = sid
  const body = { jsonrpc: '2.0', method, params }
  if (id) body.id = id
  const r = await fetch(URL_, { method: 'POST', headers, body: JSON.stringify(body) })
  if (r.status === 401) throw Object.assign(new Error('unauthorized'), { code: 401 })
  if (!r.ok && r.status !== 202) throw new Error(`heyyumi ${r.status}`)
  const newSid = r.headers.get('mcp-session-id') || sid
  if (!id || r.status === 202) return { sid: newSid }
  const text = await r.text()
  const msg = (r.headers.get('content-type') || '').includes('text/event-stream')
    ? text.split('\n').filter(l => l.startsWith('data:')).map(l => JSON.parse(l.slice(5))).find(m => m.id === id)
    : JSON.parse(text)
  if (msg?.error) throw new Error(msg.error.message)
  return { sid: newSid, result: msg?.result }
}

export default async function handler(req, res) {
  const key = process.env.HEYYUMI_API_KEY
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600')
  if (!key) return res.status(200).json({ live: false, reason: 'no_key' })
  try {
    let { sid } = await rpc(key, null, 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'eodigage', version: '1.0' } }, 1)
    await rpc(key, sid, 'notifications/initialized', {})
    const names = String(req.query.names || '').split('|').filter(Boolean).slice(0, 12)
    const norm = x => x.replace(/\s/g, '')
    const parse = result => { const txt = result?.content?.find(c => c.type === 'text')?.text; const j = result?.structuredContent || (txt && JSON.parse(txt)); if (j?.error) throw new Error(j.message); return j?.data || [] }
    const pick = p => ({ hoursRaw: p.businessHours, phone: p.phone, possiblyClosed: p.possiblyClosed, canRequest: !!p.yumiBooking?.canRequest, url: p.placeUrl })
    const out = {}
    const { result } = await rpc(key, sid, 'tools/call', { name: 'nearby_places', arguments: { ...GATE, radius_m: 700, fields: 'contact_hours', page_size: 100 } }, 10)
    const list = parse(result)
    for (const n of names) { const p = list.find(x => norm(x.name) === norm(n)) || list.find(x => norm(x.name).startsWith(norm(n.split(' ')[0]))); if (p) out[n] = pick(p) }
    const missing = names.filter(n => !out[n]).slice(0, 3)
    for (const [k, n] of missing.entries()) {
      await new Promise(r => setTimeout(r, 1200))
      const p = parse((await rpc(key, sid, 'tools/call', { name: 'nearby_places', arguments: { ...GATE, radius_m: 1000, keyword: n, fields: 'contact_hours', page_size: 1 } }, 20 + k)).result)[0]
      if (p && norm(p.name).startsWith(norm(n.split(' ')[0]))) out[n] = pick(p)
    }
    res.status(200).json({ live: true, at: new Date().toISOString(), places: out, total: list.length })
  } catch (e) {
    res.status(200).json({ live: false, reason: e.code === 401 ? 'bad_key' : 'error', msg: String(e.message).slice(0, 200) })
  }
}
