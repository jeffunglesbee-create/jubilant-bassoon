// live-card-pill-harness-2026-12-03.cjs
//
// Drives the REAL client (a scratch copy built with scripts/build-bundle.mjs) against a mocked relay and
// checks what the live NBA card shows after commit B ("one canonical score/clock block"):
//   - the top-right pill holds score + period (+ clock in its own aria-hidden span),
//   - .score-wrap no longer repeats the score row (.score-block) but keeps the status line,
//   - the card's drama line does not repeat the period and clock (it is built once at render time, so it would be a frozen copy),
//   - a clock-only tick neither flashes the pill nor replaces the wrap (the dirty check still works),
//   - a score change flashes the pill (the wrap no longer carries that signal),
//   - overtime reads "OT", not "Q5",
//   - 2026-12-15 (owner: "go with your recommendation on the other sports"): the same for NHL ("P2", overtime "OT", not "P4")
//     and NFL ("Q4", overtime "OT", not "Q5"), each driven live -> clock tick -> score change -> overtime -> final,
//   - 2026-12-15 soccer (CC-CMD 2026-12-15, owner: "go with Claude's best recommendations"): home–away, the half and the minute, HT / ET / PEN, a stale half-time flag, the collapsed wrap, and the final pill in the wrap's order,
//   - control: a final NBA card.
//
// Run:  node outbox/live-card-pill-harness-2026-12-03.cjs <built-root> [screenshot-prefix]
//       VW=390 for phone width. Needs Playwright (page.clock) and a built copy of the repo.
//
// Coverage (Rule 91), printed by the run itself: the number of checks, the viewport, the games driven
// (NBA, NHL and NFL cards each through live, clock tick, score change, overtime and final; 1 live soccer control), and that the relay is mocked.
const http = require('http'), fs = require('fs'), path = require('path')
const { chromium } = require('playwright')
const ROOT = process.argv[2], SHOT = process.argv[3] || ''
const VW = Number(process.env.VW || 1440)
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' }
const srv = http.createServer((req, res) => {
  let p = req.url.split('?')[0]; if (p === '/') p = '/index.html'
  const f = path.join(ROOT, p)
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return }
  res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f))
}).listen(0, '127.0.0.1')

