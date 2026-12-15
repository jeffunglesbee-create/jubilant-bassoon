// probe-sports.cjs: what does a live card show TODAY, per sport? Real client (scratch build), relay mocked
// with frames shaped like the relay adapters' live output (adaptNhle / adaptESPNFootball / adaptESPNWCSoccer /
// adaptESPNBasketball, read from field-relay-nba src/index.js at 90c122e). Prints, per card: the top-right pill
// text, the .gt-clock span, and the .score-wrap pieces. Coverage is printed at the end (Rule 91).
const http = require('http'), fs = require('fs'), path = require('path')
const { chromium } = require('playwright')
const ROOT = process.argv[2], VW = Number(process.env.VW || 1440)
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' }
const srv = http.createServer((req, res) => {
  let p = req.url.split('?')[0]; if (p === '/') p = '/index.html'
  const f = path.join(ROOT, p)
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return }
  res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f))
}).listen(0, '127.0.0.1')
const start = () => new Date(Date.now() - 40 * 60e3).toISOString()
const G = (id, sport, league, home, away, hs, as, o) => Object.assign({ id, sport, league, state: 'live', start: start(),
  home: { name: home, abbr: home.slice(0, 3).toUpperCase(), score: hs }, away: { name: away, abbr: away.slice(0, 3).toUpperCase(), score: as },
  venue: 'Mock Ground', linescores: { home: [hs], away: [as] } }, o)
const SPORTS = {
  nba: [G('espn:900001', 'nba', 'NBA', 'Detroit Pistons', 'Memphis Grizzlies', 3, 2, { clock: '11:13', periodNum: 1, periodLabel: 'Q1', situation: null })],
  nhl: [G('nhl:9000002', 'nhl', 'NHL', 'Boston Bruins', 'Toronto Maple Leafs', 1, 0, { clock: '12:30', periodNum: 2, periodLabel: 'P2' }),
        G('nhl:9000003', 'nhl', 'NHL', 'Dallas Stars', 'Colorado Avalanche', 2, 2, { clock: '3:05', periodNum: 4, periodLabel: 'OT' })],
  nfl: [G('espn:900004', 'nfl', 'NFL', 'Buffalo Bills', 'Kansas City Chiefs', 17, 20, { clock: '7:42', periodNum: 4, periodLabel: 'Q4',
          situation: { down: 3, distance: 5, yardLine: 38, possession: 'KC', isRedZone: false, isHalftime: false } }),
        G('espn:900005', 'nfl', 'NFL', 'Green Bay Packers', 'Detroit Lions', 24, 24, { clock: '4:11', periodNum: 5, periodLabel: 'Q5',
          situation: { down: 1, distance: 10, yardLine: 25, possession: 'GB', isRedZone: false, isHalftime: false } }),
        G('espn:900006', 'nfl', 'NFL', 'Miami Dolphins', 'New York Jets', 10, 7, { clock: '0:00', periodNum: 2, periodLabel: 'Q2',
          situation: { down: null, distance: null, yardLine: null, possession: null, isRedZone: false, isHalftime: true } })],
  epl: [G('espn:900007', 'epl', 'Premier League', 'Arsenal', 'Chelsea', 2, 1, { clock: "63'", periodNum: 2, periodLabel: "63'",
          situation: { elapsed: 63, isStoppage: false, isHalftime: false, isShootout: false, manAdvantage: null, homeSOT: 0, awaySOT: 0, hasStats: false } }),
        G('espn:900008', 'epl', 'Premier League', 'Liverpool', 'Everton', 0, 0, { clock: "45'", periodNum: 1, periodLabel: "45'",
          situation: { elapsed: 45, isStoppage: false, isHalftime: true, isShootout: false, manAdvantage: null, homeSOT: 0, awaySOT: 0, hasStats: false } }),
        G('espn:900009', 'epl', 'Premier League', 'Fulham', 'Brentford', 1, 1, { clock: "90'+4'", periodNum: 2, periodLabel: "94'",
          situation: { elapsed: 94, isStoppage: true, isHalftime: false, isShootout: false, manAdvantage: null, homeSOT: 0, awaySOT: 0, hasStats: false } })],
}
;(async () => {
  await new Promise(r => srv.once('listening', r))
  const base = `http://127.0.0.1:${srv.address().port}/`
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: VW, height: 1000 } })
  const hit = {}
  await ctx.route(u => !u.href.startsWith(base), async route => {
    const url = route.request().url(), m = url.match(/\/v2\/games\?sport=([a-z0-9]+)/)
    if (m) { hit[m[1]] = (hit[m[1]] || 0) + 1
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ sport: m[1], games: SPORTS[m[1]] || [] }) }) }
    return route.abort('failed')
  })
  const page = await ctx.newPage()
  await page.clock.install({ time: new Date() })
  await page.goto(base + '?wpt', { waitUntil: 'domcontentloaded', timeout: 30000 })
  for (let i = 0; i < 40; i++) { await page.waitForTimeout(1000); if (await page.evaluate(() => document.querySelectorAll('.game-card .game-time.live-t').length).catch(() => 0) >= 4) break }
  await page.clock.runFor(31000); await page.waitForTimeout(2500)
  const rows = await page.evaluate(() => [...document.querySelectorAll('.game-card[data-gameid]')].map(c => {
    const gt = c.querySelector('.game-time'), clk = gt && gt.querySelector('.gt-clock'), w = c.querySelector('.score-wrap'), t = s => { const e = w && w.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null }
    const d = c.querySelector('.card-drama-line')
    return { id: c.dataset.gameid, pill: gt ? [...gt.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() : null, clock: clk ? clk.textContent : null,
      wrapText: w ? w.textContent.replace(/\s+/g, ' ').trim() : null, scoreBlock: !!(w && w.querySelector('.score-block')), period: t('.score-period'), status: t('.score-status'),
      sit: !!(w && w.querySelector('[class*="sit"],[class*="down"],.nfl-sit,.situation')), drama: d ? d.textContent.replace(/\s+/g, ' ').trim() : null, cls: c.className.replace(/\s+/g, ' ') }
  }))
  for (const r of rows) console.log(JSON.stringify(r))
  console.log(`\nCoverage: ${rows.length} live-card rows read at ${VW}px, relay mocked from adapter source shapes (not live frames; no live game exists today), polls seen per sport: ${JSON.stringify(hit)}`)
  await browser.close(); srv.close()
})()
