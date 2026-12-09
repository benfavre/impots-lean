#!/usr/bin/env python3
"""
Automated Headless Chrome CDP E2E Regression Suite for impots.dev.

Usage:
  python3 scripts/e2e_check.py https://impots.dev [screenshot_dir]

Verifies across key routes:
  - Zero console.error & zero uncaught JS exceptions
  - Zero visible 'NaN' or 'undefined' text in document.body.innerText
  - Custom range slider --range-pct CSS custom property sync
  - Mega-menu open & .mega-spot-cta hover contrast (non-white background + white text)
  - Lazy-loaded JSON hydration on /preuves/ and /graphe/
  - Desktop (1440x900), Dark Mode, and Mobile (390x844) screenshot capture
"""

import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request

ROUTES = [
    {"path": "/", "name": "home", "checkMega": True, "expectSlider": False},
    {"path": "/declaration-2042/", "name": "declaration-2042", "expectSlider": False},
    {"path": "/retraite/", "name": "retraite", "expectSlider": True},
    {"path": "/expatriation/", "name": "expatriation", "expectSlider": True},
    {"path": "/diagnostic/", "name": "diagnostic", "expectSlider": True},
    {"path": "/preuves/", "name": "preuves", "expectLazyText": "462"},
    {"path": "/graphe/", "name": "graphe", "expectLazyText": "CGI Art. 197"},
    {"path": "/reforme/", "name": "reforme", "expectSlider": True},
]

BUN_CDP_SCRIPT = r"""
const [baseUrl, wsUrl, outDir, routesJson] = process.argv.slice(2);
const routes = JSON.parse(routesJson);

const ws = new WebSocket(wsUrl);
let seq = 1;
const pending = new Map();
const consoleErrors = [];
const pageExceptions = [];

ws.onmessage = (ev) => {
  const msg = JSON.parse(String(ev.data));
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
    else resolve(msg.result);
    return;
  }
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
    const txt = (msg.params.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
    consoleErrors.push(txt);
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params?.exceptionDetails;
    pageExceptions.push(d?.exception?.description || d?.text || 'Unknown exception');
  }
};

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = seq++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
  mobile: false,
});

const results = [];
let failed = false;

for (const r of routes) {
  consoleErrors.length = 0;
  pageExceptions.length = 0;
  const url = baseUrl.replace(/\/$/, '') + r.path;

  await send('Page.navigate', { url });
  await sleep(2200);

  const evalRes = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `(() => {
      const text = document.body ? document.body.innerText : '';
      const hasNaN = /\\bNaN\\b/.test(text);
      const hasUndef = /\\bundefined\\b/.test(text);
      const sliders = Array.from(document.querySelectorAll('input[type="range"]'));
      const slidersSynced = sliders.filter((s) => s.style.getPropertyValue('--range-pct').endsWith('%')).length;
      const invisibleActiveBtns = Array.from(document.querySelectorAll('button.active, button.is-active'))
        .filter((b) => {
          const st = getComputedStyle(b);
          return st.color === 'rgb(255, 255, 255)' && (st.backgroundColor === 'rgba(0, 0, 0, 0)' || st.backgroundColor === 'rgb(255, 255, 255)');
        }).length;
      const h1 = document.querySelector('h1')?.innerText?.trim() || '';
      return { title: document.title, h1, hasNaN, hasUndef, invisibleActiveBtns, sliderCount: sliders.length, slidersSynced, textLen: text.length, bodySnippet: text.slice(0, 4000) };
    })()`,
  });

  const info = evalRes.result.value;
  const issues = [];

  if (consoleErrors.length > 0) issues.push(`console.error: ${consoleErrors.join(' | ')}`);
  if (pageExceptions.length > 0) issues.push(`exceptions: ${pageExceptions.join(' | ')}`);
  if (info.hasNaN) issues.push('Found visible NaN in page text');
  if (info.hasUndef) issues.push('Found visible undefined in page text');
  if (info.invisibleActiveBtns > 0) issues.push(`Found ${info.invisibleActiveBtns} active button(s) with white text on transparent/white background`);
  if (r.expectSlider && (info.sliderCount === 0 || info.slidersSynced === 0)) {
    issues.push(`Expected synced sliders, got ${info.slidersSynced}/${info.sliderCount}`);
  }
  if (r.expectLazyText && !info.bodySnippet.includes(r.expectLazyText)) {
    issues.push(`Missing expected lazy-loaded text "${r.expectLazyText}"`);
  }

  // Mega-menu open & CTA contrast check on homepage
  if (r.checkMega) {
    const megaCheck = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const trigger = document.querySelector('.nav-dropdown > button.nav-drop-trigger');
        if (!trigger) return { ok: false, reason: 'No mega trigger found' };
        trigger.click();
        const menu = trigger.parentElement?.querySelector('.mega-menu');
        const cta = menu?.querySelector('.mega-spot-cta');
        if (!cta) return { ok: false, reason: 'No .mega-spot-cta found' };
        const style = getComputedStyle(cta);
        const bg = style.backgroundColor;
        const fg = style.color;
        return { ok: bg !== fg && bg !== 'rgb(255, 255, 255)' && bg !== 'rgba(0, 0, 0, 0)', bg, fg };
      })()`,
    });
    const mc = megaCheck.result.value;
    if (!mc.ok) issues.push(`Mega-menu CTA check failed: ${JSON.stringify(mc)}`);
  }

  // Capture desktop screenshot for new routes
  if (outDir && ['declaration-2042', 'retraite', 'expatriation', 'diagnostic'].includes(r.name)) {
    if (r.name === 'expatriation') {
      await send('Runtime.evaluate', { expression: `document.getElementById('ranker')?.scrollIntoView({ behavior: 'instant' })` });
      await sleep(300);
    }
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    await Bun.write(`${outDir}/${r.name}-desktop.png`, Buffer.from(shot.data, 'base64'));
  }

  if (issues.length > 0) failed = true;
  results.push({ path: r.path, ok: issues.length === 0, sliders: `${info.slidersSynced}/${info.sliderCount}`, issues });
}

// Dark mode + Mobile check on /retraite/ and /diagnostic/
if (outDir) {
  await send('Page.navigate', { url: baseUrl.replace(/\/$/, '') + '/retraite/' });
  await sleep(1500);
  await send('Runtime.evaluate', { expression: `document.documentElement.setAttribute('data-theme', 'dark')` });
  await sleep(300);
  const darkShot = await send('Page.captureScreenshot', { format: 'png' });
  await Bun.write(`${outDir}/retraite-dark.png`, Buffer.from(darkShot.data, 'base64'));

  await send('Runtime.evaluate', { expression: `document.documentElement.setAttribute('data-theme', 'light')` });
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true,
  });
  await send('Page.navigate', { url: baseUrl.replace(/\/$/, '') + '/diagnostic/' });
  await sleep(1500);
  const mobShot = await send('Page.captureScreenshot', { format: 'png' });
  await Bun.write(`${outDir}/diagnostic-mobile.png`, Buffer.from(mobShot.data, 'base64'));
}

ws.close();
console.log(JSON.stringify({ ok: !failed, results }, null, 2));
process.exit(failed ? 1 : 0);
"""


