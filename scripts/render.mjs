import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import puppeteer from 'puppeteer';
import { TOTAL_FRAMES, TOTAL_DURATION, FPS as TIMELINE_FPS } from '../public/timeline.js';

const WIDTH = Number(process.env.WIDTH || 1080);
const HEIGHT = Number(process.env.HEIGHT || 1920);
const FPS = Number(process.env.FPS || TIMELINE_FPS);
const SHOW_CAPTIONS = process.env.SHOW_CAPTIONS !== 'false';
const CAPTION_LANG = process.env.CAPTION_LANG === 'tl' ? 'tl' : 'en';
const INCLUDE_SFX = process.env.INCLUDE_SFX !== 'false';
const VERSION_TAG = process.env.VERSION_TAG || 'v2';
const START_FRAME = Number(process.env.START_FRAME || 0);
const END_FRAME = process.env.END_FRAME ? Number(process.env.END_FRAME) : null;
const CHUNK_MODE = process.env.CHUNK_MODE === '1';

const ROOT = path.resolve('.');
const OUT_DIR = path.join(ROOT, 'output');
fs.mkdirSync(OUT_DIR, { recursive: true });
const OUT_MP4 = process.env.OUT_MP4 ? path.resolve(process.env.OUT_MP4) : path.join(OUT_DIR, `roy-sullivan-${VERSION_TAG}.mp4`);
const VOICE_PATH = path.join(ROOT, 'assets', 'voiceover.mp3');
const SFX_PATH = path.join(OUT_DIR, 'sfx.wav');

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

function buildFfmpegArgs() {
  const hasVoice = !CHUNK_MODE && fs.existsSync(VOICE_PATH);
  const hasSfx = !CHUNK_MODE && INCLUDE_SFX && fs.existsSync(SFX_PATH);

  const args = [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'png',
    '-framerate', String(FPS),
    '-i', 'pipe:0',
  ];

  // Master audio toward -14 LUFS, -2.0 dBTP per animation-skills audio gate!
  if (hasVoice && hasSfx) {
    args.push('-i', VOICE_PATH, '-i', SFX_PATH);
    args.push(
      '-filter_complex',
      '[1:a]loudnorm=I=-14:TP=-2.0:LRA=3[vo];[2:a]volume=0.30[sfx];[vo][sfx]amix=inputs=2:duration=longest:dropout_transition=2[aout]',
      '-map', '0:v',
      '-map', '[aout]'
    );
  } else if (hasVoice) {
    args.push('-i', VOICE_PATH, '-af', 'loudnorm=I=-14:TP=-2.0:LRA=3', '-map', '0:v', '-map', '1:a');
  } else if (hasSfx) {
    args.push('-i', SFX_PATH, '-map', '0:v', '-map', '1:a');
  }

  args.push(
    '-c:v', 'libx264',
    '-preset', CHUNK_MODE ? 'fast' : 'medium',
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    '-shortest',
    OUT_MP4
  );

  if (hasVoice || hasSfx) {
    args.splice(args.length - 1, 0, '-c:a', 'aac', '-b:a', '192k');
  }
  return { args, hasVoice, hasSfx };
}

function runQualityGates(mp4Path) {
  console.log('\n=== RUNNING MOTION-CRITIC VIDEO GATES (ffprobe + freezedetect) ===');
  try {
    const probe = execFileSync('ffprobe', [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height,r_frame_rate,nb_frames,duration',
      '-of', 'json',
      mp4Path,
    ], { encoding: 'utf8' });
    console.log('ffprobe video stream:', probe.trim());
  } catch (e) {
    console.warn('ffprobe check skipped/failed:', e.message);
  }

  try {
    const freezeOut = execFileSync('ffmpeg', [
      '-i', mp4Path,
      '-vf', 'freezedetect=n=0.001:d=0.2',
      '-f', 'null',
      '-',
    ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    const hits = (freezeOut.match(/freeze_start/g) || []).length;
    console.log(`freezedetect hits: ${hits} (target: 0)`);
  } catch (err) {
    const stderr = String(err.stderr || '');
    const hits = (stderr.match(/freeze_start/g) || []).length;
    console.log(`freezedetect hits: ${hits} (target: 0)`);
  }
}

async function main() {
  const renderFrames = Math.ceil(TOTAL_DURATION * FPS);
  console.log(`Deterministic Three.js V2 Render: ${WIDTH}x${HEIGHT} @ ${FPS}fps (${renderFrames} frames)`);

  const { server, port } = await startStaticServer();
  const launchOpts = {
    headless: 'new',
    args: [
      '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
      '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist',
      `--window-size=${WIDTH},${HEIGHT}`,
    ],
  };
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    launchOpts.executablePath = process.env.CHROME_PATH;
  }

  const browser = await puppeteer.launch(launchOpts);
  const page = await browser.newPage();
  await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
  page.on('pageerror', (err) => console.error('PAGE ERROR:', err));

  const url = `http://127.0.0.1:${port}/?render=1&captions=${SHOW_CAPTIONS ? 1 : 0}&lang=${CAPTION_LANG}`;
  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => window.SCENE_READY === true, { timeout: 30000 });

  const { args, hasVoice, hasSfx } = buildFfmpegArgs();
  console.log(`Audio -> Voiceover: ${hasVoice ? 'YES' : 'NO'} | SFX: ${hasSfx ? 'YES' : 'NO'}`);

  const ffmpeg = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  const ffmpegDone = new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
    ffmpeg.on('error', reject);
  });

  const started = Date.now();
  const endFrame = END_FRAME === null ? renderFrames : Math.min(END_FRAME, renderFrames);
  for (let i = START_FRAME; i < endFrame; i++) {
    const timelineFrame = Math.min(TOTAL_FRAMES - 1, (i / FPS) * TIMELINE_FPS);
    await page.evaluate((f) => window.seekToFrame(f), timelineFrame);
    const pngBuffer = await page.screenshot({ type: 'png' });
    if (!ffmpeg.stdin.write(pngBuffer)) {
      await new Promise((r) => ffmpeg.stdin.once('drain', r));
    }
    if (i % (FPS * 2) === 0 || i === endFrame - 1) {
      const pct = (((i + 1) / renderFrames) * 100).toFixed(1);
      console.log(`Rendered ${i + 1}/${renderFrames} (${pct}%) - ${((Date.now() - started) / 1000).toFixed(1)}s`);
    }
  }

  ffmpeg.stdin.end();
  await ffmpegDone;
  await browser.close();
  server.close();

  const sizeMb = (fs.statSync(OUT_MP4).size / 1024 / 1024).toFixed(2);
  console.log(`DONE! Saved ${OUT_MP4} (${sizeMb} MB)`);
  if (!CHUNK_MODE) runQualityGates(OUT_MP4);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
