// Captures Motion-Critic proof frames & automated telemetry via headless Chromium:
// 1. Mid-frame of all 26 shots (for labeled contact sheet sheet-vN.jpg)
// 2. Three 6-frame consecutive motion strips:
//    - Acting beat: Shot 17 (Roy pours water jug over smoking hair, locked camera, f1134..1159 step 5)
//    - Prop/contact beat: Shot 21 (Roy winds up branch & bonks black bear, f1438..1458 step 4)
//    - Transition beat: Shot 11 -> 12 continuous camera glide into cutaway Ranger Station (f758..778 step 4)
// 3. Full-resolution 1080x1920 frames of Hook (f55) and Ending Payoff (f1776)
// 4. critique-report.json with projected face margins & one-shadow light assertions

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import puppeteer from 'puppeteer';
import { SHOTS, FPS } from '../public/timeline.js';

const PROOF_VERSION = process.env.PROOF_VERSION || 'v1';
const CAPTION_LANG = process.env.CAPTION_LANG === 'tl' ? 'tl' : 'en';
const ROOT = path.resolve('.');
const RAW_DIR = path.join(ROOT, 'output', 'proofs', 'raw');
const OUT_DIR = path.join(ROOT, 'output', 'proofs');
fs.mkdirSync(RAW_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const filePath = cleanUrl.startsWith('/node_modules/')
        ? path.join(ROOT, cleanUrl)
        : path.join(ROOT, 'public', cleanUrl === '/' ? 'index.html' : cleanUrl);
      if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath)) {
        res.writeHead(404); res.end('Not found'); return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

async function captureFrame(page, frame, outFile) {
  const telemetry = await page.evaluate((f) => window.getAuditTelemetry(f), frame);
  await page.screenshot({ path: outFile, type: 'png' });
  return telemetry;
}

async function main() {
  const { server, port } = await startStaticServer();
  const launchOpts = {
    headless: 'new',
    args: [
      '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
      '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist',
    ],
  };
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    launchOpts.executablePath = process.env.CHROME_PATH;
  }

  const browser = await puppeteer.launch(launchOpts);
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error('PAGE ERROR:', e));

  // 1. Reduced proof resolution (432x768) for fast contact sheet & strips (captions stay crisp!)
  await page.setViewport({ width: 432, height: 768, deviceScaleFactor: 1 });
  const url = `http://127.0.0.1:${port}/?render=1&captions=1&lang=${CAPTION_LANG}`;
  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => window.SCENE_READY === true, { timeout: 30000 });

  const manifest = { version: PROOF_VERSION, lang: CAPTION_LANG, shots: [], strips: {}, telemetryIssues: [] };

  console.log(`Capturing mid-frames for all ${SHOTS.length} shots...`);
  for (const s of SHOTS) {
    const midFrame = Math.floor((s.startFrame + s.endFrame) * 0.5);
    const fn = path.join(RAW_DIR, `shot_${String(s.id).padStart(2, '0')}.png`);
    const tel = await captureFrame(page, midFrame, fn);
    manifest.shots.push({
      id: s.id,
      shotType: s.shotType,
      zone: s.zone,
      midFrame,
      timestamp: `${(midFrame / FPS).toFixed(2)}s`,
      file: fn,
      telemetry: tel,
    });
    if (tel.shadowLightCount > 1) {
      manifest.telemetryIssues.push(`P1: Shot ${s.id} has ${tel.shadowLightCount} shadow-casting lights (max 1)`);
    }
    if (tel.minFaceMargin < 0.05) {
      manifest.telemetryIssues.push(`P0/P1: Shot ${s.id} (f${midFrame}) Roy face margin ${(tel.minFaceMargin * 100).toFixed(1)}% (< 5%)`);
    }
  }

  // 2. Three 6-frame horizontal motion strips
  const stripDefs = {
    acting:     [1134, 1139, 1144, 1149, 1154, 1159], // Shot 17: Roy pours water jug on head (locked cam)
    contact:    [1438, 1442, 1446, 1450, 1454, 1458], // Shot 21: Roy grips branch & bonks black bear!
    transition: [758,  762,  766,  770,  774,  778],  // Shot 11 -> 12: Continuous camera glide into Ranger Station
  };
  for (const [name, frames] of Object.entries(stripDefs)) {
    console.log(`Capturing 6-frame motion strip: ${name}...`);
    manifest.strips[name] = [];
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      const fn = path.join(RAW_DIR, `strip_${name}_${i}.png`);
      const tel = await captureFrame(page, f, fn);
      manifest.strips[name].push({ frame: f, timestamp: `${(f / FPS).toFixed(2)}s`, file: fn, telemetry: tel });
    }
  }

  // 3. Full-resolution 1080x1920 proofs of Hook (f55) and Ending Payoff (f1776)
  console.log('Capturing full-res 1080x1920 Hook & Ending stills...');
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => window.SCENE_READY === true, { timeout: 30000 });

  const hookPath = path.join(OUT_DIR, `hook-fullres-${PROOF_VERSION}.png`);
  const endPath = path.join(OUT_DIR, `ending-fullres-${PROOF_VERSION}.png`);
  manifest.hookTelemetry = await captureFrame(page, 55, hookPath);
  manifest.endingTelemetry = await captureFrame(page, 1776, endPath);

  await browser.close();
  server.close();

  const reportPath = path.join(OUT_DIR, `critique-report-${PROOF_VERSION}.json`);
  fs.writeFileSync(reportPath, JSON.stringify(manifest, null, 2));
  console.log(`Saved telemetry manifest: ${reportPath}`);

  // 4. Compose labeled contact sheet & motion strips via Python PIL (per motion-critic rule!)
  execFileSync('python3', [path.join(ROOT, 'scripts', 'compose-proofs.py'), reportPath, OUT_DIR], {
    stdio: 'inherit',
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
