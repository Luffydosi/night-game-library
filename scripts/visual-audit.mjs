import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const PORT = 8789;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const PERSIST_DIR = '.wrangler/audit-state';
const EVIDENCE_DIR = path.join(ROOT, 'docs/evidence');
const SCREENSHOTS_DIR = path.join(EVIDENCE_DIR, 'screenshots');
const METRICS_PATH = path.join(EVIDENCE_DIR, 'visual-metrics.json');
const REPORT_PATH = path.join(EVIDENCE_DIR, 'visual-audit-report.md');

const VIEWPORTS = [
  { name: '320x568', width: 320, height: 568, isPhoneLandscape: false },
  { name: '390x844', width: 390, height: 844, isPhoneLandscape: false },
  { name: '844x390', width: 844, height: 390, isPhoneLandscape: true },
  { name: '768x1024', width: 768, height: 1024, isPhoneLandscape: false },
  { name: '1440x900', width: 1440, height: 900, isPhoneLandscape: false },
];

const LIVE_FPS_ENGINES = new Set(['live', 'physics']);

function resolveChromiumExecutable() {
  try {
    const defaultPath = chromium.executablePath();
    if (defaultPath && fs.existsSync(defaultPath)) return undefined;
  } catch {
    // fallback
  }
  const cacheRoot =
    process.env.PLAYWRIGHT_BROWSERS_PATH ||
    path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright');
  if (!fs.existsSync(cacheRoot)) return undefined;
  const entries = fs
    .readdirSync(cacheRoot)
    .filter((d) => d.startsWith('chromium_headless_shell-'))
    .sort()
    .reverse();
  for (const dir of entries) {
    const candidates = [
      path.join(cacheRoot, dir, 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell'),
      path.join(cacheRoot, dir, 'chrome-headless-shell-mac-x64', 'chrome-headless-shell'),
      path.join(cacheRoot, dir, 'chrome-headless-shell-linux', 'chrome-headless-shell'),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return undefined;
}

function parseArgs() {
  const args = process.argv.slice(2);
  let slugs = null;
  let offset = 0;
  let limit = Infinity;
  let skipAuthLobby = false;
  for (const arg of args) {
    if (arg.startsWith('--slugs=')) {
      slugs = arg
        .slice('--slugs='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg.startsWith('--offset=')) {
      offset = Number(arg.slice('--offset='.length)) || 0;
    } else if (arg.startsWith('--limit=')) {
      limit = Number(arg.slice('--limit='.length)) || Infinity;
    } else if (arg === '--skip-auth-lobby') {
      skipAuthLobby = true;
    }
  }
  return { slugs, offset, limit, skipAuthLobby };
}

function loadCatalogFromRegistry() {
  const src = fs.readFileSync(path.join(ROOT, 'packages/games/src/registry.ts'), 'utf8');
  const games = [];
  const blockRe =
    /\{\s*slug:\s*'([^']+)'[\s\S]*?name:\s*(['"])((?:\\.|(?!\2).)+)\2[\s\S]*?engine:\s*'([^']+)'[\s\S]*?\}/g;
  let m;
  while ((m = blockRe.exec(src)) !== null) {
    games.push({ slug: m[1], name: m[3], engine: m[4] });
  }
  return games;
}

function freePort(port) {
  const res = spawnSync('lsof', ['-ti', `:${port}`], { encoding: 'utf8' });
  const pids = (res.stdout || '').trim().split(/\s+/).filter(Boolean);
  for (const pid of pids) {
    try {
      process.kill(Number(pid), 'SIGKILL');
    } catch {
      // ignore
    }
  }
}

async function startWranglerServer() {
  freePort(PORT);
  fs.rmSync(path.join(ROOT, PERSIST_DIR), { recursive: true, force: true });
  const mig = spawnSync(
    'pnpm',
    ['exec', 'wrangler', 'd1', 'migrations', 'apply', 'ngl-db', '--local', '--persist-to', PERSIST_DIR, '--force'],
    { cwd: ROOT, stdio: 'pipe', encoding: 'utf8' }
  );
  if (mig.status !== 0) {
    throw new Error(`D1 migration failed: ${mig.stderr || mig.stdout}`);
  }

  const child = spawn(
    'pnpm',
    [
      'exec',
      'wrangler',
      'dev',
      '--local',
      '--persist-to',
      PERSIST_DIR,
      '--port',
      String(PORT),
      '--ip',
      '127.0.0.1',
      '--show-interactive-dev-session=false',
    ],
    { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] }
  );
  // Continuously drain stdio so Wrangler never blocks on a full 64 KiB pipe buffer
  let serverLogTail = '';
  const appendLog = (chunk) => {
    serverLogTail = (serverLogTail + chunk.toString('utf8')).slice(-4000);
  };
  child.stdout?.on('data', appendLog);
  child.stderr?.on('data', appendLog);

  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`${BASE_URL}/api/health`);
      if (r.ok) return child;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  child.kill('SIGKILL');
  throw new Error(`Timed out waiting for Wrangler dev server\n${serverLogTail}`);
}

async function auditOneViewport(page, vp, screenKind, outFile) {
  await page.setViewportSize({ width: vp.width, height: vp.height });
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      })
  );
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  await page.screenshot({ path: outFile });

  return page.evaluate(
    ({ screen, isPhoneLandscape, vh, vw }) => {
      const innerWidth = window.innerWidth;
      const innerHeight = window.innerHeight;
      const scrollWidth = document.documentElement.scrollWidth;
      const bodyScrollWidth = document.body.scrollWidth;
      const isVisible = (el) => {
        const st = window.getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      const toRect = (el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
      };

      const issues = [];
      if (scrollWidth > innerWidth + 1) {
        issues.push(`doc-h-overflow(${scrollWidth}>${innerWidth})`);
      }
      if (bodyScrollWidth > innerWidth + 1) {
        issues.push(`body-h-overflow(${bodyScrollWidth}>${innerWidth})`);
      }

      for (const sel of ['.card', '.gs-board', '.gs-topbar', '.gs-actions', '.svg-board-wrap svg']) {
        for (const el of document.querySelectorAll(sel)) {
          if (!isVisible(el)) continue;
          const r = el.getBoundingClientRect();
          if (r.left < -1.5 || r.right > innerWidth + 1.5) {
            issues.push(`h-clip(${sel}:${Math.round(r.left)}..${Math.round(r.right)}/${innerWidth})`);
          }
          if (screen === 'game-shell' && (sel === '.gs-board' || sel === '.svg-board-wrap svg')) {
            if (r.top < -1.5 || r.bottom > innerHeight + 1.5) {
              issues.push(`v-clip(${sel}:${Math.round(r.top)}..${Math.round(r.bottom)}/${innerHeight})`);
            }
          }
        }
      }

      const undersized = [];
      const smallTileButtons = [];
      for (const el of document.querySelectorAll('button, [role="button"], a.btn, select')) {
        if (!isVisible(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 43.5 || r.height < 43.5) {
          const lbl = (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 28);
          const detail = `${lbl}(${Math.round(r.width)}x${Math.round(r.height)})`;
          if (el.classList.contains('board-tile-btn')) {
            smallTileButtons.push(detail);
          } else {
            undersized.push(detail);
          }
        }
      }
      if (undersized.length > 0) {
        issues.push(`undersized-btn(${undersized.slice(0, 4).join(',')})`);
      }

      // Check overlapping sibling buttons inside .gs-topbar / .gs-actions / .gs-board
      for (const scopeSel of ['.gs-topbar', '.gs-actions', '.wrap-controls']) {
        const scope = document.querySelector(scopeSel);
        if (!scope) continue;
        const btns = Array.from(scope.querySelectorAll('button')).filter(isVisible).map(toRect);
        for (let i = 0; i < btns.length; i++) {
          for (let j = i + 1; j < btns.length; j++) {
            const a = btns[i];
            const b = btns[j];
            const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (ox > 2 && oy > 2) {
              issues.push(`btn-overlap(${scopeSel})`);
              break;
            }
          }
        }
      }

      if (screen === 'game-shell') {
        const board = document.querySelector('.gs-board');
        const svg = document.querySelector('.svg-board-wrap svg');
        const rail = document.querySelector('.gs-landscape-rail');
        const chatbar = document.querySelector('.gs-chatbar');
        const desktopChat = document.querySelector('.gs-desktop-chat');
        const br = board ? toRect(board) : null;
        if (!br || br.width < 120 || br.height < 100) {
          issues.push(`tiny-board(${br ? `${Math.round(br.width)}x${Math.round(br.height)}` : 'null'})`);
        }
        if (svg && br) {
          const sr = toRect(svg);
          if (sr.width < 20 || sr.height < 20) {
            issues.push(`tiny-svg(${Math.round(sr.width)}x${Math.round(sr.height)})`);
          }
          if (sr.right > br.right + 1.5 || sr.bottom > br.bottom + 1.5) {
            issues.push(`svg-exceeds-board(${Math.round(sr.bottom)}>${Math.round(br.bottom)})`);
          }
        }
        if (isPhoneLandscape) {
          if (!rail || window.getComputedStyle(rail).display !== 'flex') issues.push('missing-landscape-rail');
          if (desktopChat && window.getComputedStyle(desktopChat).display !== 'none') issues.push('desktop-chat-shown-landscape');
          if (!chatbar || window.getComputedStyle(chatbar).display === 'none') issues.push('missing-landscape-chatbar');
          if (br && br.height < vh * 0.72) issues.push(`squished-landscape-board(${Math.round(br.height)}<${Math.round(vh * 0.72)})`);
        }
      }

      return {
        vw,
        vh,
        issues,
        smallTileButtonsCount: smallTileButtons.length,
      };
    },
    { screen: screenKind, isPhoneLandscape: vp.isPhoneLandscape, vh: vp.height, vw: vp.width }
  );
}

async function measureRafFps(page, durationMs = 450) {
  return page.evaluate((dur) => {
    return new Promise((resolve) => {
      const deltas = [];
      let last = performance.now();
      const start = last;
      function step(now) {
        deltas.push(now - last);
        last = now;
        if (now - start >= dur) {
          const elapsed = now - start;
          const avgFps = elapsed > 0 ? Math.round((deltas.length * 1000) / elapsed) : 0;
          const maxDelta = deltas.length > 0 ? Math.max(...deltas) : 0;
          const minFps = maxDelta > 0 ? Math.round(1000 / maxDelta) : avgFps;
          resolve({ avgFps, minFps, maxFrameMs: Math.round(maxDelta), frames: deltas.length });
          return;
        }
        requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }, durationMs);
}

async function setupRoom5(browser) {
  const accounts = [
    { username: 'alice', displayName: 'Alice', passphrase: 'alpha bravo charlie delta' },
    { username: 'bob', displayName: 'Bob', passphrase: 'echo foxtrot golf hotel' },
    { username: 'charlie', displayName: 'Charlie', passphrase: 'india juliet kilo lima' },
    { username: 'dana', displayName: 'Dana', passphrase: 'mike november oscar papa' },
    { username: 'eli', displayName: 'Eli', passphrase: 'quebec romeo sierra tango' },
  ];
  const sessions = [];
  const ctx0 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const r0 = await ctx0.request.post(`${BASE_URL}/api/auth/setup`, { data: accounts[0] });
  if (!r0.ok()) throw new Error(`setup alice failed: ${r0.status()}`);
  const p0 = await ctx0.newPage();
  await p0.goto(BASE_URL);
  await p0.waitForLoadState('networkidle');
  sessions.push({ ctx: ctx0, page: p0, name: 'Alice' });

  for (let i = 1; i < 5; i++) {
    const inv = await ctx0.request.post(`${BASE_URL}/api/invites`);
    if (!inv.ok()) throw new Error(`invite failed: ${inv.status()}`);
    const { inviteCode } = await inv.json();
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const reg = await ctx.request.post(`${BASE_URL}/api/auth/register`, {
      data: { ...accounts[i], inviteCode },
    });
    if (!reg.ok()) throw new Error(`register ${accounts[i].username} failed: ${reg.status()}`);
    const page = await ctx.newPage();
    await page.goto(BASE_URL);
    await page.waitForLoadState('networkidle');
    sessions.push({ ctx, page, name: accounts[i].displayName });
  }
  await p0.getByText('Room (5/5 online)').waitFor({ timeout: 10_000 });
  return sessions;
}

async function ensureAllReadyAndFindHost(pages) {
  for (const p of pages) {
    const readyBtn = p.getByRole('button', { name: /tap ready/i }).first();
    if ((await readyBtn.count()) > 0 && (await readyBtn.isEnabled().catch(() => false))) {
      await readyBtn.click().catch(() => {});
    }
  }
  for (let attempt = 0; attempt < 20; attempt++) {
    for (const p of pages) {
      const betaBtn = p.getByRole('button', { name: /show beta|beta shown/i }).first();
      if ((await betaBtn.count()) > 0) {
        if ((await betaBtn.getAttribute('aria-pressed')) !== 'true') {
          await betaBtn.click().catch(() => {});
        }
      }
      const anyEnabledCard = p.locator('button[data-game-slug]:not([disabled])').first();
      if ((await anyEnabledCard.count()) > 0) {
        return p;
      }
    }
    await pages[0].waitForTimeout(100);
  }
  throw new Error('Could not find active Host page with enabled game cards');
}

async function quitAndReturnAllToLobby(pages) {
  const actor = pages[0];
  const quitBtn = actor.getByRole('button', { name: 'Quit' }).first();
  if ((await quitBtn.count()) > 0 && (await quitBtn.isVisible().catch(() => false))) {
    await quitBtn.click({ timeout: 10_000 });
    await actor.getByRole('button', { name: 'Confirm Quit' }).click({ timeout: 10_000 });
  }
  await Promise.all(
    pages.map(async (p, idx) => {
      try {
        const backBtn = p.getByRole('button', { name: 'Back to Lobby' }).first();
        await backBtn.waitFor({ state: 'visible', timeout: 15_000 });
        await backBtn.click({ timeout: 10_000 });
        await p.getByRole('heading', { name: 'Game Library' }).waitFor({ state: 'visible', timeout: 15_000 });
      } catch (err) {
        throw new Error(`returnToLobby failed on page[${idx}]: ${err.message}`);
      }
    })
  );
}

async function main() {
  const { slugs: onlySlugs, offset, limit, skipAuthLobby } = parseArgs();
  const catalog = loadCatalogFromRegistry();
  const filteredCatalog = onlySlugs
    ? catalog.filter((g) => onlySlugs.includes(g.slug))
    : catalog.slice(offset, offset + limit);

  console.log(`Visual Audit: ${filteredCatalog.length} game(s) x 5 viewports`);
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

  let existingMetrics = { generatedAt: new Date().toISOString(), screens: {}, games: {} };
  if (onlySlugs && fs.existsSync(METRICS_PATH)) {
    try {
      existingMetrics = JSON.parse(fs.readFileSync(METRICS_PATH, 'utf8'));
    } catch {
      // start fresh
    }
  }

    const server = await startWranglerServer();
  const executablePath = resolveChromiumExecutable();
  const browser = await chromium.launch({ headless: true, executablePath });

  try {
    const sessions = await setupRoom5(browser);
    const pages = sessions.map((s) => s.page);
    const p0 = pages[0];

    const runtimeErrors = [];
    p0.on('pageerror', (err) => runtimeErrors.push(`pageerror: ${err.message}`));
    p0.on('console', (msg) => {
      if (msg.type() === 'error') runtimeErrors.push(`console.error: ${msg.text()}`);
    });

    if (!skipAuthLobby && !onlySlugs) {
      // Audit Auth Screen
      const authCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const authPage = await authCtx.newPage();
      await authPage.goto(BASE_URL);
      await authPage.waitForLoadState('networkidle');
      const authViewports = [];
      for (const vp of VIEWPORTS) {
        authViewports.push(await auditOneViewport(authPage, vp, 'auth', path.join(SCREENSHOTS_DIR, '_auth', `${vp.name}.png`)));
      }
      await authCtx.close();
      existingMetrics.screens.auth = authViewports;
      console.log(`[auth] 5 viewports -> ${authViewports.flatMap((v) => v.issues).join(' | ') || 'PASS'}`);

      // Audit Lobby Screen (with Beta shown)
      await ensureAllReadyAndFindHost(pages);
      const lobbyViewports = [];
      for (const vp of VIEWPORTS) {
        lobbyViewports.push(await auditOneViewport(p0, vp, 'lobby', path.join(SCREENSHOTS_DIR, '_lobby', `${vp.name}.png`)));
      }
      await p0.setViewportSize({ width: 390, height: 844 });
      existingMetrics.screens.lobby = lobbyViewports;
      console.log(`[lobby] 5 viewports -> ${lobbyViewports.flatMap((v) => v.issues).join(' | ') || 'PASS'}`);
    }

    for (let idx = 0; idx < filteredCatalog.length; idx++) {
      const g = filteredCatalog[idx];
      const errsBefore = runtimeErrors.length;
      try {
        const host = await ensureAllReadyAndFindHost(pages);
        const cardBtn = host.locator(`button[data-game-slug="${g.slug}"]`).first();
        await cardBtn.scrollIntoViewIfNeeded();
        await cardBtn.click({ timeout: 10_000 });

        const startBtn = host.getByRole('button', { name: new RegExp(`^Start ${g.slug}$`, 'i') }).first();
        await startBtn.waitFor({ state: 'visible', timeout: 8000 });

        const tStart = Date.now();
        await startBtn.click({ timeout: 10_000 });
        await p0.getByTestId('game-shell').waitFor({ state: 'visible', timeout: 15_000 });
        await p0.locator('.gs-board').waitFor({ state: 'visible', timeout: 15_000 });
        await p0.waitForTimeout(80);
        const loadMs = Date.now() - tStart;

        let fps = null;
        if (LIVE_FPS_ENGINES.has(g.engine)) {
          fps = await measureRafFps(p0, 420);
        }

        const vpResults = [];
        for (const vp of VIEWPORTS) {
          const res = await auditOneViewport(
            p0,
            vp,
            'game-shell',
            path.join(SCREENSHOTS_DIR, g.slug, `${vp.name}.png`)
          );
          vpResults.push(res);
        }
        await p0.setViewportSize({ width: 390, height: 844 });

        const newErrs = runtimeErrors.slice(errsBefore);
        const allIssues = vpResults.flatMap((r) => r.issues.map((i) => `${r.vw}x${r.vh}:${i}`));
        const maxTileCount = Math.max(0, ...vpResults.map((r) => r.smallTileButtonsCount));

        existingMetrics.games[g.slug] = {
          name: g.name,
          engine: g.engine,
          loadMs,
          fps,
          errors: newErrs,
          issues: allIssues,
          smallTileButtonsMax: maxTileCount,
          pass: allIssues.length === 0 && newErrs.length === 0,
        };

        const flag = allIssues.length === 0 && newErrs.length === 0 ? 'PASS' : `ISSUE(${allIssues.join(' | ')})`;
        console.log(`[${idx + 1}/${filteredCatalog.length}] ${g.slug} (${g.engine}) load=${loadMs}ms${fps ? ` fps=${fps.avgFps}` : ''} -> ${flag}`);

        await quitAndReturnAllToLobby(pages);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        existingMetrics.games[g.slug] = {
          name: g.name,
          engine: g.engine,
          loadMs: -1,
          fps: null,
          errors: [msg],
          issues: ['harness-error'],
          smallTileButtonsMax: 0,
          pass: false,
        };
        console.log(`[${idx + 1}/${filteredCatalog.length}] ${g.slug} (${g.engine}) -> HARNESS_ERROR: ${msg}`);
        await p0.setViewportSize({ width: 390, height: 844 }).catch(() => {});
        await quitAndReturnAllToLobby(pages).catch(() => {});
      }
      if ((idx + 1) % 10 === 0 || idx === filteredCatalog.length - 1) {
        fs.writeFileSync(METRICS_PATH, JSON.stringify(existingMetrics, null, 2));
      }
    }

    existingMetrics.generatedAt = new Date().toISOString();
    fs.writeFileSync(METRICS_PATH, JSON.stringify(existingMetrics, null, 2));

    // Write concise Markdown report
    const gameEntries = Object.entries(existingMetrics.games);
    const passedCount = gameEntries.filter(([, v]) => v.pass).length;
    const failedEntries = gameEntries.filter(([, v]) => !v.pass);
    const lines = [
      '# Night Game Library — 117×5 Visual & Performance Audit Report',
      '',
      `**Generated:** ${existingMetrics.generatedAt}`,
      `**Viewports Tested Per Screen/Game:** \`320x568\`, \`390x844\`, \`844x390\` (compact phone-landscape rail), \`768x1024\`, \`1440x900\``,
      `**Total Games Audited:** ${gameEntries.length} (**DOM/Zero-Clip Pass:** ${passedCount}, **Issues Flagged:** ${failedEntries.length})`,
      '',
      '## 1. Flagged DOM / Layout / Runtime Issues',
      '',
    ];
    if (failedEntries.length === 0) {
      lines.push('- Zero DOM overflow, SVG clipping, overlap, undersized standard buttons, or console/runtime errors across all audited viewports.');
    } else {
      for (const [slug, m] of failedEntries) {
        lines.push(`- **\`${slug}\`**: issues=[${m.issues.join(', ')}] errors=[${m.errors.join(', ')}]`);
      }
    }
    lines.push('', '## 2. Per-Game Load Time, Live FPS & Visual Check Summary', '', '| Slug | Engine | Load (ms) | Live FPS (avg/min) | Grid `<44px` tiles | Issues |', '| --- | --- | --- | --- | --- | --- |');
    for (const [slug, m] of gameEntries) {
      const fpsText = m.fps ? `${m.fps.avgFps} / ${m.fps.minFps}` : 'n/a (turn)';
      lines.push(`| \`${slug}\` | \`${m.engine}\` | ${m.loadMs} | ${fpsText} | ${m.smallTileButtonsMax} | ${m.issues.length === 0 && m.errors.length === 0 ? 'none' : m.issues.concat(m.errors).join('; ')} |`);
    }
    fs.writeFileSync(REPORT_PATH, lines.join('\n') + '\n');

    await Promise.race([
      Promise.all(sessions.map((s) => s.ctx.close().catch(() => {}))),
      new Promise((r) => setTimeout(r, 3000)),
    ]);
  } finally {
    await Promise.race([
      browser.close().catch(() => {}),
      new Promise((r) => setTimeout(r, 3000)),
    ]);
    try {
      server.kill('SIGKILL');
    } catch {
      // ignore
    }
    freePort(PORT);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