let ran = 0, failed = 0
// polls: how many times each mocked sport feed has been served so far. A failure prints it, so a row that read the PREVIOUS frame
// (one run in thirteen did, 2026-12-15, row 4 at 390 px: the poll after the frame change had not landed inside the fixed 2.5 s wait)
// shows whether the poll was served or not, instead of leaving the cause to be guessed.
const polls = {}
const check = (label, ok, detail) => { ran++; if (!ok) failed++; console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : '  ' + JSON.stringify(detail) + '  polls=' + JSON.stringify(polls)}`) }

// mutable relay state
const S = { nba: { hs: 3, as: 2, clock: '11:13', period: 1, label: 'Q1', state: 'live' },
            nhl: { hs: 1, as: 0, clock: '12:30', period: 2, label: 'P2', state: 'live' },
            nfl: { hs: 17, as: 20, clock: '7:42', period: 4, label: 'Q4', state: 'live' },
            cfb: { hs: 17, as: 20, clock: '7:42', period: 4, label: 'Q4', state: 'live' },
            epl: { hs: 2, as: 1, clock: "63'", period: 2, label: "63'", state: 'live', sit: null } }
// The relay's soccer situation (adaptESPNWCSoccer: elapsed, isStoppage, isHalftime, isShootout, ...). Half time is ONLY a flag here: the real
// half-time body of 2026-11-11 (field-laboratory outbox/live-capture-efltrophy-2026-11-11-1954Z.json) has state "live", clock "45'+3'", periodNum 1,
// periodLabel "45'" and situation.isHalftime true, and no half-time word anywhere.
const sit = (elapsed, o = {}) => ({ elapsed, isStoppage: false, isHalftime: false, isShootout: false, manAdvantage: null, homeSOT: 0, awaySOT: 0, hasStats: false, ...o })
S.epl.sit = sit(63)
const LEAGUE = { nba: 'NBA', nhl: 'NHL', nfl: 'NFL', cfb: 'NCAAF', epl: 'Premier League' }
const game = (id, sport, home, away, g) => ({ id, sport, league: LEAGUE[sport], state: g.state, start: new Date(Date.now() - 30 * 60e3).toISOString(),
  home: { name: home, score: g.hs }, away: { name: away, score: g.as }, clock: g.clock, periodNum: g.period, periodLabel: g.label,
  linescores: { home: [g.hs], away: [g.as] }, ...(g.sit !== undefined ? { situation: g.sit } : {}) })

;(async () => {
  await new Promise(r => srv.once('listening', r))
  const base = `http://127.0.0.1:${srv.address().port}/`
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: VW, height: 1000 } })
  await ctx.route(u => !u.href.startsWith(base), async route => {
    const url = route.request().url()
    const pm = url.match(/\/v2\/games\?sport=(nba|nhl|nfl|cfb|epl)/); if (pm) polls[pm[1]] = (polls[pm[1]] || 0) + 1
    const json = body => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) })
    if (/\/v2\/games\?sport=nba/.test(url)) return json({ games: [game('mock-nba-1', 'nba', 'Detroit Pistons', 'Memphis Grizzlies', S.nba)] })
    if (/\/v2\/games\?sport=nhl/.test(url)) return json({ games: [game('mock-nhl-1', 'nhl', 'Boston Bruins', 'Toronto Maple Leafs', S.nhl)] })
    if (/\/v2\/games\?sport=nfl/.test(url)) return json({ games: [game('mock-nfl-1', 'nfl', 'Buffalo Bills', 'Kansas City Chiefs', S.nfl)] })
    if (/\/v2\/games\?sport=cfb/.test(url)) return json({ games: [game('mock-cfb-1', 'cfb', 'Ohio State Buckeyes', 'Michigan Wolverines', S.cfb)] })
    if (/\/v2\/games\?sport=epl/.test(url)) return json({ games: [game('mock-epl-1', 'epl', 'Arsenal', 'Chelsea', S.epl)] })
    return route.abort('failed')
  })
  const page = await ctx.newPage()
  await page.clock.install({ time: new Date() })
  await page.goto(base + '?wpt', { waitUntil: 'domcontentloaded', timeout: 30000 })
  const card = '.game-card[data-gameid="mock-nba-1"]', nhl = '.game-card[data-gameid="mock-nhl-1"]',
    nfl = '.game-card[data-gameid="mock-nfl-1"]', cfb = '.game-card[data-gameid="mock-cfb-1"]', epl = '.game-card[data-gameid="mock-epl-1"]'
  let ok = false
  const allLive = [card, nhl, nfl, cfb, epl]
  for (let i = 0; i < 40 && !ok; i++) { await page.waitForTimeout(1000); ok = await page.evaluate(sels => sels.every(sel => !!document.querySelector(sel + ' .game-time.live-t')), allLive).catch(() => false) }
  await page.waitForTimeout(2000)

  const read = sel => page.evaluate(sel => {
    const c = document.querySelector(sel); if (!c) return null
    const gt = c.querySelector('.game-time'), clk = gt && gt.querySelector('.gt-clock'), w = c.querySelector('.score-wrap')
    return { pill: gt ? [...gt.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() : null,
      clock: clk ? clk.textContent : null, clockHidden: clk ? clk.getAttribute('aria-hidden') : null, clockCount: gt ? gt.querySelectorAll('.gt-clock').length : 0,
      flash: !!(gt && gt.classList.contains('score-flash')), liveT: !!(gt && gt.classList.contains('live-t')),
      drama: (() => { const d = c.querySelector('.card-drama-line'); return d ? d.textContent.trim() : null })(),
      wrap: !!w, scoreBlock: !!(w && w.querySelector('.score-block')), scoreHome: !!(w && w.querySelector('.score-home')), scorePeriod: !!(w && w.querySelector('.score-period')), periodText: w && w.querySelector('.score-period') ? w.querySelector('.score-period').textContent.replace(/\s+/g, ' ').trim() : null,
      scoreHomeText: w && w.querySelector('.score-home') ? w.querySelector('.score-home').textContent.trim() : null,
      wrapH: w ? Math.round(w.getBoundingClientRect().height) : null, cardH: Math.round(c.getBoundingClientRect().height),
      scoreFinal: !!(w && w.querySelector('.score-final')), status: w && w.querySelector('.score-status') ? w.querySelector('.score-status').textContent : null,
      cls: c.className }
  }, sel)
  const tick = async () => { await page.clock.runFor(31000); await page.waitForTimeout(2500) }
  const mark = sel => page.evaluate(sel => { const c = document.querySelector(sel); c.querySelector('.score-wrap').__mark = 'same'; c.querySelector('.game-time').classList.remove('score-flash') }, sel)
  const wrapSame = sel => page.evaluate(sel => document.querySelector(sel + ' .score-wrap').__mark === 'same', sel)

  console.log(`live-card-pill-harness-2026-12-03 (${VW}px, real client, relay mocked)`)

  // 1. first live state: Q1 11:13, Pistons 3 - Grizzlies 2
  const a = await read(card)
  if (SHOT) await (await page.$(card)).screenshot({ path: `${SHOT}-1-live.png` })
  check('1 live NBA card exists and is live (espn-live, pill live-t)', !!a && /espn-live/.test(a.cls) && a.liveT, a)
  check('1 the pill reads away–home and the period: "2–3 Q1"', a && a.pill === '2–3 Q1', a)
  check('1 the clock is one .gt-clock span, "11:13", aria-hidden="true"', a && a.clockCount === 1 && a.clock === '11:13' && a.clockHidden === 'true', a)
  check('1 .score-wrap keeps the status line ("Pistons lead Grizzlies")', a && a.status === 'Pistons lead Grizzlies', a)
  check('1 .score-wrap no longer holds the score row, the score or the period/clock label', a && a.wrap && !a.scoreBlock && !a.scoreHome && !a.scorePeriod, a)

  check('1 the card\'s drama line (built at render time, never refreshed by a poll) holds no second copy of the period or clock',
    a && (a.drama === null || !/\bQ\d\b|\bOT\b|\b\d{1,2}:\d{2}\b/.test(a.drama)), a)

  // 2. clock-only tick
  await mark(card); S.nba.clock = '10:40'; await tick()
  const b = await read(card)
  check('2 a clock-only tick updates the clock span to "10:40"', b && b.clock === '10:40' && b.clockCount === 1, b)
  check('2 ... leaves the pill text unchanged ("2–3 Q1")', b && b.pill === '2–3 Q1', b)
  check('2 ... does NOT flash the pill (the flash key has no clock)', b && b.flash === false, b)
  check('2 ... does NOT replace .score-wrap (dirty check still skips the rebuild)', await wrapSame(card), b)

  // 3. score change, same leader
  await mark(card); S.nba.hs = 5; S.nba.clock = '9:05'; await tick()
  const c = await read(card)
  check('3 a score change updates the pill to "2–5 Q1" and the clock to "9:05"', c && c.pill === '2–5 Q1' && c.clock === '9:05', c)
  check('3 ... flashes the pill (the wrap no longer carries the signal)', c && c.flash === true, c)
  check('3 ... status line still names the leader', c && c.status === 'Pistons lead Grizzlies', c)

  // 4. overtime
  await mark(card); S.nba.period = 5; S.nba.label = 'OT'; S.nba.clock = '4:30'; S.nba.as = 5; await tick()
  const d = await read(card)
  if (SHOT) await (await page.$(card)).screenshot({ path: `${SHOT}-2-ot.png` })
  check('4 overtime reads "5–5 OT" (not "Q5"), clock "4:30", tied status', d && d.pill === '5–5 OT' && d.clock === '4:30' && /^Tied at 5/.test(d.status || ''), d)

  // 5 and 6. NHL and NFL: the same one-block treatment as NBA, driven live -> clock tick -> score change -> overtime -> final.
  // `spec` carries what differs per sport: the mock state, the selector, and the expected text at each step.
  const OTRX = /\bQ\d\b|\bP\d\b|\bOT\b|\b\d{1,2}:\d{2}\b/
  const group = async (n, name, sel, st, spec) => {
    const a = await read(sel)
    check(`${n}.1 ${name} live card exists and is live (espn-live, pill live-t)`, !!a && /espn-live/.test(a.cls) && a.liveT, a)
    check(`${n}.1 the pill reads away–home and the period: "${spec.pill0}"`, a && a.pill === spec.pill0, a)
    check(`${n}.1 the clock is one .gt-clock span, "${spec.clock0}", aria-hidden="true"`, a && a.clockCount === 1 && a.clock === spec.clock0 && a.clockHidden === 'true', a)
    check(`${n}.1 .score-wrap keeps the status line ("${spec.status0}") and drops the score row, the score and the period/clock label`, a && a.wrap && a.status === spec.status0 && !a.scoreBlock && !a.scoreHome && !a.scorePeriod, a)
    check(`${n}.1 the drama line holds no second copy of the period or clock`, a && (a.drama === null || !OTRX.test(a.drama)), a)
    await mark(sel); st.clock = spec.clock1; await tick()
    const b = await read(sel)
    check(`${n}.2 a clock-only tick updates the clock to "${spec.clock1}", leaves the pill "${spec.pill0}", does not flash, does not replace .score-wrap`,
      b && b.clock === spec.clock1 && b.pill === spec.pill0 && b.flash === false && await wrapSame(sel), b)
    await mark(sel); spec.score(st); st.clock = spec.clock2; await tick()
    const c = await read(sel)
    check(`${n}.3 a score change updates the pill to "${spec.pill2}" and the clock to "${spec.clock2}", and flashes the pill`, c && c.pill === spec.pill2 && c.clock === spec.clock2 && c.flash === true, c)
    check(`${n}.3 ... the status line still names the leader ("${spec.status2}")`, c && c.status === spec.status2, c)
    await mark(sel); spec.ot(st); await tick()
    const d = await read(sel)
    check(`${n}.4 overtime reads "${spec.pillOT}" (not "${spec.pillOTbad}"), clock "${spec.clockOT}", tied status`, d && d.pill === spec.pillOT && d.clock === spec.clockOT && /^Tied at /.test(d.status || ''), d)
    check(`${n}.4 ... the drama line still holds no period or clock (it printed "${spec.dramaBad}" before this change)`, d && (d.drama === null || !OTRX.test(d.drama)), d)
    spec.fin(st); await tick()
    const f2 = await read(sel)
    check(`${n}.5 ${name} final: wrap score row + Final label are back, no .gt-clock in the pill`, f2 && f2.scoreBlock && f2.scoreFinal && f2.clockCount === 0, f2)
  }
  await group('5', 'NHL', nhl, S.nhl, {
    pill0: '0–1 P2', clock0: '12:30', status0: 'Bruins lead Leafs', clock1: '11:50', clock2: '10:15', pill2: '0–2 P2', status2: 'Bruins lead Leafs',
    score: st => { st.hs = 2 }, ot: st => { st.as = 2; st.period = 4; st.label = 'OT'; st.clock = '3:05' },
    pillOT: '2–2 OT', pillOTbad: '2–2 P4', clockOT: '3:05', dramaBad: 'P4 3:05',
    fin: st => { st.state = 'final'; st.hs = 3; st.clock = ''; st.label = 'F/OT' } })
  await group('6', 'NFL', nfl, S.nfl, {
    pill0: '20–17 Q4', clock0: '7:42', status0: 'Chiefs lead Bills', clock1: '6:58', clock2: '5:20', pill2: '23–17 Q4', status2: 'Chiefs lead Bills',
    score: st => { st.as = 23 }, ot: st => { st.hs = 23; st.period = 5; st.label = 'Q5'; st.clock = '4:11' },
    pillOT: '23–23 OT', pillOTbad: '23–23 Q5', clockOT: '4:11', dramaBad: 'Q5 4:11',
    fin: st => { st.state = 'final'; st.hs = 26; st.clock = '0:00'; st.label = 'Final' } })

  // 6c. college football: classifySport's isNFL is true for any label holding "football" (and not "afl"), and the relay serves
  // cfb through the same adapter as nfl (adaptESPNFootball), so the pill owns the score there too. Its own row group (BUILD rule:
  // a sport added needs its own rows), same shape as the NFL one.
  await group('6c', 'CFB', cfb, S.cfb, {
    pill0: '20–17 Q4', clock0: '7:42', status0: 'Wolverines lead Buckeyes', clock1: '6:58', clock2: '5:20', pill2: '23–17 Q4', status2: 'Wolverines lead Buckeyes',
    score: st => { st.as = 23 }, ot: st => { st.hs = 23; st.period = 5; st.label = 'Q5'; st.clock = '4:11' },
    pillOT: '23–23 OT', pillOTbad: '23–23 Q5', clockOT: '4:11', dramaBad: 'Q5 4:11',
    fin: st => { st.state = 'final'; st.hs = 26; st.clock = '0:00'; st.label = 'Final' } })

  // 7. soccer (docs/CC-CMD-2026-12-15-live-card-one-block-held-sports.md, owner "go with Claude's best recommendations" on Q1-Q4): home–away on the
  // pill, the half (not the "'" prefix), the minute in the aria-hidden clock span, HT from the relay's situation.isHalftime only while periodNum is 1,
  // ET for periodNum 3, PEN for periodNum 5 (no minute for HT or PEN), the wrap's score row and period label gone, the empty wrap collapsed,
  // and the final pill in the wrap's own home–away order. Driven live -> clock tick -> score change -> half time -> a half-time flag that outlived the
  // break -> stoppage -> extra time -> shootout -> final. Frames are shaped by adaptESPNWCSoccer and the real half-time body of 2026-11-11, not captured live.
  const SRX = /\b[12]H\b|\bHT\b|\bET\b|\bPEN\b|\d+'/
  const E = S.epl
  const sset = (o) => Object.assign(E, o)
  const e1 = await read(epl)
  if (SHOT) await (await page.$(epl)).screenshot({ path: `${SHOT}-7-soccer-live.png` })
  check('7.1 live soccer card exists and is live (espn-live, pill live-t)', !!e1 && /espn-live/.test(e1.cls) && e1.liveT, e1)
  check('7.1 the pill reads HOME–away and the half: "2–1 2H" (Arsenal 2, Chelsea 1; it read "1–2 \'2" before)', e1 && e1.pill === '2–1 2H', e1)
  check('7.1 the minute is one .gt-clock span, "63\'", aria-hidden="true"', e1 && e1.clockCount === 1 && e1.clock === "63'" && e1.clockHidden === 'true', e1)
  check('7.1 .score-wrap drops the score row, the score and the period label, and has no status line', e1 && e1.wrap && !e1.scoreBlock && !e1.scoreHome && !e1.scorePeriod && e1.status === null, e1)
  // PM-26-C2 reserves grid-row 3 at minmax(1.5rem,auto) on every live and final card (CLS guard), so an EMPTY wrap is
  // stretched to that 24 px floor and cannot measure less. The check is therefore "no taller than the reservation";
  // before the change the score row made it 25 px at 1440 and 28 px at 390.
  check('7.1 the empty .score-wrap is no taller than the PM-26-C2 row reservation (<= 24.5 px; 25 / 28 px with the score row)', e1 && e1.wrapH !== null && e1.wrapH <= 24.5, e1)
  check('7.1 the drama line holds no second copy of the half or the minute', e1 && (e1.drama === null || !SRX.test(e1.drama)), e1)
  await mark(epl); sset({ clock: "64'", label: "64'", sit: sit(64) }); await tick()
  const e2 = await read(epl)
  check('7.2 a clock-only tick updates the minute to "64\'", leaves the pill "2–1 2H", does not flash, does not replace .score-wrap',
    e2 && e2.clock === "64'" && e2.pill === '2–1 2H' && e2.flash === false && await wrapSame(epl), e2)
  await mark(epl); sset({ as: 2, clock: "71'", label: "71'", sit: sit(71) }); await tick()
  const e3 = await read(epl)
  check('7.3 a score change updates the pill to "2–2 2H" and the minute to "71\'", and flashes the pill', e3 && e3.pill === '2–2 2H' && e3.clock === "71'" && e3.flash === true, e3)
  sset({ period: 1, clock: "45'+3'", label: "45'", sit: sit(45, { isStoppage: true, isHalftime: true }) }); await tick()
  const e4 = await read(epl)
  if (SHOT) await (await page.$(epl)).screenshot({ path: `${SHOT}-7-soccer-ht.png` })
  check('7.4 half time (the relay flag, periodNum 1, clock "45\'+3\'") reads "2–2 HT" with no minute span', e4 && e4.pill === '2–2 HT' && e4.clockCount === 0, e4)
  check('7.4 ... and the drama line holds no half or minute', e4 && (e4.drama === null || !SRX.test(e4.drama)), e4)
  sset({ period: 2, clock: "50'", label: "50'", sit: sit(50, { isHalftime: true }) }); await tick()
  const e5 = await read(epl)
  check('7.5 a half-time flag that outlived the break (periodNum 2) does NOT read HT: "2–2 2H", minute "50\'"', e5 && e5.pill === '2–2 2H' && e5.clock === "50'", e5)
  sset({ period: 2, clock: "90'+4'", label: "94'", sit: sit(94, { isStoppage: true }) }); await tick()
  const e6 = await read(epl)
  check('7.6 stoppage time reads "2–2 2H" with the minute "90\'+4\'"', e6 && e6.pill === '2–2 2H' && e6.clock === "90'+4'", e6)
  sset({ period: 3, clock: "105'", label: "105'", sit: sit(105) }); await tick()
  const e7 = await read(epl)
  check('7.7 extra time (periodNum 3) reads "2–2 ET" with the minute "105\'" (the wrap read "2H 105\'" before)', e7 && e7.pill === '2–2 ET' && e7.clock === "105'", e7)
  sset({ period: 5, clock: "120'", label: "120'", sit: sit(120, { isShootout: true }) }); await tick()
  const e8 = await read(epl)
  check('7.8 a shootout (periodNum 5) reads "2–2 PEN" with no minute span (the last minute played is not a clock)', e8 && e8.pill === '2–2 PEN' && e8.clockCount === 0, e8)
  sset({ state: 'final', hs: 3, period: 0, clock: "90'", label: '', sit: null }); await tick()
  const e9 = await read(epl)
  check('7.9 final: the pill reads "3–2 F" (home–away, the wrap\'s own order), no minute span', e9 && e9.pill === '3–2 F' && e9.clockCount === 0, e9)
  check('7.9 ... the wrap keeps its score row and Final label, and its first number is the pill\'s first number ("3")', e9 && e9.scoreBlock && e9.scoreFinal && e9.scoreHomeText === '3', e9)

  // 8. control: NBA final puts the wrap score row back and drops the clock
  S.nba.state = 'final'; S.nba.hs = 6; S.nba.as = 5; S.nba.clock = '0:00'; S.nba.label = 'Final'; await tick()
  const f = await read(card)
  check('8 control — NBA final: wrap score row + Final label are back, no .gt-clock in the pill', f && f.scoreBlock && f.scoreFinal && f.clockCount === 0, f)

  console.log(`\n${failed === 0 ? 'PASS' : 'FAIL'}  ${ran - failed}/${ran} checks. Coverage: ${ran} checks, 1 viewport (${VW}px), NBA, NHL, NFL and CFB cards each driven through 5 states (live, clock tick, score change, overtime, final) + 1 live Premier League card driven through live, clock tick, score change, half time, a stale half-time flag, stoppage, extra time, shootout and final (rows 7.1-7.9) + an NBA final control, relay mocked with frames shaped like the relay adapters' output (no live game existed to capture), page clock fast-forwarded 31 s per poll; not the live relay.`)
  await browser.close(); srv.close()
  process.exit(failed === 0 ? 0 : 1)
})()
