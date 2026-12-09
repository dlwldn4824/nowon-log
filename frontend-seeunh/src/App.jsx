import MapView, { GATE, posOf } from './MapView'
import { useEffect, useState } from 'react'
import './App.css'
import Icon from './Icon.jsx'
import { StatusBar } from './ui.jsx'
import Owner from './Owner.jsx'
import { PLACES, byId, hoursOf, statusOf, md, iso, BUILDINGS, gateOf, tripOf, SOLO_ORDER, SOLO_KEYWORDS, GROUP_KEYWORDS, ROUTES, INITIAL_RESERVATIONS, STATE_LABEL } from './data.js'

const VOTE_LINK = 'https://eodigage.app/vote/kw1119' // 시연용 가짜 링크
const NAV = [{ id: 'home', icon: 'nav', label: '홈' }, { id: 'map', icon: 'map', label: '지도' }, { id: 'chat', icon: 'spark', label: 'AI 추천' }, { id: 'my', icon: 'user', label: '마이' }]
const NAV_OF = { logs: 'my', settings: 'my', log: 'map', home: 'home', search: 'home', vote: 'home', detail: 'home', map: 'map', chat: 'chat', compare: 'chat', my: 'my', reservations: 'my', favorites: 'my', visits: 'my' }
const addMin = (hhmm, m) => { const [h, mm] = hhmm.split(':').map(Number); const t = h * 60 + mm + m; return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }
const fmtDate = iso => { const d = new Date(iso + 'T00:00'); return `${d.getMonth() + 1}월 ${d.getDate()}일 (${'일월화수목금토'[d.getDay()]})` }
const fmtTime = hm => { const [h, m] = hm.split(':').map(Number); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(m).padStart(2, '0')}` }

export default function App() {
  const [app, setApp] = useState(() => window.location.hash === '#owner' ? 'owner' : 'student')
  const [ownerLive, setOwnerLive] = useState({})
  const [page, setPage] = useState('home')
  const [liveAt, setLiveAt] = useState(null)
  const [gPhotos, setGPhotos] = useState({})
  useEffect(() => { fetch('/api/photos').then(r => r.json()).then(d => { if (!d.live) return; Object.entries(d.places || {}).forEach(([id, gp]) => { const p = byId(+id); if (p && gp.photos?.length) Object.assign(p, { img: gp.photos[0].url, photos: gp.photos.map(x => x.url), credit: { by: gp.photos[0].by, url: gp.photos[0].byUrl, src: 'Google 지도' } }) }); setGPhotos(d.places || {}) }).catch(() => {}) }, [])
  useEffect(() => { fetch('/api/places?names=' + encodeURIComponent(PLACES.map(p => p.name).join('|'))).then(r => r.json()).then(d => { if (!d.live) return; for (const p of PLACES) { const l = d.places[p.name]; if (!l) continue; if (l.hoursRaw?.length) { p.hoursRaw = l.hoursRaw; p.hours = hoursOf(l.hoursRaw); p.status = statusOf(l.hoursRaw) } if (l.phone) p.phone = l.phone; p.canRequest = l.canRequest } setLiveAt(d.at) }).catch(() => {}) }, [])
  const [history, setHistory] = useState([])
  const [mode, setMode] = useState('solo')
  const [minutes, setMinutes] = useState(60)
  const [budget, setBudget] = useState('2만 원')
  const [people, setPeople] = useState(25)
  const [selectedId, setSelectedId] = useState(3)
  const [liked, setLiked] = useState([3, 2, 7, 11])
  const [chat, setChat] = useState([])
  const [message, setMessage] = useState('')
  const [reservations, setReservations] = useState(INITIAL_RESERVATIONS)
  const [currentRes, setCurrentRes] = useState('r1')
  const [bookDate, setBookDate] = useState(iso(2))
  const [bookTime, setBookTime] = useState('19:00')
  const [note, setNote] = useState('단체석으로 부탁드려요. 알레르기가 있는 인원이 있어요.')
  const [search, setSearch] = useState('')
  const [resTab, setResTab] = useState('pending')
  const [mapSel, setMapSel] = useState(8)
  const [mapFlat, setMapFlat] = useState(true)
  const [recenter, setRecenter] = useState(0)
  const [myTab, setMyTab] = useState('log')
  const [logs, setLogs] = useState(() => [
    { id: 'l1', placeId: 1, date: iso(-6), stars: 5, text: '양마니 김치찌개 대자 셋이서 나눠 먹었어요. 늦게까지 해서 시험 끝나고 가기 좋아요.', img: null },
    { id: 'l2', placeId: 3, date: iso(-11), stars: 4, text: '오늘의초밥 11pcs 혼밥으로 먹었어요. 점심 공강에 다녀오기 딱 좋은 거리예요.', img: null },
    { id: 'l3', placeId: 1, date: iso(-25), stars: 4, text: '처음 가봤는데 2층이라 조용하고 자리도 넉넉했어요.', img: null },
  ])
  const [draft, setDraft] = useState({ date: iso(0), stars: 0, text: '', img: null })
  const sheetDrag = id => ({ onPointerDown: e => { if (e.target.closest('button:not(.handle-hit)')) return; e.currentTarget.dataset.y = e.clientY; e.currentTarget.setPointerCapture?.(e.pointerId) }, onPointerUp: e => { const y0 = +e.currentTarget.dataset.y; if (y0 && y0 - e.clientY > 40) go('detail', id); e.currentTarget.dataset.y = '' }, onTouchStart: e => { e.currentTarget.dataset.t = e.touches[0].clientY }, onTouchEnd: e => { const y0 = +e.currentTarget.dataset.t; if (y0 && y0 - e.changedTouches[0].clientY > 40) go('detail', id); e.currentTarget.dataset.t = '' } })
  const [mapFilter, setMapFilter] = useState('밥')
  const [fromB, setFromB] = useState('새빛관')
  const [toB, setToB] = useState('비마관')
  const [sheet, setSheet] = useState(null)
  const [voteStage, setVoteStage] = useState('setup')
  const [voteIds, setVoteIds] = useState([4, 1, 5])
  const [votes, setVotes] = useState({})
  const [myVote, setMyVote] = useState(null)
  const [prefs, setPrefs] = useState({ cats: ['한식', '일식', '카페'], budget: '1만 원 이하', alarm: true, news: false })
  const [toast, setToast] = useState('')

  // 사장님 앱에서 바꾼 영업 상태를 id 9 가게에 반영
  const withPhotos = p => { const gp = gPhotos[p.id]; return gp ? { ...p, img: gp.photos[0].url, photos: gp.photos.map(x => x.url), credit: { by: gp.photos[0].by, url: gp.photos[0].byUrl, src: 'Google 지도' } } : p }
  const live = p0 => { const p = withPhotos(p0); return p.id === 9 && ownerLive.status ? { ...p, status: ownerLive.status, hours: ownerLive.hours || p.hours } : p }
  useEffect(() => { const f = () => setApp(window.location.hash === '#owner' ? 'owner' : 'student'); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  const switchApp = next => { setApp(next); window.history.replaceState(null, '', next === 'owner' ? '#owner' : '#'); window.scrollTo(0, 0) }
  const place = live(byId(selectedId) || PLACES[0])
  const [walk, setWalk] = useState(null)
  useEffect(() => {
    if (page !== 'guide') return
    setWalk(null)
    const to = posOf(place), turn = { left: '왼쪽으로', right: '오른쪽으로', 'slight left': '왼쪽 방향으로', 'slight right': '오른쪽 방향으로', 'sharp left': '왼쪽으로 크게', 'sharp right': '오른쪽으로 크게', straight: '직진', uturn: '돌아서' }
    fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${GATE[0]},${GATE[1]};${to[0]},${to[1]}?geometries=geojson&overview=full&steps=true`).then(r => r.json()).then(d => {
      const r = d.routes?.[0]; if (!r) return
      const steps = r.legs[0].steps.filter(x => x.maneuver.type !== 'arrive' && x.distance > 8).map((x, i) => [i === 0 ? `정문에서 ${x.name || '골목'} 방향으로 출발` : `${x.name ? x.name + '에서 ' : ''}${turn[x.maneuver.modifier] || '직진'}`, `${Math.round(x.distance)}m`])
      setWalk({ coords: r.geometry.coordinates, dist: Math.round(r.distance), min: Math.max(1, Math.ceil(r.duration / 60)), steps: [...steps, [`${place.name} 도착`, '']] })
    }).catch(() => {})
  }, [page, place.id])
  const res = reservations.find(r => r.id === currentRes) || reservations[0]
  const trip = p => tripOf(p, fromB, toB)
  const feasible = SOLO_ORDER.map(byId).filter(p => trip(p) <= minutes)
  const groups = [9, 10, 11, 12].map(byId)
  const fitGroups = groups.filter(p => p.group)
  const isOpen = p => ['영업 중', '곧 마감'].includes(p.status)
  const openNear = SOLO_ORDER.map(byId).filter(isOpen)
  const top3 = (openNear.length ? openNear.filter(p => trip(p) <= minutes).concat(openNear) : SOLO_ORDER.map(byId)).filter((p, i, a) => a.indexOf(p) === i).slice(0, 3)
  const showToast = t => { setToast(t); setTimeout(() => setToast(''), 1800) }

  useEffect(() => { if (page !== 'chat') return; const t = setTimeout(() => { const el = document.querySelector('.chat-body'); if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }) }, 60); return () => clearTimeout(t) }, [chat, page])
  const go = (next, id) => { if (id != null) setSelectedId(id); setHistory(h => [...h, page]); setPage(next); window.scrollTo(0, 0) }
  if (import.meta.env.DEV) window.__go = go
  const back = () => { if (history.length) { setPage(history[history.length - 1]); setHistory(history.slice(0, -1)) } else setPage('home'); window.scrollTo(0, 0) }
  const navigate = next => { setHistory([]); setPage(next); window.scrollTo(0, 0) }
  const toggleLike = id => setLiked(l => l.includes(id) ? l.filter(x => x !== id) : [...l, id])
  const share = text => { navigator.clipboard?.writeText(text).catch(() => {}); showToast('링크를 복사했어요. 단톡방에 붙여 넣으세요') }

  // ---------- AI 채팅 (시연용 스크립트) ----------
  const botReply = text => {
    if (/예약/.test(text)) {
      const target = PLACES.find(p => text.includes(p.name)) || (mode === 'group' ? byId(9) : byId(3))
      return { role: 'bot', text: '네, 바로 예약 요청을 보낼 수 있어요. 가게가 5분 안에 답하고, 수락 전까지는 ‘요청’ 상태예요.', action: { label: '예약 요청하기', id: target.id } }
    }
    if (/단체|명|개총|회식/.test(text)) return { role: 'bot', text: `단체 이용이 확인된 곳이에요. 1인 ${budget === '상관없음' ? '2만 원' : budget}대로 예상돼요.`, card: 9 }
    if (/국수|칼국수/.test(text)) { const k = byId(4); return { role: 'bot', text: isOpen(k) ? `${k.name}은 지금 영업 중이에요 (오늘 ${k.hours}).` : `${k.name}은 지금 영업 시간이 아니에요 (오늘 ${k.hours}).`, card: 4 } }
    return openNear.length
      ? { role: 'bot', text: `지금 영업 중인 가까운 곳 ${top3.length}곳이에요.`, list: top3.map(p => p.id) }
      : { role: 'bot', text: `지금은 근처에 문 연 곳이 없어요. 가까운 곳 영업시간이에요: ${top3.map(p => `${p.name} ${p.status}`).join(', ')}`, list: top3.map(p => p.id) }
  }
  const greeting = () => ({ role: 'bot', text: mode === 'solo' ? `공강 ${minutes}분 기준으로 찾아볼게요. 뭐 먹고 싶어요?` : `${people}명 단체 모임 기준으로 찾아볼게요. 어떤 자리가 필요하세요?` })
  const sendMessage = (text = message, fresh = false) => {
    if (!text.trim()) return
    setChat(c => [...(fresh || !c.length ? [greeting()] : c), { role: 'user', text }, botReply(text)])
    setMessage('')
  }
  const openChat = () => { if (!chat.length) setChat([greeting()]); go('chat') }

  // ---------- 예약 ----------
  const requestBooking = () => {
    const id = 'r' + Date.now()
    const d = new Date(bookDate + 'T00:00')
    setReservations(r => [{ id, placeId: place.id, date: fmtDate(bookDate), short: `${d.getMonth() + 1}/${d.getDate()}(${'일월화수목금토'[d.getDay()]})`, time: fmtTime(bookTime), clock: bookTime, people, state: 'pending', fresh: true }, ...r])
    setCurrentRes(id); go('bookingStatus')
  }
  useEffect(() => { if (!reservations.some(x => x.fresh && x.state === 'pending')) return; const t = setTimeout(() => setReservations(r => r.map(x => x.fresh && x.state === 'pending' ? { ...x, state: 'confirmed', fresh: false } : x)), 6000); return () => clearTimeout(t) }, [reservations])
  const setResState = state => setReservations(r => r.map(x => x.id === res.id ? { ...x, state } : x))

  // ---------- 투표방 ----------
  const startVote = () => { const seed = {}; voteIds.forEach((id, i) => { seed[id] = [2, 1, 0][i] ?? 0 }); setVotes(seed); setMyVote(null); setVoteStage('live') }
  const castVote = id => { setVotes(v => { const n = { ...v }; if (myVote != null) n[myVote] -= 1; n[id] = (n[id] || 0) + 1; return n }); setMyVote(id) }

  // ---------- 공통 UI ----------
  const Header = ({ title, right = '' }) => <header className="top-header"><button className="round-btn" onClick={back} aria-label="뒤로 가기"><Icon n="back" s={20} sw={2.4} /></button><strong>{title}</strong>{right && <small>{right}</small>}</header>
  const TabBar = () => <nav className="tabbar">{NAV.map(n => <button key={n.id} className={NAV_OF[page] === n.id ? 'on' : ''} onClick={() => n.id === 'chat' ? (setHistory([]), openChat()) : navigate(n.id)}><Icon n={n.icon} s={22} sw={1.8} /><span>{n.label}</span></button>)}</nav>
  const Sticker = ({ n, className = '' }) => <span className={'stk ' + className} aria-hidden="true"><img src={`/icons/${n}.svg`} alt="" /></span>
  const Ghost = ({ n, className = '' }) => <span className={'ghost ' + className} style={{ WebkitMaskImage: `url(/icons/${n}.svg)`, maskImage: `url(/icons/${n}.svg)` }} aria-hidden="true" />
  const Heart = ({ id, size = 22, className = '' }) => <button className={'heart-btn ' + className + (liked.includes(id) ? ' on' : '')} onClick={e => { e.stopPropagation(); toggleLike(id) }} aria-label="찜하기"><Icon n="heart" s={size} fill={liked.includes(id) ? 'currentColor' : 'none'} /></button>
  const Thumb = ({ p, size = 76 }) => <img className="thumb" src={p.img} alt="" style={{ width: size, height: size }} />
  const ListCard = ({ p, meta, onClick }) => { const on = ['영업 중', '곧 마감'].includes(p.status); return <div role="button" tabIndex={0} className="bm-item lc2" onClick={onClick || (() => go('detail', p.id))}><img src={p.img} alt="" /><span><em className={on ? 'ok' : 'off'}>{p.status}</em><b>{p.name}</b><small>{p.cat} · {p.menu[0]?.[0]} {p.menu[0]?.[1]}</small><small className="meta">{meta || `도보 ${p.walk}분 · 리뷰 ${p.reviews}`}</small></span><Heart id={p.id} /></div> }
  const Pill = ({ state }) => <span className={'pill ' + state}>{STATE_LABEL[state]}</span>

  const PickCard = ({ p }) => <div role="button" tabIndex={0} className="pick-card" onClick={() => go('detail', p.id)}>
    <span className="pick-photo" style={{ backgroundImage: `url(${p.img})` }}><span className="badge-dark">{mode === 'solo' ? `총 ${trip(p)}분` : '단체 가능'}</span><Heart id={p.id} size={18} className="photo-heart" /></span>
    <span className="pick-body"><small className="orange">{p.cat}</small><b>{p.name}</b><span className="chips2">{p.tags.slice(0, 3).map(t => <u key={t}>{t.replace('#', '').replace('예약요청', '예약 요청')}</u>)}</span><span className="pick-meta">도보 {p.walk}분 · <em>{p.price}</em></span></span>
  </div>

  const screens = {
    // ================= 01 홈 =================
    home: () => <>
      <div className="home-top h2">
        <StatusBar />
        <div className="h2-bar"><span className="h2-brand"><img src="/logo.svg" alt="어디가게" /><button className="h2-loc" onClick={() => go('map')}>광운대 정문<Icon n="down" s={14} sw={2.4} /></button></span><span><button className="h2-ic" onClick={() => go('vote')} aria-label="투표방"><Icon n="thumb" s={22} /></button><button className="h2-ic" onClick={() => go('reservations')} aria-label="알림"><Icon n="bell" s={22} /><i /></button></span></div>
      </div>
      <main className="scroll h2-main">
        <button className="h2-search" onClick={() => go('search')}><span>무엇을 먹고 싶나요?</span><Icon n="search" s={22} sw={2.4} /></button>
        <div className="h2-tabs"><button className={mode === 'solo' ? 'on' : ''} onClick={() => setMode('solo')}>공강 식사</button><button className={mode === 'group' ? 'on' : ''} onClick={() => setMode('group')}>단체 모임</button></div>
        <section className="h2-hero">
          <h2>{mode === 'solo' ? '오늘의 공강 식사' : '단체 모임 장소'}</h2>
          <p>{mode === 'solo' ? <><button onClick={() => setSheet('from')}>{fromB}</button> → <button onClick={() => setSheet('to')}>{toB}</button> · {minutes}분</> : <><button onClick={() => setSheet('date')}>{fmtDate(bookDate)}</button> · <button onClick={() => setSheet('people')}>{people}명</button> · {budget}</>}</p>
          <div className="opts">{(mode === 'solo' ? [30, 45, 60, 120] : ['1만 원', '2만 원', '3만 원', '상관없음']).map(v => <button key={v} className={(mode === 'solo' ? minutes === v : budget === v) ? 'on' : ''} onClick={() => mode === 'solo' ? setMinutes(v) : setBudget(v)}>{mode === 'solo' ? `${v}분` : v}</button>)}</div>
          <button className="h2-cta" onClick={() => { setChat([]); sendMessage(mode === 'solo' ? '혼자 빨리 먹을 수 있는 곳 추천해줘' : `${people}명 개총할 곳 찾아줘`, true); go('chat') }}>{mode === 'solo' ? `다녀올 곳 ${feasible.length}곳 보기` : `단체 가능 ${fitGroups.length}곳 보기`}<span>▶</span></button>
          <Ghost n="02_cutlery" className="g-hero" />
          <Sticker n="03_serving_cloche" className="s-hero" />
          <img className="h2-dish" src={(mode === 'solo' ? byId(4) : byId(9)).img} alt="" />
        </section>
        {(() => { const r = reservations.find(x => ['pending', 'confirmed'].includes(x.state)); if (!r) return null; const p = byId(r.placeId); return <button className="h2-row" onClick={() => { setCurrentRes(r.id); go('bookingStatus') }}><Icon n="cal" s={20} className="orange" /><span>{p.name} · {r.short} {r.clock}</span><b>{r.state === 'confirmed' ? '확정' : '대기'}</b><Icon n="down" s={18} className="muted" /></button> })()}
        {false ? <section className="sec"><div className="sec-head"><h2>‘{search}’ 검색 결과</h2></div><div className="stack">{PLACES.filter(p => (p.name + p.cat + p.tags.join()).includes(search)).map(p => <ListCard key={p.id} p={p} />)}</div></section> : <>
          <section className="sec">
            <div className="kicker">{mode === 'solo' ? 'SMART PICK' : 'GROUP PICK'}</div>
            <div className="sec-head"><h2>{mode === 'solo' ? '지금 딱 맞는 식당' : '단체로 가기 좋은 곳'}</h2><button onClick={() => { setChat([]); sendMessage(mode === 'solo' ? '혼자 빨리 먹을 수 있는 곳 추천해줘' : `${people}명 단체로 갈 곳 찾아줘`, true); go('chat') }}>전체보기</button></div>
            <div className="hscroll">{(mode === 'solo' ? feasible : groups.slice(0, 3)).map(p => <PickCard key={p.id} p={p} />)}</div>
            {mode === 'solo' && !feasible.length && <p className="empty-note">{fromB} → {toB} 이동까지 생각하면 {minutes}분 안에 다녀올 곳이 없어요. 공강 시간을 늘려 보세요.</p>}
          </section>
          <section className="sec near">
            <div className="sec-head"><h2>정문에서 가까운 순</h2><button onClick={() => go('map')}>지도로 보기</button></div>
            <div className="stack">{[...PLACES].sort((a, b) => a.walk - b.walk).slice(0, 5).map(p => <ListCard key={p.id} p={p} />)}</div>
          </section>
        </>}
      </main>
      <TabBar />
    </>,

    // ================= 02 AI 채팅 =================
    chat: () => { const Q = [['혼자 빨리 먹을 곳 추천해 줘', '혼자 빨리 먹을 수 있는 곳 추천해줘'], ['공강 1시간, 국수 먹고 싶어', '공강 1시간, 국수 먹고 싶어'], ['25명 개총할 곳 찾아 줘', '25명 개총할 곳 찾아줘']]; const empty = !chat.some(m => m.role === 'user'); return <>
      <StatusBar />
      <header className="cb-head"><button onClick={back} aria-label="뒤로 가기"><Icon n="back" s={24} sw={2} /></button><b>{empty ? '' : 'AI 추천'}</b><button className="cb-new" onClick={() => setChat([greeting()])}>{empty ? '' : '새 대화'}</button></header>
      <main className={'scroll cb chat-body' + (empty ? ' empty' : '')}>
        {empty ? <div className="cb-hero">
          <div className="cb-stks"><Sticker n="05_chat_bubble" className="s-chat1" /><Sticker n="04_takeaway_drink" className="s-chat2" /></div>
          <h1>오늘 어디서 먹을지<br />편하게 물어보세요</h1>
          <p>{mode === 'solo' ? `공강 ${minutes}분 · ${fromB} → ${toB}` : `${people}명 단체 · ${fmtDate(bookDate)}`} 기준으로 찾아 드려요</p>
          <div className="cb-sugs">{Q.map(([l, q]) => <button key={l} onClick={() => sendMessage(q)}><Icon n="spark" s={16} fill="currentColor" sw={1} />{l}</button>)}</div>
        </div> : chat.map((m, i) => <div key={i} className={'cb-msg ' + m.role}>
          {m.role === 'bot' && chat[i - 1]?.role !== 'bot' && <span className="cb-ava"><img src="/favicon.svg" alt="" /></span>}
          <div className="cb-bubble">{m.text}</div>
          {m.list && <><div className="cb-card"><b className="cb-card-h">조건에 맞는 곳 {m.list.length}곳</b>{m.list.map(id => { const p = byId(id); const on = ['영업 중', '곧 마감'].includes(p.status); return <button key={id} onClick={() => go('detail', id)}><img src={p.img} alt="" /><span><b>{p.name}</b><small className={on ? 'ok' : ''}>{p.status} · {p.menu[0]?.[0]} {p.menu[0]?.[1]}</small></span><em>도보 {p.walk}분</em><Icon n="right" s={16} /></button> })}</div>{m.list.length > 1 && <button className="cb-cta" onClick={() => go('compare')}>한눈에 비교하기</button>}</>}
          {(m.card || m.action) && <div className="cb-extra">
            {m.card && (() => { const p = byId(m.card); return <div className="chat-card"><small className="kick">{p.cat} · 리뷰 {p.reviews}</small><div className="cc-row"><Thumb p={p} size={52} /><span><b>{p.name} <em className={'pill ' + (['영업 중', '곧 마감'].includes(p.status) ? 'confirmed' : 'rejected')}>{p.status}</em></b><small>정문에서 도보 {p.walk}분</small></span></div><p>{p.menu.slice(0, 2).map(x => x.join(' ')).join(' · ')}</p><p className="muted">{p.hours}</p>{p.group ? <button className="btn primary sm" onClick={() => go('booking', p.id)}>예약 요청 보내기</button> : <button className="btn primary sm" onClick={() => go('guide', p.id)}>{p.name} 길안내 보기</button>}</div> })()}
            {m.action && <button className="btn primary sm" onClick={() => go('booking', m.action.id)}>{m.action.label}</button>}
          </div>}
        </div>)}
      </main>
      <div className="cb-composer">
        {!empty && <div className="cb-quick">{Q.map(([l, q]) => <button key={l} onClick={() => sendMessage(q)}>{l}</button>)}</div>}
        <div className="cb-box"><textarea rows={1} value={message} onChange={e => setMessage(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); sendMessage() } }} placeholder="메뉴나 시간을 알려 주세요" /><div><button className="cb-mic" onClick={() => showToast('음성 입력은 준비 중이에요')} aria-label="음성 입력"><Icon n="mic" s={20} /></button><button className={'cb-send' + (message.trim() ? ' on' : '')} onClick={() => sendMessage()} aria-label="보내기"><Icon n="up" s={20} sw={2.4} /></button></div></div>
      </div>
      <TabBar />
    </> },

    search: () => { const words = ['국밥', '칼국수', '초밥', '돈가스', '김치찌개', '고기', '양꼬치', '샐러드', '중식', '카페']; const q = search.trim(); const res = q ? PLACES.filter(p => (p.name + p.cat + p.menu.map(m => m[0]).join() + p.tags.join()).includes(q)) : []; return <>
      <StatusBar />
      <main className="scroll sx">
        <div className="sx-top"><button onClick={back} aria-label="뒤로 가기"><Icon n="back" s={24} sw={2} /></button></div>
        <h1>무엇을 찾으시나요?</h1>
        <label className="sx-input"><input autoFocus value={search} onChange={e => setSearch(e.target.value)} placeholder="가게 이름이나 메뉴를 입력해 주세요" /><Icon n="search" s={24} sw={2.4} /></label>
        {!q && <><h3>추천 검색어</h3><div className="sx-tags">{words.map(w => <button key={w} onClick={() => setSearch(w)}>#{w}</button>)}</div>
          <h3>정문에서 가까운 곳</h3><div className="sx-cards">{[...PLACES].sort((x, y) => x.walk - y.walk).slice(0, 6).map(p => <button key={p.id} onClick={() => go('detail', p.id)}><img src={p.img} alt="" /><small>{p.cat}</small><b>{p.name}</b></button>)}</div></>}
        {q && <><h3>‘{q}’ 검색 결과 {res.length}곳</h3><div className="stack">{res.map(p => <ListCard key={p.id} p={p} />)}</div>{!res.length && <p className="muted">찾는 가게가 없어요. 다른 메뉴로 검색해 보세요.</p>}</>}
      </main>
    </> },

    // ================= 03 추천 결과 비교 =================
    compare: () => { const cmp = [...top3, ...SOLO_ORDER.map(byId)].filter((p, i, a) => a.indexOf(p) === i).slice(0, 3); return <>
      <StatusBar /><Header title="추천 결과 비교" />
      <main className="scroll gray compare">
        <div className="cmp-grid"><span />{cmp.map(p => <button key={p.id} className="cmp-head" onClick={() => go('detail', p.id)}><img src={p.img} alt="" /><b>{p.name}</b></button>)}</div>
        {[['영업 상태', p => <span className={['영업 중', '곧 마감'].includes(p.status) ? 'green' : 'muted'}>{p.status}</span>], ['대표 메뉴', p => <small>{p.menu[0]?.[0]}<br />{p.menu[0]?.[1]}</small>], ['도보', p => `${p.walk}분`], ['왕복', p => `약 ${p.walk * 2}분`], ['리뷰', p => p.reviews], ['예약', p => p.canRequest ? '요청 가능' : '전화']].map(([label, f]) => <div className="cmp-grid row" key={label}><span>{label}</span>{cmp.map(p => <b key={p.id}>{f(p)}</b>)}</div>)}
        
        <div className="grow" />
        <button className="btn outline" onClick={() => { setChat([greeting()]); go('chat') }}>조건 바꿔서 다시 추천받기</button>
        <button className="btn primary" onClick={() => go('detail', cmp[0].id)}>{cmp[0].name} 상세 보기</button>
      </main>
    </> },

    // ================= 04 가게 상세 =================
    detail: () => { const t = trip(place); const left = minutes - t; return <>
      <main className="scroll detail">
        <div className="hero" style={{ backgroundImage: `url(${place.img})` }}>
          <StatusBar light />
          <button className="round-btn white hero-back" onClick={back} aria-label="뒤로 가기"><Icon n="back" s={20} sw={2.4} /></button>
          <div className="hero-actions"><button className="round-btn white" onClick={() => share(`${place.name} · 어디가게`)} aria-label="공유"><Icon n="share" s={18} /></button><Heart id={place.id} className="round-btn white" /></div>
          <div className="hero-title"><span className="tag-or">{place.cat}</span><h1>{place.name}</h1><small><Icon n="pin" s={14} sw={2.4} />정문에서 도보 {place.walk}분 · {place.addr?.replace('서울특별시 ', '')}</small></div>
          {place.credit && <a className="ai-note" href={place.credit.url} target="_blank" rel="noreferrer">사진 {place.credit.by} · {place.credit.src}</a>}
        </div>
        <div className="detail-body">
          <div className="info-row"><Icon n="clock" s={18} className="muted" /><span>{place.hours}</span><em className={'pill ' + (place.status === '영업 중' ? 'confirmed' : 'rejected')}>{place.status}</em></div>
          <div className="check-tags chips2">{[`리뷰 ${place.reviews}`, place.canRequest ? '예약 요청 가능' : '전화 예약', place.group ? '단체 가능' : '혼밥 가능'].map(x => <span key={x}>{x}</span>)}</div>
          <div className="eta">
            <div className="eta-head"><b><Icon n="clock" s={16} sw={2.4} className="orange" />공강시간 계산</b><em className={'pill ' + (left >= 0 ? 'confirmed' : 'rejected')}>{left >= 0 ? `${left}분 여유` : `${-left}분 부족`}</em></div>
            <div className="eta-grid"><div><small>출발</small><b>{`${new Date().getHours()}:${String(new Date().getMinutes()).padStart(2, '0')}`}</b></div><div className="mid"><small>식사</small><b>약 {place.eat}분</b></div><div><small>복귀</small><b>{addMin(`${new Date().getHours()}:${String(new Date().getMinutes()).padStart(2, '0')}`, t)}</b></div></div>
            <p>왕복 도보 {place.walk * 2}분 · {left >= 0 ? `지금 출발하면 다음 수업 ${left}분 전에 돌아와요` : `${fromB}→${toB} 이동까지 생각하면 공강 시간이 부족해요`}</p>
          </div>
          <h3>이런 곳이에요</h3><p className="desc">{place.desc}</p>
          <h3>대표 메뉴</h3>
          <div className="menu-list">{place.menu.map(([n, pr], i) => <div key={n}><em>{i + 1}</em><b>{n}</b><strong>{pr}</strong></div>)}</div>
          <h3>위치</h3>
          <div className="d-map"><MapView key={place.id} pins={[{ id: place.id, at: posOf(place), label: place.name }]} center={[posOf(place)[0], posOf(place)[1] + 0.00025]} zoom={16.2} flat interactive={false} /></div>
          <p className="d-addr">{place.addr}{place.phone ? ` · ${place.phone}` : ''}</p>
          <div className="d-quick"><button onClick={() => go('guide', place.id)}><Icon n="walk" s={20} /><span>길안내</span></button><a href={`https://map.kakao.com/link/to/${encodeURIComponent(place.name)},${place.lat},${place.lng}`} target="_blank" rel="noreferrer"><Icon n="pin" s={20} /><span>카카오맵</span></a>{place.phone && <a href={`tel:${place.phone}`}><Icon n="phone" s={20} /><span>전화</span></a>}<button onClick={() => share(`${place.name} · ${place.addr}`)}><Icon n="share" s={20} /><span>공유</span></button></div>

          
        </div>
      </main>
      <div className="fixed-actions mz"><button className="sq" onClick={() => { setChat(c => c.length ? c : [greeting()]); sendMessage(`${place.name} 어때?`); go('chat') }} aria-label="AI에게 물어보기"><Icon n="spark" s={20} /></button><Heart id={place.id} className="sq" /><button className="btn primary" onClick={() => go('booking')}>{place.canRequest ? '예약 요청' : '전화로 예약'}</button></div>
      <TabBar />
    </> },

    // ================= 05 예약 요청 =================
    booking: () => <>
      <StatusBar /><Header title="예약 요청" />
      <main className="scroll gray form">
        <div className="card book-place"><Thumb p={place} /><span className="lc-body"><b>{place.name}</b><small>{place.group ? '단체석' : place.short} · 도보 {place.walk}분</small><strong>{place.price}</strong></span><Heart id={place.id} /></div>
        <div className="two">
          <label className="card fld"><small>방문 날짜</small><b>{fmtDate(bookDate)}<Icon n="cal" s={18} className="muted" /></b><input type="date" value={bookDate} onChange={e => e.target.value && setBookDate(e.target.value)} /></label>
          <label className="card fld"><small>방문 시간</small><b>{fmtTime(bookTime)}<Icon n="clock" s={18} className="muted" /></b><input type="time" value={bookTime} onChange={e => e.target.value && setBookTime(e.target.value)} /></label>
        </div>
        <div className="card fld"><small>예약 인원</small><div className="counter"><b>{people}명</b><span><button className="c-minus" onClick={() => setPeople(Math.max(1, people - 1))} aria-label="인원 줄이기"><Icon n="minus" s={16} sw={2.6} /></button><button className="c-plus" onClick={() => setPeople(Math.min(60, people + 1))} aria-label="인원 늘리기"><Icon n="plus" s={16} sw={2.6} /></button></span></div></div>
        <div className="card fld"><small>요청자 연락처</small><b>010-1234-5678</b></div>
        <label className="card fld"><small>추가 요청사항</small><textarea rows="2" value={note} onChange={e => setNote(e.target.value)} /></label>
        <div className="notice"><Icon n="clock" s={17} sw={2.2} /><span>음식점이 수락하기 전까지는 예약이 확정되지 않아요.<br />보통 5분 안에 답이 와요.</span></div>
        <div className="grow" />
        <button className="btn primary" onClick={requestBooking}>예약 요청 보내기</button>
      </main>
    </>,

    // ================= 09~11 예약 결과 =================
    bookingStatus: () => { const p = byId(res.placeId); const st = res.state; return <>
      <StatusBar />
      <main className="scroll result">
        <div className={'res-icon ' + st}><Icon n={st === 'confirmed' ? 'check' : st === 'rejected' ? 'x' : 'clock'} s={34} sw={1.8} /></div>
        <h1>{st === 'confirmed' ? '예약이 확정됐어요' : st === 'rejected' ? '예약이 거절됐어요' : '예약을 요청했어요'}</h1>
        <Pill state={st} />
        <p className="muted center">{st === 'confirmed' ? '음식점이 예약을 수락했어요.' : st === 'rejected' ? <>해당 시간엔 자리가 어렵다고 해요.<br />비슷한 조건의 다른 가게를 추천해드릴게요.</> : <>음식점에서 확인하고 있어요.<br />수락되면 알림으로 알려드릴게요.</>}</p>
        {st !== 'rejected' && <div className="summary">{[['음식점', p.name], ['날짜', res.date], ['시간', res.time], ['인원', `${res.people}명`]].map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}</div>}
        {st === 'pending' && <p className="small-note center">사장님이 수락해야 예약이 확정돼요</p>}
        {st === 'confirmed' && <><div className="mini-map2"><MapView pins={[{ id: p.id, at: posOf(p), label: p.name }]} selected={p.id} center={[posOf(p)[0], posOf(p)[1] + 0.0006]} zoom={16.2} flat interactive={false} /></div><p className="addr"><Icon n="pin" s={15} sw={2.2} className="orange" />{p.addr?.replace('서울특별시 ', '')} · 정문에서 도보 {p.walk}분</p></>}
        {st === 'rejected' && <><h3 className="left">이런 가게는 어때요?</h3><div className="stack">{[12, 10].map(id => { const q = byId(id); return <ListCard key={id} p={q} meta={`${q.short} · 도보 ${q.walk}분 · 단체 가능`} onClick={() => go('booking', id)} /> })}</div></>}
        <div className="grow" />
        {st === 'pending' && <><button className="share-line center" onClick={() => share(`${p.name} 예약 요청 · 어디가게`)}><Icon n="share" s={15} />일행에게 요청 상황 공유하기</button><button className="btn primary" onClick={() => { setResTab('pending'); navigate('reservations') }}>예약 내역 확인</button><button className="btn outline" onClick={() => navigate('home')}>홈으로</button></>}
        {st === 'confirmed' && <><button className="btn primary" onClick={() => { setResTab('confirmed'); navigate('reservations') }}>예약 상세 보기</button><div className="two2"><button className="btn outline" onClick={() => share(`${p.name} ${res.date} ${res.time} 예약 확정 · 어디가게`)}>↗ 일행에게 공유</button><button className="btn outline" onClick={() => navigate('home')}>홈으로</button></div></>}
        {st === 'rejected' && <><button className="btn primary" onClick={() => { setChat([]); sendMessage(`${res.people}명 단체로 갈 다른 곳 찾아줘`, true); navigate('chat') }}>다른 음식점 추천받기</button><button className="btn outline" onClick={() => { setResTab('rejected'); navigate('reservations') }}>예약 내역 보기</button></>}
      </main>
    </> },

    // ================= 06 지도 =================
    map: () => { const sel = live(byId(mapSel)); const isOn = p => ['영업 중', '곧 마감'].includes(p.status); const fit = p => mapFilter === '지금 영업 중' ? isOn(p) : mapFilter === '카페' ? p.cat.includes('카페') || p.id === 7 : mapFilter === '술' ? [9, 11, 12].includes(p.id) : mapFilter === '밥' ? p.id !== 7 : true; const pins = PLACES.filter(fit).map(p => ({ id: p.id, at: posOf(p), label: p.name, closed: !isOn(p), bubble: `정문에서 도보 ${p.walk}분` })); const mine = logs.filter(l => l.placeId === sel.id).length; return <>
      <main className="map-screen dd">
        <MapView key={recenter} pins={pins} selected={mapSel} onPick={setMapSel} center={[127.0612, 37.6178]} zoom={15.1} flat={mapFlat} />
        <StatusBar />
        <button className="dd-search" onClick={() => go('search')}><span>맛집을 검색하세요</span><Icon n="search" s={22} sw={2.2} /></button>
        <div className="dd-cats">{['지금 영업 중', '밥', '카페', '술'].map(f => <button key={f} className={mapFilter === f ? 'on' : ''} onClick={() => setMapFilter(mapFilter === f ? '' : f)}>{f === '지금 영업 중' && <Icon n="clock" s={15} sw={2.2} />}{f}</button>)}</div>
        <div className="dd-fabs"><button onClick={() => setRecenter(k => k + 1)} aria-label="정문으로 이동"><Icon n="locate" s={22} sw={2} /></button><button onClick={() => setMapFlat(f => !f)} aria-label="2D 3D 전환"><b>{mapFlat ? '3D' : '2D'}</b></button></div>
        <div className="dd-sheet" {...sheetDrag(sel.id)}>
          <button className="handle-hit" onClick={() => go('detail', sel.id)} aria-label="가게 상세 열기"><span className="handle" /></button>
          <button className="dd-head" onClick={() => go('detail', sel.id)}>
            <b>{sel.name}</b>
            <span className="dd-tags">{mine > 0 && <u className="hot">내 방문 {mine}번</u>}<u className={isOn(sel) ? 'ok' : ''}>{sel.status}</u><u>{sel.cat}</u></span>
            <small>{sel.addr.replace('서울특별시 ', '')}</small>
            <small className="dd-meta">도보 {sel.walk}분 <i /> 리뷰 {sel.reviews}</small>
          </button>
          <div className="dd-photos">{(sel.photos.length ? sel.photos : [sel.img]).map(src => <img key={src} src={src} alt="" />)}{sel.menu.slice(0, 3).map(([m, pr]) => <div key={m} className="dd-menu"><b>{m}</b><small>{pr}</small></div>)}</div>
          <div className="dd-actions"><button className="dd-write" onClick={() => { setDraft({ date: iso(0), stars: 0, text: '', img: null }); go('log', sel.id) }}>맛집 기록 작성<Icon n="edit" s={16} sw={2} /></button><Heart id={sel.id} className="dd-mark" /></div>
        </div>
      </main>
      <TabBar />
    </> },

    // ================= 로그 작성 =================
    log: () => { const n = logs.filter(l => l.placeId === place.id).length + 1; const ok = draft.stars > 0 && draft.text.trim().length >= 10; return <>
      <StatusBar />
      <main className="scroll lg">
        <div className="lg-top"><button onClick={back} aria-label="뒤로 가기"><Icon n="back" s={22} sw={2} /></button><b>로그 작성</b></div>
        <div className="lg-title"><h1>{place.name}에<br /><em>{n}번째</em> 방문이에요!</h1><Sticker n="03_serving_cloche" className="s-log" /></div>
        <label className="lg-card lg-photo">{draft.img ? <img src={draft.img} alt="" /> : <><b>사진을 추가해 주세요 (선택)</b><small>*기록당 최대 1장 올릴 수 있어요.</small><span className="lg-plus">+</span></>}<input type="file" accept="image/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) setDraft(d => ({ ...d, img: URL.createObjectURL(f) })) }} /></label>
        <label className="lg-card lg-date"><b>방문 날짜</b><span><input type="date" value={draft.date} max={iso(0)} onChange={e => setDraft(d => ({ ...d, date: e.target.value }))} /><Icon n="cal" s={18} /></span></label>
        <div className="lg-card lg-stars"><b>만족도를 평가해 주세요.</b><div>{[1, 2, 3, 4, 5].map(k => <button key={k} className={draft.stars >= k ? 'on' : ''} onClick={() => setDraft(d => ({ ...d, stars: k }))} aria-label={`${k}점`}>★</button>)}</div></div>
        <div className="lg-card lg-text"><textarea maxLength={300} value={draft.text} onChange={e => setDraft(d => ({ ...d, text: e.target.value }))} placeholder="방문한 맛집에 대한 기록을 남겨 주세요. 음식 맛, 매장 분위기, 서비스 등 어떤 내용이든 좋아요! (최소 10자)" /><small><b>{draft.text.length}</b> /300</small></div>
        <button className="dd-btn" disabled={!ok} onClick={() => { setLogs(L => [{ id: 'l' + Date.now(), placeId: place.id, ...draft }, ...L]); showToast(`${place.name} 기록을 남겼어요`); go('visits') }}>기록 완료</button>
      </main>
    </> },

    // ================= 07~08 길안내 =================
    guide: () => { const now = `${new Date().getHours()}:${String(new Date().getMinutes()).padStart(2, '0')}`; const r = walk ? { m: walk.min, dist: `${walk.dist}m`, arrive: addMin(now, walk.min), close: place.hours.split('– ')[1] || '', back: `먹고 바로 나오면 ${addMin(now, walk.min * 2 + place.eat)} 복귀`, steps: walk.steps } : { m: place.walk, dist: '경로 계산 중', arrive: addMin(now, place.walk), close: place.hours.split('– ')[1] || '', back: '경로를 불러오는 중이에요', steps: [] }; return <>
      <main className="map-screen guide">
        <MapView route={walk?.coords} pins={[{ id: place.id, at: posOf(place), label: place.name }]} selected={place.id} center={[(GATE[0] + posOf(place)[0]) / 2, (GATE[1] + posOf(place)[1]) / 2 - 0.0012]} zoom={16.4} />
        <StatusBar />
        <div className="guide-bar"><button className="round-btn" onClick={back} aria-label="뒤로 가기"><Icon n="back" s={20} sw={2.4} /></button><Icon n="walk" s={20} className="orange" /><b>{place.name}까지 걸어서 {r.m}분</b></div>
        <div className="map-sheet guide-sheet">
          <span className="handle" />
          <div className="gs-top"><div><h1>{r.m}분</h1><p className="muted">{r.dist} · {r.arrive} 도착 예정</p></div><em className={'pill ' + (['영업 중', '곧 마감'].includes(place.status) ? 'confirmed' : 'rejected')}><i className="gdot" />{place.status}{r.close ? ` · ${r.close}까지` : ''}</em></div>
          <div className="return-box"><b>{r.back}</b></div>
          <ol className="steps">{r.steps.map(([s, d], i) => <li key={s} className={i === 0 ? 'now' : ''}><em>{i + 1}</em><b>{s}</b><small>{d}</small></li>)}</ol>
          <button className="btn primary" onClick={() => { showToast(`${place.name}에 도착했어요`); go('detail') }}>도착했어요</button>
        </div>
      </main>
    </> },

    // ================= 12 마이페이지 =================
    my: () => { const up = reservations.filter(r => ['pending', 'confirmed'].includes(r.state)); const wait = up.filter(r => r.state === 'pending').length; return <>
      <main className="scroll mp2">
        <div className="mp2-top">
          <StatusBar />
          <div className="mp2-bar"><button onClick={() => go('reservations')} aria-label="알림"><Icon n="bell" s={22} />{wait > 0 && <i />}</button><button onClick={() => go('visits')} aria-label="설정"><Icon n="gear" s={22} /></button></div>
          <Ghost n="02_cutlery" className="g-my1" /><Ghost n="05_chat_bubble" className="g-my2" />
          <div className="mp2-avatar"><img src="/favicon.svg" alt="" /></div>
          <button className="mp2-name" onClick={() => go('visits')}>광운 학생<Icon n="right" s={16} sw={2.6} /></button>
        </div>
        <div className="mp2-card mp2-stats">{[['기록', logs.length, 'logs'], ['예약', up.length, 'reservations'], ['찜', liked.length, 'favorites']].map(([l, n, to]) => <button key={l} onClick={() => go(to)}><b>{n}</b><small>{l}</small></button>)}</div>
        <div className="mp2-card mp2-icons">{[['cal', '예약 내역', 'reservations', wait ? `확인 대기 ${wait}건` : ''], ['heart', '찜한 가게', 'favorites', ''], ['edit', '내 기록', 'logs', '']].map(([ic, l, to, tip]) => <button key={l} onClick={() => go(to)}>{tip && <em>{tip}</em>}<Icon n={ic} s={26} sw={1.8} /><span>{l}</span></button>)}</div>
        <div className="mp2-card mp2-list"><h3>다가오는 예약</h3>{up.slice(0, 3).map(r => { const p = byId(r.placeId); return <button key={r.id} onClick={() => { setCurrentRes(r.id); go('bookingStatus') }}><span><b>{p.name}</b><small>{r.short} {r.clock} · {r.people}명</small></span><em className={r.state === 'confirmed' ? 'ok' : ''}>{r.state === 'confirmed' ? '확정' : '대기'}</em><Icon n="right" s={16} /></button> })}{!up.length && <p className="mp-empty">다가오는 예약이 없어요.</p>}</div>
        <div className="mp2-card mp2-list"><h3>내 공강</h3><button onClick={() => go('home')}><span><b>{fromB} → {toB}</b></span><em className="plain">{minutes}분</em><Icon n="right" s={16} /></button><button onClick={openChat}><span><b>AI 추천 대화 기록</b></span><Icon n="right" s={16} /></button></div>
        <div className="mp2-card mp2-list"><h3>설정</h3><button onClick={() => go('visits')}><span><b>선호 음식 · 예산</b></span><em className="plain">{prefs.cats.slice(0, 2).join(', ')}</em><Icon n="right" s={16} /></button><button onClick={() => go('visits')}><span><b>알림 설정</b></span><Icon n="right" s={16} /></button><button onClick={() => switchApp('owner')}><span><b>사장님 앱으로 보기</b></span><Icon n="right" s={16} /></button></div>
      </main>
      <TabBar />
    </> },

    logs: () => <>
      <StatusBar /><Header title="내 기록" />
      <main className="scroll settings white">
        <div className="lg-tabs"><button className="on">내 기록 {logs.length}</button><button onClick={() => go('favorites')}>찜한 가게 {liked.length}</button></div>
        <div className="tl">{[...logs].sort((x, y) => y.date.localeCompare(x.date)).map(l => { const p = byId(l.placeId); const nth = logs.filter(x => x.placeId === l.placeId && x.date <= l.date).length; return <div className="tl-item" key={l.id}>
          <div className="tl-date"><i />{l.date.replaceAll('-', '.')}<button onClick={() => setLogs(L => L.filter(x => x.id !== l.id))} aria-label="삭제"><Icon n="trash" s={16} /></button></div>
          <div className="tl-body"><button className="tl-card" onClick={() => go('detail', p.id)}><span><b>{p.name}</b><span className="dd-tags"><u className="hot">{nth}번째 방문</u><u>{p.short}</u></span><em className="tl-stars">{l.stars}.0 <span>{'★'.repeat(l.stars)}<s>{'★'.repeat(5 - l.stars)}</s></span></em></span><img src={l.img || p.img} alt="" /></button><p>{l.text}</p></div>
        </div> })}</div>
      </main>
      <TabBar />
    </>,

    // ================= 13 예약 내역 =================
    reservations: () => { const list = reservations.filter(r => r.state === resTab); return <>
      <StatusBar /><Header title="예약 내역" />
      <div className="u-tabs">{[['pending', '예약 요청 중'], ['confirmed', '예약 확정'], ['rejected', '예약 거절'], ['done', '이용 완료']].map(([k, l]) => <button key={k} className={resTab === k ? 'on' : ''} onClick={() => setResTab(k)}>{l}</button>)}</div>
      <main className="scroll rs">
        {list.map(r => { const p = byId(r.placeId); return <button className="card res-card" key={r.id} onClick={() => { setCurrentRes(r.id); go('bookingStatus') }}><div className="rc-top"><Thumb p={p} size={56} /><span><b>{p.name}<Pill state={r.state} /></b><small>{r.date} {r.time} · {r.people}명</small></span></div>
          {r.state === 'pending' && <div className="notice sm"><Icon n="clock" s={15} sw={2.2} />음식점이 확인하는 중이에요 · 보통 5분 안에 답이 와요</div>}
          {r.state === 'confirmed' && <div className="notice sm green-n"><Icon n="check" s={15} sw={2.4} />예약이 확정됐어요 · 방문 10분 전 알림을 보내드려요</div>}
          {r.state === 'rejected' && <div className="notice sm red-n"><Icon n="x" s={15} sw={2.4} />해당 시간엔 자리가 어려워요 · 다른 가게를 추천받아 보세요</div>}
          {r.state === 'done' && <div className="notice sm gray-n"><Icon n="star" s={15} sw={2} />방문 완료 · 리뷰를 남겨 주세요</div>}
        </button> })}
        {!list.length && <div className="empty">해당하는 예약이 없어요.</div>}
        <p className="foot">음식점이 수락하기 전까지는 예약 확정이 아니에요.</p>
      </main>
      <TabBar />
    </> },

    // ================= 14 찜한 가게 =================
    favorites: () => <>
      <StatusBar /><Header title="찜한 가게" />
      <main className="scroll gray stack-pad">
        <p className="foot top">총 {liked.length}곳 · 하트를 누르면 찜이 해제돼요</p>
        {liked.map(byId).map(p => <ListCard key={p.id} p={p} meta={`${p.short} · 도보 ${p.walk}분${p.group ? ' · 단체석' : ''}`} />)}
        {!liked.length && <div className="empty">찜한 가게가 없어요. 마음에 드는 가게에 하트를 눌러 보세요.</div>}
      </main>
      <TabBar />
    </>,

    // ================= 15 방문 기록 · 설정 =================
    visits: () => <>
      <StatusBar /><Header title="설정" right="" />
      <main className="scroll settings white">
        <h3>추천 설정 · 선호 음식</h3>
        <div className="toggle-chips">{['한식', '일식', '카페', '중식', '양식', '분식'].map(c => <button key={c} className={prefs.cats.includes(c) ? 'on' : ''} onClick={() => setPrefs(p => ({ ...p, cats: p.cats.includes(c) ? p.cats.filter(x => x !== c) : [...p.cats, c] }))}>{c}</button>)}</div>
        <h3>기본 예산</h3>
        <div className="toggle-chips">{['1만 원 이하', '1~1.5만 원', '상관없음'].map(b => <button key={b} className={prefs.budget === b ? 'on' : ''} onClick={() => setPrefs(p => ({ ...p, budget: b }))}>{b}</button>)}</div>
        <h3>알림 설정</h3>
        {[['alarm', '예약 결과 알림'], ['news', '새로 생긴 가게 소식']].map(([k, l]) => <div className="switch-row" key={k}><span>{l}</span><button className={'switch' + (prefs[k] ? ' on' : '')} onClick={() => setPrefs(p => ({ ...p, [k]: !p[k] }))} aria-label={l}><i /></button></div>)}
        <button className="card link-row" onClick={openChat}><Icon n="msg" s={18} className="orange" /><b>채팅 기록</b><Icon n="right" s={18} className="muted" /></button>
      </main>
      <TabBar />
    </>,

    // ================= 투표방 =================
    vote: () => <>
      <StatusBar /><Header title="투표방" right="친구와 함께" />
      <main className="scroll gray vote">
        {voteStage === 'setup' ? <>
          <div className="card vote-intro"><b>어디 갈지 친구들과 정해요</b><p>후보를 2곳 이상 고르고 투표를 시작하면, 링크로 친구들을 초대할 수 있어요.</p></div>
          <div className="sec-head"><h2>후보 고르기</h2><span className="orange">{voteIds.length}곳 선택</span></div>
          {SOLO_ORDER.map(byId).map(p => { const on = voteIds.includes(p.id); return <button key={p.id} className={'card vote-pick' + (on ? ' on' : '')} onClick={() => setVoteIds(v => on ? v.filter(x => x !== p.id) : [...v, p.id])}><Thumb p={p} size={52} /><span className="lc-body"><b>{p.name}</b><small>{p.cat} · 도보 {p.walk}분 · {p.price}</small></span><span className="vchk">{on && <Icon n="check" s={14} sw={3} />}</span></button> })}
          <button className="btn primary" disabled={voteIds.length < 2} onClick={startVote}>{voteIds.length < 2 ? '후보를 2곳 이상 골라 주세요' : `투표 시작하기 (${voteIds.length}곳)`}</button>
        </> : (() => {
          const total = Object.values(votes).reduce((a, b) => a + b, 0)
          const ranked = [...voteIds].sort((a, b) => (votes[b] || 0) - (votes[a] || 0))
          const top = byId(ranked[0])
          return <>
            <div className="card vote-intro"><b>오늘 공강, 어디 갈까?</b><p>참여 {total}명 · 마감 오늘 12:40 · {myVote == null ? '아직 투표하지 않았어요' : '다른 가게를 누르면 투표를 바꿀 수 있어요'}</p><div className="avatars">{['나', '민', '서', '준'].map((n, i) => <span key={n} className={i === 0 && myVote == null ? 'wait' : ''}>{n}</span>)}</div></div>
            {voteIds.map(id => { const p = byId(id); const n = votes[id] || 0; const pct = total ? Math.round(n / total * 100) : 0; return <button key={id} className={'card vote-opt' + (myVote === id ? ' mine' : '')} onClick={() => castVote(id)}><span className="vbar" style={{ width: pct + '%' }} /><Thumb p={p} size={44} /><span className="lc-body"><b>{p.name}</b><small>도보 {p.walk}분 · {p.price}</small></span><span className="vcount">{n}표{myVote === id && <small>내 선택</small>}</span></button> })}
            <button className="btn soft" onClick={() => share(VOTE_LINK)}><Icon n="link" s={16} />투표 링크 공유하기</button>
            <button className="btn primary" onClick={() => go('detail', top.id)}>1위 {top.name} 보러 가기<Icon n="right" s={16} sw={2.6} /></button>
            <button className="text-btn" onClick={() => setVoteStage('setup')}>후보 다시 고르기</button>
          </>
        })()}
      </main>
    </>,
  }

  const sheetBody = {
    from: { title: '지금 어디에 있나요?', sub: '건물에서 정문까지 걷는 시간을 포함해 다녀올 수 있는 가게를 다시 골라요.' },
    to: { title: '다음 수업은 어느 건물인가요?', sub: '건물에서 정문까지 걷는 시간을 포함해 다녀올 수 있는 가게를 다시 골라요.' },
    people: { title: '몇 명이 모이나요?', sub: '인원이 들어가는 단체석이 있는 가게만 골라요.' },
    date: { title: '언제 모이나요?', sub: '모임 날짜를 고르면 그날 예약 가능한 가게를 찾아요.' },
  }[sheet]

  return <div className="web-back">
    <div className="phone">
    <div className="app-layer" hidden={app !== 'owner'}><Owner onLiveChange={setOwnerLive} onExit={() => switchApp('student')} /></div>
    <div className="app-layer" hidden={app !== 'student'}>
    {screens[page]()}
    {sheet && <div className="sheet-dim" onClick={() => setSheet(null)}><div className="sheet" onClick={e => e.stopPropagation()}>
      <div className="sheet-handle" /><b>{sheetBody.title}</b><p className="sheet-sub">{sheetBody.sub}</p>
      {(sheet === 'from' || sheet === 'to') && <><div className="building-grid">{BUILDINGS.map(b => { const cur = sheet === 'from' ? fromB : toB; return <button key={b.name} className={cur === b.name ? 'on' : ''} onClick={() => { (sheet === 'from' ? setFromB : setToB)(b.name); setSheet(null) }}><b>{b.name}</b><small>정문까지 {b.gate}분</small></button> })}</div><p className="sheet-note">* 건물→정문 시간은 대략적인 추정이에요. 지금 {fromB}→정문 {gateOf(fromB)}분, 정문→{toB} {gateOf(toB)}분</p></>}
      {sheet === 'people' && <div className="building-grid">{[4, 8, 12, 16, 20, 25, 30, 40].map(n => <button key={n} className={people === n ? 'on' : ''} onClick={() => { setPeople(n); setSheet(null) }}><b>{n}명</b><small>단체석 {groups.length}곳</small></button>)}</div>}
      {sheet === 'date' && <div className="building-grid">{[1, 2, 3, 4, 5, 6].map(iso).map(d => <button key={d} className={bookDate === d ? 'on' : ''} onClick={() => { setBookDate(d); setSheet(null) }}><b>{fmtDate(d)}</b><small>저녁 7시 기준</small></button>)}</div>}
    </div></div>}
    {toast && <div className="toast">{toast}</div>}
    </div>
  </div></div>
}
