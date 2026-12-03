// Real-client check of THREAD in the game detail sheet. usage: node thread-sheet.cjs <builtRoot> <outPrefix>
const http = require('http'), fs = require('fs'), path = require('path')
const { chromium } = require('playwright')
const ROOT = process.argv[2], OUT = process.argv[3]
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' }
const srv = http.createServer((req, res) => {
  let p = req.url.split('?')[0]; if (p === '/') p = '/index.html'
  const f = path.join(ROOT, p)
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return }
  res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f))
}).listen(0, '127.0.0.1')
const results = []
const check = (label, ok, extra) => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${extra !== undefined ? '  ' + JSON.stringify(extra) : ''}`) }
;(async () => {
  await new Promise(r => srv.once('listening', r))
  const base = `http://127.0.0.1:${srv.address().port}/`
  const browser = await chromium.launch()
  const VW = Number(process.env.VW || 1440)
  const ctx = await browser.newContext({ viewport: { width: VW, height: 1000 }, hasTouch: true })
  // Fake WebSocket: records every instance and every send; the test drives open / message.
  await ctx.addInitScript(() => {
    window.__ws = []
    class FakeWS {
      constructor(url) { this.url = url; this.readyState = 0; this.sent = []; window.__ws.push(this) }
      send(d) { this.sent.push(d) }
      close() { this.readyState = 3 }
      __open() { this.readyState = 1; this.onopen && this.onopen() }
      __msg(o) { this.onmessage && this.onmessage({ data: JSON.stringify(o) }) }
    }
    FakeWS.CONNECTING = 0; FakeWS.OPEN = 1; FakeWS.CLOSING = 2; FakeWS.CLOSED = 3
    window.WebSocket = FakeWS
  })
  await ctx.route(u => !u.href.startsWith(base), async route => {
    const url = route.request().url()
    if (/field-relay-nba\.jeffunglesbee\.workers\.dev\/v2\/games\?sport=nba/.test(url)) {
      const start = new Date(Date.now() - 30 * 60e3).toISOString()
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({ games: [
          { id: 'mock-nba-1', sport: 'nba', state: 'live', start, home: { name: 'Detroit Pistons', score: 3 }, away: { name: 'Memphis Grizzlies', score: 2 }, clock: '11:13', periodNum: 1, periodLabel: 'Q1', linescores: { home: [3], away: [2] } },
          { id: 'mock-nba-2', sport: 'nba', state: 'live', start, home: { name: 'Philadelphia 76ers', score: 2 }, away: { name: 'Denver Nuggets', score: 2 }, clock: '11:11', periodNum: 1, periodLabel: 'Q1', linescores: { home: [2], away: [2] } } ] }) })
    }
    return route.abort('failed')
  })
  const page = await ctx.newPage()
  const errs = []
  page.on('pageerror', e => errs.push(String(e).slice(0, 200)))
  await page.goto(base + '?wpt', { waitUntil: 'domcontentloaded', timeout: 30000 })
  let ok = false
  for (let i = 0; i < 40 && !ok; i++) { await page.waitForTimeout(1000); ok = await page.evaluate(() => !!document.querySelector('.game-card[data-gameid="mock-nba-1"]')).catch(() => false) }
  await page.waitForTimeout(2500)
  const SEL = '.game-card[data-gameid="mock-nba-1"]'

  // 1. card: Thread button yes, inline drawer / input no
  const c1 = await page.evaluate((SEL) => { const c = document.querySelector(SEL); if (!c) return { found: false }
    return { found: true, btn: !!c.querySelector('.thread-btn'), drawer: !!c.querySelector('.thread-drawer'), input: !!c.querySelector('.thread-input'), sheetThread: !!document.querySelector('#bs-thread') } }, SEL)
  check('card found', c1.found)
  check('card has the Thread button', c1.btn, c1)
  check('card has no inline .thread-drawer', !c1.drawer)
  check('card has no inline .thread-input', !c1.input)
  check('no thread section in the page before the sheet opens', !c1.sheetThread)
  await page.screenshot({ path: OUT + '-1-card.png' })

  // 2. tap Thread: the detail sheet opens with the thread section, input focused
  await page.click(SEL + ' .thread-btn')
  await page.waitForTimeout(700)
  const s2 = await page.evaluate(() => { const sec = document.querySelector('#bottom-sheet #bs-thread'); const sh = document.getElementById('bottom-sheet')
    const a = document.activeElement
    return { sec: !!sec, gameid: sec?.dataset.gameid, sport: sec?.dataset.sport, open: sh?.classList.contains('open') || document.getElementById('bs-overlay')?.classList.contains('open'),
      focusInput: !!a && a.classList.contains('thread-input'), curr: window._currentBottomSheetGameId, sendDisabled: sec?.querySelector('.thread-send-btn')?.disabled,
      placeholder: sec?.querySelector('.thread-input')?.placeholder, label: sec?.querySelector('.bs-section-label')?.textContent, wsCount: window.__ws.length, wsUrls: window.__ws.map(w => w.url.replace(/^wss?:\/\/[^/]+/, '')) } })
  check('sheet is open with #bs-thread for mock-nba-1', s2.sec && s2.gameid === 'mock-nba-1' && s2.open, s2)
  check('thread input has focus', s2.focusInput)
  check('Send disabled while the input is empty', s2.sendDisabled === true)
  check('the thread opened its socket on the card\'s data-sport key (/ws/game/NBA/mock-nba-1), beside the poll\'s lowercase one', s2.wsUrls.includes('/ws/game/NBA/mock-nba-1') && s2.wsUrls.includes('/ws/game/nba/mock-nba-1'), s2.wsUrls)
  await page.screenshot({ path: OUT + '-2-sheet.png' })

  // 3. socket: open, catchup (2 notes), live note
  await page.evaluate(() => { const w = window.__ws.find(x => /\/NBA\/mock-nba-1$/.test(x.url)); w.__open()
    w.__msg({ type: 'thread_catchup', notes: [{ body: 'catchup one', token: 'zzz' }, { body: 'catchup two', token: 'yyy' }] })
    w.__msg({ type: 'thread_note', body: 'live <b>three</b>', token: 'xxx' }) })
  await page.waitForTimeout(200)
  const n3 = await page.evaluate(() => [...document.querySelectorAll('#bs-thread .thread-note')].map(n => ({ t: n.textContent, mine: n.classList.contains('thread-mine'), html: n.innerHTML })))
  check('three notes rendered, in order', n3.length === 3 && n3[0].t === 'catchup one' && n3[1].t === 'catchup two' && n3[2].t === 'live <b>three</b>', n3.map(n => n.t))
  check('note body is escaped (no <b> element)', !n3[2].html.includes('<b>'))

  // 4. type + send
  await page.fill('#bs-thread .thread-input', 'hello thread')
  const en = await page.evaluate(() => document.querySelector('#bs-thread .thread-send-btn').disabled)
  check('Send enables once there is text', en === false)
  await page.click('#bs-thread .thread-send-btn')
  await page.waitForTimeout(200)
  const s4 = await page.evaluate(() => { const w = window.__ws.find(x => /\/NBA\/mock-nba-1$/.test(x.url)); const sec = document.querySelector('#bs-thread')
    return { sent: w.sent.map(s => JSON.parse(s)).filter(m => m.type === 'thread_note').map(m => m.body), inputVal: sec.querySelector('.thread-input').value, btn: sec.querySelector('.thread-send-btn').textContent, dis: sec.querySelector('.thread-send-btn').disabled } })
  check('socket got exactly one thread_note "hello thread"', JSON.stringify(s4.sent) === '["hello thread"]', s4.sent)
  check('input cleared, button is the rate-cap countdown and disabled', s4.inputVal === '' && /^\d+s$/.test(s4.btn) && s4.dis, s4)

  // 5. own live note echoed back is styled as mine; the DOM is rebuilt on re-open but notes + draft survive
  const myTok = await page.evaluate(() => localStorage.getItem('field_thread_token_v1'))
  await page.evaluate((tok) => { const w = window.__ws.find(x => /\/NBA\/mock-nba-1$/.test(x.url)); w.__msg({ type: 'thread_note', body: 'hello thread', token: tok }) }, myTok)
  await page.waitForTimeout(150)
  const mine = await page.evaluate(() => [...document.querySelectorAll('#bs-thread .thread-note')].map(n => n.classList.contains('thread-mine')))
  check('own echoed note is styled thread-mine (and only it)', mine.length === 4 && mine[3] === true && !mine[0] && !mine[1] && !mine[2], mine)
  await page.fill('#bs-thread .thread-input', 'unsent draft')
  // rebuild the sheet while it is open, the way a real tap does (card body -> openBottomSheet on the same game)
  const before = await page.evaluate(() => { const i = document.querySelector('#bs-thread .thread-input'); i.focus(); i.setSelectionRange(3, 3); return { stamp: (window.__stamp = Math.random()), sec: !!document.querySelector('#bs-thread') } })
  await page.evaluate(() => { document.querySelector('#bs-thread').__orig = true; document.querySelector('.game-card[data-gameid="mock-nba-1"]').click() })
  await page.waitForTimeout(500)
  const r5 = await page.evaluate(() => { const sec = document.querySelector('#bs-thread'); if (!sec) return { sec: false, curr: window._currentBottomSheetGameId }
    const a = document.activeElement
    return { sec: true, rebuilt: !sec.__orig, n: sec.querySelectorAll('.thread-note').length, draft: sec.querySelector('.thread-input').value, focus: a === sec.querySelector('.thread-input'), caret: sec.querySelector('.thread-input').selectionStart, btnText: sec.querySelector('.thread-send-btn').textContent } })
  console.log('rebuild probe:', JSON.stringify(r5))
  check('the sheet was really rebuilt (new #bs-thread node) with 4 notes, draft, focus and caret kept, countdown running', r5.sec && r5.rebuilt && r5.n === 4 && r5.draft === 'unsent draft' && r5.focus && r5.caret === 3 && /^\d+s$/.test(r5.btnText), r5)
  await page.evaluate(() => { const w = window.__ws.find(x => /\/NBA\/mock-nba-1$/.test(x.url)); w.__msg({ type: 'thread_note', body: 'after rebuild', token: 'qqq' }) })
  await page.waitForTimeout(150)
  const r5b = await page.evaluate(() => [...document.querySelectorAll('#bs-thread .thread-note')].map(n => n.textContent))
  check('a note arriving after the rebuild lands in the rebuilt section', r5b.length === 5 && r5b[4] === 'after rebuild', r5b)

  // 6. Send with a >280-char value is refused; the rate cap blocks a second send
  const r6 = await page.evaluate(() => { const sec = document.querySelector('#bs-thread'); const w = window.__ws.find(x => /\/NBA\/mock-nba-1$/.test(x.url)); const before = w.sent.length
    sec.querySelector('.thread-input').value = 'second'; window._threadSend('mock-nba-1'); return { grew: w.sent.length - before } })
  check('second send within 30 s is refused by the client cap', r6.grew === 0, r6)

  // 7. the card Thread button while the sheet is open on this game closes it
  await page.evaluate(() => document.querySelector('.game-card[data-gameid="mock-nba-1"] .thread-btn').click())
  await page.waitForTimeout(500)
  const r7 = await page.evaluate(() => ({ curr: window._currentBottomSheetGameId, open: document.getElementById('bs-overlay')?.classList.contains('open') }))
  check('Thread button again closes the sheet', !r7.curr && !r7.open, r7)
  const ws7 = await page.evaluate(() => window.__ws.map(w => [w.url.replace(/^wss?:\/\/[^/]+/, ''), w.readyState]))
  check('closing the sheet closed the thread socket (NBA room) and left the poll sockets (lowercase) alone', ws7.filter(x => /\/NBA\//.test(x[0])).every(x => x[1] === 3) && ws7.filter(x => /\/nba\//.test(x[0])).every(x => x[1] !== 3), ws7)

  // 8. reopen: notes survive a close/open, draft too
  await page.click(SEL + ' .thread-btn'); await page.waitForTimeout(500)
  const r8 = await page.evaluate(() => { const sec = document.querySelector('#bs-thread'); return { n: sec?.querySelectorAll('.thread-note').length, draft: sec?.querySelector('.thread-input').value } })
  check('reopened sheet shows the 5 notes and the unsent draft', r8.n === 5 && r8.draft === 'unsent draft', r8)
  await page.screenshot({ path: OUT + '-3-sheet-notes.png' })

  // 9. thread ends: the card loses its Thread button; the next poll's sync removes only the thread section
  await page.evaluate(() => { document.querySelector('.game-card[data-gameid="mock-nba-1"] .thread-btn').remove() })
  let gone = false
  for (let i = 0; i < 45 && !gone; i++) { await page.waitForTimeout(1000); gone = await page.evaluate(() => !document.querySelector('#bs-thread')) }
  const r9 = await page.evaluate(() => ({ sheetStill: !!document.querySelector('#bottom-sheet .bs-section'), curr: window._currentBottomSheetGameId }))
  check('after the card loses its Thread button a poll removes the thread section, the sheet stays', gone && r9.sheetStill && r9.curr === 'mock-nba-1', { gone, ...r9 })


  // ===================== phase 2: review findings, on a fresh page =====================
  await page.reload({ waitUntil: 'domcontentloaded' })
  ok = false
  for (let i = 0; i < 40 && !ok; i++) { await page.waitForTimeout(1000); ok = await page.evaluate(() => !!document.querySelector('.game-card[data-gameid="mock-nba-1"]')).catch(() => false) }
  await page.waitForTimeout(2500)
  const wsList = () => page.evaluate(() => window.__ws.map(w => [w.url.replace(/^wss?:\/\/[^/]+/, ''), w.readyState]))
  const lastWs = (id, fn) => page.evaluate(([id, fnBody]) => { const a = window.__ws.filter(x => new RegExp('/NBA/' + id + '$').test(x.url)); const w = a[a.length - 1]; return new Function('w', fnBody)(w) }, [id, fn])
  const clickThreadBtn = () => page.evaluate(sel => document.querySelector(sel).click(), SEL + ' .thread-btn')
  const forceClose = () => page.evaluate(() => window.closeBottomSheet())
  const tapCard = id => page.evaluate(id => document.querySelector('.game-card[data-gameid="' + id + '"]').click(), id)
  const active = () => page.evaluate(() => { const a = document.activeElement; const sh = document.getElementById('bottom-sheet')
    return { tag: a?.tagName, cls: a?.className || '', text: (a?.textContent || '').trim().slice(0, 20), inSheet: !!sh && sh.contains(a), inThread: !!a?.closest?.('#bs-thread'), disabled: !!a?.disabled } })

  // 2a. open from a card tap (not the Thread button), empty draft: focus lands on an enabled control in the sheet, not on the disabled Send
  await tapCard('mock-nba-1'); await page.waitForTimeout(700)
  const a2 = await active()
  check('review #2: a plain sheet open puts focus on an enabled control inside the sheet, not the thread', a2.inSheet && !a2.inThread && !a2.disabled, a2)
  // 2b. Escape closes the sheet (it only can if focus is inside) and focus leaves it
  await page.keyboard.press('Escape'); await page.waitForTimeout(300)
  const b2 = await page.evaluate(() => ({ curr: window._currentBottomSheetGameId, open: document.getElementById('bottom-sheet').classList.contains('open') }))
  check('review #2: Escape closes the sheet after a plain open', !b2.curr && !b2.open, b2)
  const b2f = await active()
  const b2still = b2.open; if (b2still) await forceClose()
  check('review #4: after Escape no element inside the closed sheet holds focus', !b2f.inSheet, b2f)
  const wb = await wsList()
  check('review #5: Escape released the thread socket', wb.filter(x => /\/NBA\//.test(x[0])).every(x => x[1] === 3) && wb.filter(x => /\/nba\//.test(x[0])).every(x => x[1] !== 3), wb)

  // 2c. Thread button, type a half note with no cap running, rebuild from a card tap: focus stays in the input, a typed space does not send
  await clickThreadBtn(); await page.waitForTimeout(700)
  await lastWs('mock-nba-1', 'w.__open()')
  await page.keyboard.type('hel')
  await tapCard('mock-nba-1'); await page.waitForTimeout(700)
  const c2 = await active()
  check('review #3: after a rebuild while typing, 400 ms past the focus timer, focus is still the thread input', c2.inThread && /thread-input/.test(c2.cls), c2)
  await page.keyboard.type(' world'); await page.waitForTimeout(150)
  const c2b = await page.evaluate(() => ({ val: document.querySelector('#bs-thread .thread-input').value, sent: window.__ws.flatMap(w => w.sent.map(x => JSON.parse(x))).filter(m => m.type === 'thread_note').map(m => m.body) }))
  check('review #3: typing continues into the input ("hel world") and nothing was sent', c2b.val === 'hel world' && c2b.sent.length === 0, c2b)

  // 2d. close with focus in the input, then open the other game: its input must not inherit focus; the first game's socket is released
  await page.keyboard.press('Escape'); await page.waitForTimeout(300)
  const d2f = await active()
  if ((await page.evaluate(() => window._currentBottomSheetGameId))) await forceClose()
  check('review #4: closing from inside the thread input leaves no focus in the closed sheet', !d2f.inSheet, d2f)
  await tapCard('mock-nba-2'); await page.waitForTimeout(700)
  const d2 = await page.evaluate(() => { const sec = document.querySelector('#bs-thread'); const a = document.activeElement
    return { gameid: sec?.dataset.gameid, inputFocused: a === sec?.querySelector('.thread-input'), active: a?.tagName + '.' + (a?.className || '') } })
  check('review #4: the other game\'s sheet does not inherit focus into its thread input', d2.gameid === 'mock-nba-2' && !d2.inputFocused, d2)
  const wd = await wsList()
  const nba1 = wd.filter(x => /\/NBA\/mock-nba-1$/.test(x[0])), nba2 = wd.filter(x => /\/NBA\/mock-nba-2$/.test(x[0]))
  check('review #5: game 1 thread sockets are all closed, game 2 has one open or connecting', nba1.length >= 1 && nba1.every(x => x[1] === 3) && nba2.length === 1 && nba2[0][1] !== 3, { nba1, nba2 })
  await page.keyboard.press('Escape'); await page.waitForTimeout(300); await forceClose()

  // 2d2. direct: Thread button focuses the input; Escape from the input leaves no focus behind; the next game's sheet does not inherit it
  await clickThreadBtn(); await page.waitForTimeout(700)
  const f1 = await active()
  check('the Thread button leaves the cursor in the thread input', f1.inThread && /thread-input/.test(f1.cls), f1)
  await page.keyboard.press('Escape'); await page.waitForTimeout(300)
  const f2 = await active()
  check('review #4: Escape from the thread input leaves no focus inside the closed sheet', !f2.inSheet, f2)
  if ((await page.evaluate(() => window._currentBottomSheetGameId))) await forceClose()
  await tapCard('mock-nba-2'); await page.waitForTimeout(700)
  const f3 = await page.evaluate(() => { const sec = document.querySelector('#bs-thread'); return { gameid: sec?.dataset.gameid, inputFocused: document.activeElement === sec?.querySelector('.thread-input') } })
  check('review #4: opening the other game next does not put focus in its thread input', f3.gameid === 'mock-nba-2' && !f3.inputFocused, f3)
  await forceClose()

  // 2e. touch: reading older notes must not drag the sheet; the handle still dismisses it
  await clickThreadBtn(); await page.waitForTimeout(700)
  await lastWs('mock-nba-1', 'w.__open()')
  await lastWs('mock-nba-1', 'w.__msg({ type: "thread_catchup", notes: Array.from({ length: 30 }, (_, i) => ({ body: "older note " + i, token: "t" + i })) })')
  await page.waitForTimeout(1000)
  const geo = await page.evaluate(() => { const l = document.querySelector('#bs-thread .thread-notes'); const r = l.getBoundingClientRect(); const h = document.getElementById('bs-handle').getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + 40, hx: h.x + h.width / 2, hy: h.y + h.height / 2, top: l.scrollTop, max: l.scrollHeight - l.clientHeight } })
  check('the note list overflows and sits scrolled to the newest note', geo.max > 100 && geo.top >= geo.max - 2, geo)
  const cdp = await ctx.newCDPSession(page)
  const swipe = async (x, y, dy, steps = 15) => { const send = (type, yy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy }] })
    await send('touchStart', y); for (let i = 1; i <= steps; i++) { await send('touchMove', y + dy * i / steps); await page.waitForTimeout(16) } await send('touchEnd', y + dy) }
  const snap = () => page.evaluate(() => { const l = document.querySelector('#bs-thread .thread-notes'); return { sec: !!document.querySelector('#bs-thread'), top: l ? l.scrollTop : -1, curr: window._currentBottomSheetGameId, btn: !!document.querySelector('.game-card[data-gameid="mock-nba-1"] .thread-btn'), content: document.getElementById('bs-content').innerText.slice(0, 60).replace(/\s+/g, ' ') } })
  console.log('snap before', JSON.stringify(await snap()))
  if (process.env.NOSWIPE) { for (let k = 0; k < 25; k++) { await page.waitForTimeout(1000); const sn = await snap(); console.log('idle', k + 1, 's', sn.sec, sn.btn); if (!sn.btn) break } await browser.close(); srv.close(); process.exit(0) }
  await swipe(geo.x, geo.y, 120)
  const ptr = await page.evaluate(() => { const i = document.getElementById('ptr-indicator'); return { text: i && i.textContent, opacity: i && i.style.opacity } })
  check('review #1b: the swipe inside the sheet did not trigger pull-to-refresh (indicator stays idle)', ptr.text === '↓' && (ptr.opacity === '' || ptr.opacity === '0'), ptr)
  for (const w of [0, 100, 300]) { await page.waitForTimeout(w); console.log('snap +', w, JSON.stringify(await snap())) }
  await page.waitForTimeout(300)
  const e2 = await page.evaluate(() => { const l = document.querySelector('#bs-thread .thread-notes'); return { sec: !!l, top: l ? l.scrollTop : -1, curr: window._currentBottomSheetGameId, tf: getComputedStyle(document.getElementById('bottom-sheet')).transform, open: document.getElementById('bottom-sheet').classList.contains('open') } })
  check('review #1: a finger-down swipe inside the note list scrolls older notes and does not drag or close the sheet', e2.sec && e2.top < geo.top - 20 && e2.curr === 'mock-nba-1' && (e2.tf === 'none' || /matrix\(1, 0, 0, 1, 0, 0\)/.test(e2.tf)), { before: geo.top, after: e2.top, ...e2 })
  await swipe(geo.hx, geo.hy, 220)
  await page.waitForTimeout(700)
  const e3 = await page.evaluate(() => ({ curr: window._currentBottomSheetGameId }))
  check('a swipe down from the sheet handle still dismisses the sheet', !e3.curr, e3)

  // 10. no page errors
  check('no uncaught page errors', errs.length === 0, errs)
  console.log(`\n${results.every(Boolean) ? 'PASS' : 'FAIL'}  ${results.filter(Boolean).length}/${results.length} checks, 1 viewport (${VW}px), 1 game, fake WebSocket, relay mocked`)
  await browser.close(); srv.close()
  process.exit(results.every(Boolean) ? 0 : 1)
})()
