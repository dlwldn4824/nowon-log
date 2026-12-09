// Google Places API (New)로 가게 실제 사진 가져오기. 키는 Vercel 환경변수 GOOGLE_PLACES_API_KEY
// 사진은 Google 정책대로 작성자 표기(authorAttributions)와 함께 보여줌
const STORES = [{"id": 1, "name": "이층집", "addr": "서울특별시 노원구 광운로 17-5 2층", "lat": 37.6193642, "lng": 127.0575019}, {"id": 2, "name": "하이레", "addr": "서울특별시 노원구 광운로12길 6 1층 근린생활시설", "lat": 37.6209754, "lng": 127.0594306}, {"id": 3, "name": "푸른스시 광운대본점", "addr": "서울특별시 노원구 광운로 33 1층 오른쪽호 푸른스시", "lat": 37.6205951, "lng": 127.0586344}, {"id": 4, "name": "무명칼국수", "addr": "서울특별시 노원구 석계로7길 4", "lat": 37.6167083, "lng": 127.0639389}, {"id": 5, "name": "일심해장국 월계점", "addr": "서울특별시 노원구 석계로15길 25 1층 108호", "lat": 37.6219631, "lng": 127.0619579}, {"id": 6, "name": "샐러리아 광운대점", "addr": "서울특별시 노원구 광운로 53 1층", "lat": 37.6224246, "lng": 127.0593767}, {"id": 7, "name": "커피는 기억의 끌림", "addr": "서울특별시 노원구 석계로 98-1 1층 커피는기억의끌림", "lat": 37.6233837, "lng": 127.0611406}, {"id": 8, "name": "마라입구", "addr": "서울특별시 노원구 석계로3길 21 2층", "lat": 37.6159635, "lng": 127.0634761}, {"id": 9, "name": "영축산 정육식당", "addr": "서울특별시 노원구 광운로 52 1층", "lat": 37.621967, "lng": 127.0597086}, {"id": 10, "name": "퀸 스테이크", "addr": "서울특별시 노원구 석계로1길 22 302호", "lat": 37.6154881, "lng": 127.0635043}, {"id": 11, "name": "한근더한근", "addr": "서울특별시 성북구 한천로 605 1층", "lat": 37.6130882, "lng": 127.0602164}, {"id": 12, "name": "미가양꼬치", "addr": "서울특별시 노원구 석계로 31 2층", "lat": 37.6175343, "lng": 127.0638808}]

const g = async (url, key, body, mask) => {
  const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, ...(mask ? { 'X-Goog-FieldMask': mask } : {}) }, body: body ? JSON.stringify(body) : undefined })
  if (!r.ok) throw new Error(`google ${r.status} ${(await r.text()).slice(0, 200)}`)
  return r.json()
}

export default async function handler(req, res) {
  const key = process.env.GOOGLE_PLACES_API_KEY
  if (!key) return res.status(200).json({ live: false, reason: 'no_key' })
  try {
    const out = {}
    for (const s of STORES) {
      const found = await g('https://places.googleapis.com/v1/places:searchText', key,
        { textQuery: `${s.name} ${s.addr}`, languageCode: 'ko', maxResultCount: 1, locationBias: { circle: { center: { latitude: s.lat, longitude: s.lng }, radius: 300 } } },
        'places.id,places.displayName,places.photos')
      const pl = found.places?.[0]
      if (!pl?.photos?.length) continue
      const photos = []
      for (const ph of pl.photos.slice(0, 4)) {
        const m = await g(`https://places.googleapis.com/v1/${ph.name}/media?maxWidthPx=900&skipHttpRedirect=true`, key)
        if (m.photoUri) photos.push({ url: m.photoUri, by: ph.authorAttributions?.[0]?.displayName || 'Google 지도 사용자', byUrl: ph.authorAttributions?.[0]?.uri || null })
      }
      if (photos.length) out[s.id] = { googleName: pl.displayName?.text, photos }
    }
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=172800')
    return res.status(200).json({ live: true, at: new Date().toISOString(), places: out })
  } catch (e) {
    return res.status(200).json({ live: false, reason: 'error', msg: String(e.message || e).slice(0, 300) })
  }
}
