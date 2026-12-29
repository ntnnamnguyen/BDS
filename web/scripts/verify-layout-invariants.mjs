#!/usr/bin/env node
/**
 * Playwright headless layout invariants gate (`pnpm layout:check`).
 *
 * Measures 7 physical layout invariants across public routes, viewports,
 * and themes without using LLM browser subagents. Never imported by `web/src/`.
 */

import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(SCRIPT_DIR, "..");
const FAILURES_DIR = path.join(WEB_DIR, ".layout-failures");

const DEFAULT_ROUTES = [
  "/",
  "/projects",
  "/areas/starlake",
  "/projects/starlake-the-prime-k8ct1",
  "/projects/starlake-the-prime-k8ct1?tab=financial-lab",
  "/projects/starlake-the-prime-k8ct1?tab=floor-plan",
  "/projects/compare",
  "/analysis",
  "/expert-insights",
  "/about",
  "/contact",
];

const DEFAULT_VIEWPORTS = [393, 480, 1440];
const DEFAULT_THEMES = ["light", "dark"];
const SERVER_POLL_TIMEOUT_MS = 45_000;
const SERVER_POLL_INTERVAL_MS = 500;
const MAX_REPORTED_VIOLATIONS = 20;

function parseArgs(argv) {
  let baseUrl = process.env.LAYOUT_CHECK_BASE_URL || "http://localhost:3001";
  let routes = [...DEFAULT_ROUTES];
  let viewports = [...DEFAULT_VIEWPORTS];
  let themes = [...DEFAULT_THEMES];
  let include360 = false;
  let noSpawn = false;

  for (const arg of argv) {
    if (arg.startsWith("--base-url=")) {
      baseUrl = arg.slice("--base-url=".length).trim().replace(/\/+$/, "");
    } else if (arg.startsWith("--routes=")) {
      routes = arg
        .slice("--routes=".length)
        .split(",")
        .map((r) => r.trim())
        .filter(Boolean)
        .map((r) => (r.startsWith("/") ? r : `/${r}`));
    } else if (arg.startsWith("--viewports=")) {
      viewports = arg
        .slice("--viewports=".length)
        .split(",")
        .map((v) => Number.parseInt(v.trim(), 10))
        .filter((v) => Number.isFinite(v) && v > 0);
    } else if (arg.startsWith("--themes=")) {
      themes = arg
        .slice("--themes=".length)
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t === "light" || t === "dark");
    } else if (arg === "--include-360") {
      include360 = true;
    } else if (arg === "--no-spawn") {
      noSpawn = true;
    } else {
      throw new Error(`Unknown CLI flag: ${arg}`);
    }
  }

  if (include360 && !viewports.includes(360)) {
    viewports = [360, ...viewports].sort((a, b) => a - b);
  }
  if (routes.length === 0) throw new Error("At least one route is required.");
  if (viewports.length === 0) throw new Error("At least one viewport is required.");
  if (themes.length === 0) throw new Error("At least one theme (light|dark) is required.");

  return { baseUrl, routes, viewports, themes, noSpawn };
}

function safeRouteSlug(route) {
  const cleaned = route
    .replace(/^\/+/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || "home";
}

async function isReachable(url) {
  try {
    const res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(3_000),
    });
    return res.status > 0;
  } catch {
    return false;
  }
}

function extractPort(baseUrl) {
  const parsed = new URL(baseUrl);
  if (parsed.port) return Number.parseInt(parsed.port, 10);
  return parsed.protocol === "https:" ? 443 : 80;
}

function spawnDevServer(port) {
  const child = spawn("pnpm", ["exec", "vite", "dev", "--port", String(port)], {
    cwd: WEB_DIR,
    stdio: ["ignore", "pipe", "pipe"],
    detached: process.platform !== "win32",
    shell: process.platform === "win32",
    env: { ...process.env },
  });

  let stderrTail = "";
  child.stderr?.on("data", (chunk) => {
    stderrTail = (stderrTail + String(chunk)).slice(-2_000);
  });

  return {
    child,
    getStderrTail: () => stderrTail,
  };
}