def find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def find_chrome() -> str:
    for candidate in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser"):
        path = shutil.which(candidate)
        if path:
            return path
    raise RuntimeError("No Chrome/Chromium binary found in PATH")


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/e2e_check.py <base_url> [screenshot_dir]", file=sys.stderr)
        return 2

    base_url = sys.argv[1]
    out_dir = sys.argv[2] if len(sys.argv) >= 3 else ""
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)

    chrome_bin = find_chrome()
    port = find_free_port()
    user_data_dir = tempfile.mkdtemp(prefix="impots-e2e-")

    chrome_proc = subprocess.Popen(
        [
            chrome_bin,
            "--headless=new",
            "--no-sandbox",
            "--disable-gpu",
            "--disable-dev-shm-usage",
            f"--remote-debugging-port={port}",
            f"--user-data-dir={user_data_dir}",
            "about:blank",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    try:
        ws_url = None
        for _ in range(40):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{port}/json", timeout=1) as resp:
                    targets = json.loads(resp.read().decode("utf-8"))
                    page = next((t for t in targets if t.get("type") == "page" and t.get("webSocketDebuggerUrl")), None)
                    if page:
                        ws_url = page["webSocketDebuggerUrl"]
                        break
            except Exception:
                time.sleep(0.25)

        if not ws_url:
            raise RuntimeError("Timed out waiting for Chrome DevTools WebSocket")

        with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False) as tf:
            tf.write(BUN_CDP_SCRIPT)
            script_path = tf.name

        try:
            proc = subprocess.run(
                ["bun", script_path, base_url, ws_url, out_dir, json.dumps(ROUTES)],
                capture_output=True,
                text=True,
                timeout=120,
            )
            print(proc.stdout)
            if proc.stderr:
                print(proc.stderr, file=sys.stderr)
            return proc.returncode
        finally:
            os.unlink(script_path)
    finally:
        chrome_proc.terminate()
        try:
            chrome_proc.wait(timeout=5)
        except Exception:
            chrome_proc.kill()
        shutil.rmtree(user_data_dir, ignore_errors=True)


if __name__ == "__main__":
    raise SystemExit(main())
