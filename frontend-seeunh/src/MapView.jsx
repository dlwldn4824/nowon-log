import { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'

// 광운대 정문 (광운로 쪽)
export const GATE = [127.0597, 37.6185]
// 좌표가 없는 가게만 정문 기준 방향과 도보 시간으로 대략 배치
const BEARING = { 1: 200, 2: 160, 3: 230, 4: 185, 5: 250, 6: 140, 7: 120, 8: 215, 9: 170, 10: 100, 11: 260, 12: 150 }
export const posOf = p => {
  if (p.lat) return [p.lng, p.lat]
  const d = p.walk * 65, b = (BEARING[p.id] ?? 180) * Math.PI / 180
  return [GATE[0] + (d * Math.sin(b)) / (111320 * Math.cos(GATE[1] * Math.PI / 180)), GATE[1] + (d * Math.cos(b)) / 110540]
}

function GLMap({ pins = [], selected, onPick, route, center, zoom = 16.3, pitch = 58, bearing = -20, flat = false, interactive = true }) {
  const box = useRef(null), map = useRef(null), marks = useRef([])
  useEffect(() => {
    const m = new maplibregl.Map({ container: box.current, style: 'https://tiles.openfreemap.org/styles/bright', center: center || GATE, zoom, pitch: flat ? 0 : pitch, bearing: flat ? 0 : bearing, interactive, attributionControl: { compact: true }, maxPitch: 70 })
    map.current = m
    m.on('load', () => {
      m.getStyle().layers.forEach(l => { if (l.type === 'symbol' && l.layout?.['text-field']) m.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:ko'], ['get', 'name']]) })
      if (m.getLayer('building-3d')) { m.setPaintProperty('building-3d', 'fill-extrusion-color', '#e4e2de'); if (flat) m.setLayoutProperty('building-3d', 'visibility', 'none') }
    })
    return () => m.remove()
  }, [])
  useEffect(() => {
    const m = map.current; if (!m) return
    marks.current.forEach(k => k.remove()); marks.current = []
    const g = document.createElement('div'); g.className = 'gl-gate'; g.innerHTML = '<b>정문</b>'
    marks.current.push(new maplibregl.Marker({ element: g, anchor: 'bottom' }).setLngLat(GATE).addTo(m))
    pins.forEach(pn => {
      const el = document.createElement('button')
      el.type = 'button'
      el.title = pn.label; el.className = 'gl-pin nv' + (selected === pn.id ? ' sel' : '') + (pn.closed ? ' closed' : '')
      el.innerHTML = (selected === pn.id && pn.bubble ? `<em>${pn.bubble}</em>` : '') + `<i><b></b></i>` + (selected === pn.id ? `<span>${pn.label}</span>` : '')
      el.onclick = e => { e.stopPropagation(); onPick?.(pn.id) }
      marks.current.push(new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(pn.at).addTo(m))
    })
  }, [pins.map(p => p.id).join(), selected])
  useEffect(() => {
    const m = map.current; if (!m || !route) return
    const draw = () => {
      const data = { type: 'Feature', geometry: { type: 'LineString', coordinates: route } }
      if (m.getSource('route')) m.getSource('route').setData(data)
      else { m.addSource('route', { type: 'geojson', data }); m.addLayer({ id: 'route', type: 'line', source: 'route', paint: { 'line-color': '#FF5225', 'line-width': 6 }, layout: { 'line-cap': 'round', 'line-join': 'round' } }) }
      const b = route.reduce((bb, c) => bb.extend(c), new maplibregl.LngLatBounds(route[0], route[0])); m.fitBounds(b, { padding: { top: 90, bottom: 470, left: 50, right: 50 }, duration: 600 })
    }
    m.loaded() ? draw() : m.once('load', draw)
  }, [JSON.stringify(route)])
  useEffect(() => {
    const m = map.current; if (!m) return
    const apply = () => { if (m.getLayer('building-3d')) m.setLayoutProperty('building-3d', 'visibility', flat ? 'none' : 'visible'); m.easeTo({ pitch: flat ? 0 : pitch, bearing: flat ? 0 : bearing, duration: 500 }) }
    m.loaded() ? apply() : m.once('load', apply)
  }, [flat])
  const prevSel = useRef(selected)
  useEffect(() => { if (prevSel.current === selected) return; prevSel.current = selected; const p = pins.find(x => x.id === selected); if (p && map.current) { const m = map.current; const go = () => m.easeTo({ center: p.at, offset: [0, -190], duration: 600 }); m.loaded() ? go() : m.once('load', go) } }, [selected])
  return <div ref={box} className="gl-map" />
}

// 네이버 지도: Vercel에 NAVER_MAP_CLIENT_ID가 있으면 사용, 없거나 로드 실패 시 위 MapLibre 지도로 대체
let naverReady = null
const loadNaver = () => naverReady ||= fetch('/api/config').then(r => r.ok ? r.json() : {}).then(({ naverMapId }) => {
  if (!naverMapId) return false
  if (window.naver?.maps) return true
  return new Promise(ok => {
    const sc = document.createElement('script')
    sc.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(naverMapId)}`
    sc.onload = () => ok(!!window.naver?.maps); sc.onerror = () => ok(false)
    window.navermap_authFailure = () => ok(false)
    document.head.appendChild(sc)
  })
}).catch(() => false)

const pinHtml = (pn, selected) => `<button type="button" title="${pn.label}" class="gl-pin nv nvm${selected === pn.id ? ' sel' : ''}${pn.closed ? ' closed' : ''}">` + (selected === pn.id && pn.bubble ? `<em>${pn.bubble}</em>` : '') + '<i><b></b></i>' + (selected === pn.id ? `<span>${pn.label}</span>` : '') + '</button>'

function NaverMap({ pins = [], selected, onPick, route, center, zoom = 16.3, interactive = true }) {
  const box = useRef(null), map = useRef(null), marks = useRef([]), line = useRef(null)
  const N = window.naver.maps, LL = ([lng, lat]) => new N.LatLng(lat, lng)
  useEffect(() => {
    map.current = new N.Map(box.current, { center: LL(center || GATE), zoom: Math.round(zoom + 0.5), draggable: interactive, scrollWheel: interactive, pinchZoom: interactive, keyboardShortcuts: false, disableDoubleClickZoom: !interactive, logoControlOptions: { position: N.Position.BOTTOM_LEFT }, scaleControl: false, mapDataControl: false })
    return () => { marks.current.forEach(k => k.setMap(null)); map.current.destroy?.() }
  }, [])
  useEffect(() => {
    const m = map.current
    marks.current.forEach(k => k.setMap(null)); marks.current = []
    marks.current.push(new N.Marker({ map: m, position: LL(GATE), icon: { content: '<div class="gl-gate nvm"><b>정문</b></div>', anchor: new N.Point(0, 0) }, clickable: false }))
    pins.forEach(pn => {
      const k = new N.Marker({ map: m, position: LL(pn.at), icon: { content: pinHtml(pn, selected), anchor: new N.Point(0, 0) }, zIndex: selected === pn.id ? 100 : 1 })
      N.Event.addListener(k, 'click', () => onPick?.(pn.id))
      marks.current.push(k)
    })
  }, [pins.map(p => p.id).join(), selected])
  useEffect(() => {
    if (!route) return
    line.current?.setMap(null)
    line.current = new N.Polyline({ map: map.current, path: route.map(LL), strokeColor: '#FF5225', strokeWeight: 6, strokeLineCap: 'round', strokeLineJoin: 'round' })
    const b = new N.LatLngBounds(LL(route[0]), LL(route[0])); route.forEach(c => b.extend(LL(c)))
    map.current.fitBounds(b, { top: 90, bottom: 470, left: 50, right: 50 })
  }, [JSON.stringify(route)])
  const prevSel = useRef(selected)
  useEffect(() => { if (prevSel.current === selected) return; prevSel.current = selected; const p = pins.find(x => x.id === selected); if (p) { const m = map.current; m.panTo(LL(p.at)); setTimeout(() => m.panBy(new N.Point(0, 190)), 350) } }, [selected])
  return <div ref={box} className="gl-map" />
}

export default function MapView(props) {
  const [kind, setKind] = useState(window.naver?.maps ? 'naver' : 'wait')
  useEffect(() => { if (kind === 'wait') loadNaver().then(ok => setKind(ok ? 'naver' : 'gl')) }, [])
  if (kind === 'wait') return <div className="gl-map" />
  return kind === 'naver' ? <NaverMap {...props} /> : <GLMap {...props} />
}