async function waitForServer(baseUrl, childHandle) {
  const deadline = Date.now() + SERVER_POLL_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (childHandle.child.exitCode !== null) {
      throw new Error(
        `Dev server exited early (code ${childHandle.child.exitCode}): ${childHandle.getStderrTail()}`
      );
    }
    if (await isReachable(baseUrl)) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, SERVER_POLL_INTERVAL_MS));
  }
  throw new Error(
    `Timed out waiting ${SERVER_POLL_TIMEOUT_MS}ms for ${baseUrl}. stderr: ${childHandle.getStderrTail()}`
  );
}

async function stopDevServer(childHandle) {
  if (!childHandle?.child || childHandle.child.exitCode !== null) return;
  const { child } = childHandle;

  const exited = new Promise((resolve) => {
    child.once("exit", resolve);
  });

  try {
    if (process.platform !== "win32" && child.pid) {
      process.kill(-child.pid, "SIGTERM");
    } else {
      child.kill("SIGTERM");
    }
  } catch {
    // Already exited.
  }

  const timer = setTimeout(() => {
    try {
      if (process.platform !== "win32" && child.pid) {
        process.kill(-child.pid, "SIGKILL");
      } else {
        child.kill("SIGKILL");
      }
    } catch {
      // Already exited.
    }
  }, 5_000);
  timer.unref?.();

  await exited;
  clearTimeout(timer);
}

function isIgnorableD1Log(text) {
  return /no such table|D1_ERROR|SQLITE_ERROR/i.test(text);
}

function isReactOrHydrationError(text) {
  return /hydration|hydrat|did not match|minified react error|uncaught|error:/i.test(text);
}

async function evaluateInvariants(page) {
  return page.evaluate(() => {
    const violations = [];
    const viewportWidth = window.innerWidth;

    const describeEl = (el) => {
      if (!el || el.nodeType !== 1) return "document";
      const tag = el.tagName.toLowerCase();
      const id = el.id ? `#${el.id}` : "";
      const cls =
        typeof el.className === "string" && el.className.trim()
          ? "." +
            el.className
              .trim()
              .split(/\s+/)
              .slice(0, 3)
              .join(".")
          : "";
      const text = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 32);
      return `${tag}${id}${cls}${text ? `["${text}"]` : ""}`;
    };

    const isHidden = (el) => {
      let cur = el;
      while (cur && cur.nodeType === 1) {
        if (cur.getAttribute("aria-hidden") === "true") return true;
        if (cur.hasAttribute("hidden")) return true;
        const style = window.getComputedStyle(cur);
        if (style.display === "none" || style.visibility === "hidden") return true;
        cur = cur.parentElement;
      }
      const selfStyle = window.getComputedStyle(el);
      if (selfStyle.opacity === "0") return true;
      return false;
    };

    const isVisuallyHiddenSrOnly = (el) => {
      const style = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return (
        style.position === "absolute" &&
        rect.width <= 2 &&
        rect.height <= 2 &&
        (style.overflow === "hidden" || style.clip !== "auto")
      );
    };

    const isVisibleControl = (el) => {
      if (el.offsetWidth <= 0 || el.offsetHeight <= 0) return false;
      if (isHidden(el) || isVisuallyHiddenSrOnly(el)) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };

    // 1. no-horizontal-overflow
    const docScrollWidth = document.documentElement.scrollWidth;
    if (docScrollWidth > viewportWidth + 1) {
      violations.push({
        rule: "no-horizontal-overflow",
        selector: "document.documentElement",
        dimensions: `scrollWidth=${Math.round(docScrollWidth)} > innerWidth=${viewportWidth} (overflow=+${Math.round(docScrollWidth - viewportWidth)}px)`,
      });
    }

    // 2. no-button-text-overflow
    const buttonSelector = 'button, a[role="button"], [data-slot="button"]';
    const buttons = Array.from(document.querySelectorAll(buttonSelector)).filter(isVisibleControl);
    for (const btn of buttons) {
      if (btn.scrollWidth > btn.clientWidth + 2) {
        violations.push({
          rule: "no-button-text-overflow",
          selector: describeEl(btn),
          dimensions: `scrollWidth=${Math.round(btn.scrollWidth)} > clientWidth=${Math.round(btn.clientWidth)}`,
        });
      }
    }

    // 3. no-button-row-overlap-or-height-drift
    const parentBuckets = new Map();
    for (const btn of buttons) {
      if (btn.getAttribute("role") === "slider") continue;
      const parent = btn.parentElement;
      if (!parent) continue;
      if (!parentBuckets.has(parent)) parentBuckets.set(parent, []);
      parentBuckets.get(parent).push(btn);
    }

    for (const [, group] of parentBuckets) {
      if (group.length < 2) continue;
      const items = group
        .map((el) => ({ el, rect: el.getBoundingClientRect() }))
        .sort((a, b) => (Math.abs(a.rect.top - b.rect.top) < 8 ? a.rect.left - b.rect.left : a.rect.top - b.rect.top));

      for (let i = 0; i < items.length; i += 1) {
        for (let j = i + 1; j < items.length; j += 1) {
          const a = items[i];
          const b = items[j];
          if (Math.abs(a.rect.top - b.rect.top) >= 8) continue;

          if (a.rect.right > b.rect.left + 1) {
            violations.push({
              rule: "no-button-row-overlap-or-height-drift",
              selector: `${describeEl(a.el)} <> ${describeEl(b.el)}`,
              dimensions: `overlap: a.right=${a.rect.right.toFixed(1)} > b.left=${b.rect.left.toFixed(1)}`,
            });
          }

          if (Math.abs(a.rect.height - b.rect.height) > 2.5) {
            violations.push({
              rule: "no-button-row-overlap-or-height-drift",
              selector: `${describeEl(a.el)} <> ${describeEl(b.el)}`,
              dimensions: `height-drift: a.h=${a.rect.height.toFixed(1)} vs b.h=${b.rect.height.toFixed(1)}`,
            });
          }
        }
      }
    }

    // 4. no-uncaged-table
    const tables = Array.from(document.querySelectorAll("table")).filter(isVisibleControl);
    for (const table of tables) {
      const rect = table.getBoundingClientRect();
      if (rect.width <= viewportWidth + 1 && rect.right <= viewportWidth + 1) continue;

      let caged = false;
      let ancestor = table.parentElement;
      while (ancestor && ancestor !== document.documentElement) {
        const ox = window.getComputedStyle(ancestor).overflowX;
        if (ox === "auto" || ox === "scroll" || ox === "clip") {
          caged = true;
          break;
        }
        ancestor = ancestor.parentElement;
      }

      if (!caged) {
        violations.push({
          rule: "no-uncaged-table",
          selector: describeEl(table),
          dimensions: `table.width=${Math.round(rect.width)}, right=${Math.round(rect.right)} > viewport=${viewportWidth}`,
        });
      }
    }

    // 5. single-line-h1 (strict 1-line for static titles; allow up to 2 lines for "/" hero & dynamic "/projects/[slug]" names; allow up to 3 lines on mobile / 2 lines on desktop for "/expert-insights/[slug]" article headlines)
    const h1s = Array.from(document.querySelectorAll("h1")).filter(isVisibleControl);
    if (h1s.length > 1) {
      violations.push({
        rule: "single-line-h1",
        selector: "h1",
        dimensions: `visibleCount=${h1s.length} (expected 1)`,
      });
    } else if (h1s.length === 1) {
      const h1 = h1s[0];
      const rect = h1.getBoundingClientRect();
      const style = window.getComputedStyle(h1);
      const fontSize = Number.parseFloat(style.fontSize) || 16;
      const lineHeight =
        style.lineHeight === "normal"
          ? fontSize * 1.3
          : Number.parseFloat(style.lineHeight) || fontSize * 1.3;
      const pathname = window.location.pathname || "/";
      const isArticleDetail = /^\/expert-insights\/[^/]+\/?$/.test(pathname);
      const allowTwoLines =
        pathname === "/" ||
        /^\/projects\/(?!compare(?:\/|$))[^/]+\/?$/.test(pathname);
      const maxLineFactor = isArticleDetail
        ? viewportWidth < 768
          ? 3.45
          : 2.5
        : allowTwoLines
          ? 2.5
          : 1.45;
      const maxHeight = lineHeight * maxLineFactor;
      if (rect.height > maxHeight) {
        violations.push({
          rule: "single-line-h1",
          selector: describeEl(h1),
          dimensions: `height=${rect.height.toFixed(1)} > max=${maxHeight.toFixed(1)} (lineHeight=${lineHeight.toFixed(1)})`,
        });
      }
    }

    // 6. no-rounded-full-text-control
    const controls = Array.from(document.querySelectorAll("button, a, span")).filter(isVisibleControl);
    for (const el of controls) {
      if (!el.classList.contains("rounded-full")) continue;
      if (el.getAttribute("role") === "slider" || el.closest('[role="slider"]')) continue;
      const text = (el.textContent || "").trim();
      if (!text) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width > 14 && rect.height > 14) {
        violations.push({
          rule: "no-rounded-full-text-control",
          selector: describeEl(el),
          dimensions: `${Math.round(rect.width)}x${Math.round(rect.height)}`,
        });
      }
    }

    // 7. no-metric-value-overflow
    const metricEls = Array.from(document.querySelectorAll(".metric-value")).filter(isVisibleControl);
    for (const el of metricEls) {
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "TD" || el.tagName === "TH") {
        continue;
      }

      let inScrollContainer = false;
      let ancestor = el.parentElement;
      while (ancestor && ancestor !== document.documentElement) {
        const ox = window.getComputedStyle(ancestor).overflowX;
        if (ox === "auto" || ox === "scroll") {
          inScrollContainer = true;
          break;
        }
        ancestor = ancestor.parentElement;
      }
      if (inScrollContainer) continue;

      const rect = el.getBoundingClientRect();
      const parentRect = el.parentElement?.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      const isProperlyTruncated =
        style.textOverflow === "ellipsis" &&
        (style.overflowX === "hidden" || style.overflowX === "clip");

      const overflowsViewport = rect.right > viewportWidth + 2;
      const overflowsParent =
        parentRect && parentRect.width > 0 && rect.right > parentRect.right + 2;
      const overflowsSelf =
        !isProperlyTruncated && el.scrollWidth > el.clientWidth + 2;

      if (overflowsViewport || overflowsParent || overflowsSelf) {
        violations.push({
          rule: "no-metric-value-overflow",
          selector: describeEl(el),
          dimensions: `right=${rect.right.toFixed(1)} parentRight=${parentRect ? parentRect.right.toFixed(1) : "n/a"} vp=${viewportWidth} scrollW=${Math.round(el.scrollWidth)} clientW=${Math.round(el.clientWidth)} truncated=${isProperlyTruncated}`,
        });
      }
    }

    return violations;
  });
}

async function applyTheme(page, theme) {
  await page.evaluate((nextTheme) => {
    const root = document.documentElement;
    root.classList.toggle("dark", nextTheme === "dark");
    root.setAttribute("data-theme", nextTheme);
    try {
      window.localStorage.setItem("theme", nextTheme);
    } catch {
      // Ignore storage restrictions.
    }
  }, theme);
}

async function settlePage(page) {
  await page.evaluate(async () => {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve))
    );
  });
  await page.waitForTimeout(300);
}

async function main() {
  const { baseUrl, routes, viewports, themes, noSpawn } = parseArgs(process.argv.slice(2));
  const baseOrigin = new URL(baseUrl).origin;

  let serverHandle = null;
  let browser = null;

  try {
    const alreadyUp = await isReachable(baseUrl);
    if (!alreadyUp) {
      if (noSpawn) {
        console.error(`Base URL ${baseUrl} is unreachable and --no-spawn was set.`);
        process.exitCode = 1;
        return;
      }
      const port = extractPort(baseUrl);
      console.log(`Starting local dev server on port ${port}...`);
      serverHandle = spawnDevServer(port);
      await waitForServer(baseUrl, serverHandle);
      console.log(`Dev server ready at ${baseUrl}`);
    } else {
      console.log(`Reusing running server at ${baseUrl}`);
    }

    const executablePath = process.env.PLAYWRIGHT_EXECUTABLE_PATH;
    const channel = process.env.PLAYWRIGHT_CHANNEL || (executablePath ? undefined : "msedge");
    browser = await chromium.launch({
      headless: true,
      ...(executablePath ? { executablePath } : { channel }),
    });

    const allViolations = [];
    const comboSummaries = [];
    let failedCombos = 0;

    for (const theme of themes) {
      const context = await browser.newContext({
        colorScheme: theme,
        viewport: { width: viewports[0], height: viewports[0] <= 480 ? 852 : 900 },
      });
      const page = await context.newPage();

      let currentErrors = [];
      let currentHttpStatus = 200;

      page.on("pageerror", (err) => {
        const msg = err?.message || String(err);
        if (!isIgnorableD1Log(msg)) {
          currentErrors.push({
            rule: "runtime-pageerror",
            selector: "window",
            dimensions: msg.slice(0, 140),
          });
        }
      });

      page.on("console", (msg) => {
        if (msg.type() !== "error") return;
        const text = msg.text() || "";
        if (isIgnorableD1Log(text)) return;
        if (isReactOrHydrationError(text)) {
          currentErrors.push({
            rule: "runtime-console-error",
            selector: "console.error",
            dimensions: text.replace(/\s+/g, " ").slice(0, 140),
          });
        }
      });

      page.on("response", (res) => {
        const status = res.status();
        if (status < 400) return;
        const url = res.url();
        try {
          if (new URL(url).origin !== baseOrigin) return;
        } catch {
          return;
        }
        const rel = url.slice(baseOrigin.length);
        currentErrors.push({
          rule: "runtime-http-error",
          selector: rel || "/",
          dimensions: `HTTP ${status} (${res.request().resourceType()})`,
        });
      });

      for (const route of routes) {
        const targetUrl = `${baseUrl}${route}`;
        for (const viewport of viewports) {
          const height = viewport <= 480 ? 852 : 900;
          await page.setViewportSize({ width: viewport, height });
          await page.emulateMedia({ colorScheme: theme });

          currentErrors = [];
          currentHttpStatus = 200;

          const response = await page.goto(targetUrl, {
            waitUntil: "domcontentloaded",
            timeout: 30_000,
          });
          currentHttpStatus = response?.status() ?? 0;

          await page
            .waitForLoadState("load", { timeout: 10_000 })
            .catch(() => undefined);

          await applyTheme(page, theme);
          await settlePage(page);

          const layoutViolations = await evaluateInvariants(page);

          const filteredRuntimeErrors = currentErrors.filter((err) => {
            if (err.rule === "runtime-http-error") return true;
            if (currentHttpStatus === 200 && isIgnorableD1Log(err.dimensions)) {
              return false;
            }
            return true;
          });

          const comboViolations = [...layoutViolations, ...filteredRuntimeErrors];

          if (comboViolations.length > 0) {
            failedCombos += 1;
            mkdirSync(FAILURES_DIR, { recursive: true });
            const screenshotName = `${safeRouteSlug(route)}-${viewport}-${theme}.png`;
            const screenshotPath = path.join(FAILURES_DIR, screenshotName);
            await page.screenshot({ path: screenshotPath, fullPage: true }).catch(() => undefined);
            const relScreenshot = path.relative(WEB_DIR, screenshotPath);

            comboSummaries.push(
              `FAIL ${route} @ ${viewport}px (${theme}) — ${comboViolations.length} issue(s) [${relScreenshot}]`
            );

            for (const v of comboViolations) {
              allViolations.push({
                route,
                viewport,
                theme,
                rule: v.rule,
                selector: v.selector,
                dimensions: v.dimensions,
                screenshot: relScreenshot,
              });
            }
          } else {
            comboSummaries.push(`PASS ${route} @ ${viewport}px (${theme})`);
          }
        }
      }

      await context.close();
    }

    const totalCombos = routes.length * viewports.length * themes.length;
    const passedCombos = totalCombos - failedCombos;
    console.log(
      `Summary: ${passedCombos}/${totalCombos} combos passed (${routes.length} routes x ${viewports.length} viewports x ${themes.length} themes)`
    );

    if (failedCombos > 0) {
      for (const line of comboSummaries) {
        if (line.startsWith("FAIL")) console.log(`  ${line}`);
      }
      console.log("");
      console.log(
        `Violations (showing ${Math.min(allViolations.length, MAX_REPORTED_VIOLATIONS)} of ${allViolations.length}):`
      );
      for (const v of allViolations.slice(0, MAX_REPORTED_VIOLATIONS)) {
        console.log(
          `  - [${v.rule}] ${v.route} @ ${v.viewport}px (${v.theme}) | ${v.selector} | ${v.dimensions} | ${v.screenshot}`
        );
      }
      console.log(`LAYOUT_INVARIANTS_FAIL violations=${allViolations.length}`);
      process.exitCode = 1;
    } else {
      console.log("LAYOUT_INVARIANTS_OK");
    }
  } finally {
    if (browser) {
      await browser.close().catch(() => undefined);
    }
    if (serverHandle) {
      await stopDevServer(serverHandle);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
