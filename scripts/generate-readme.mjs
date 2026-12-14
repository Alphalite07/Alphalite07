#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────
// InkForge configuration generated in the studio
// Username : Alphalite07
// Tagline  : (profile bio)
// Repos    : inkforge, sumi, paper-planes, seal-press
// Activity : on   Links: on
// Edit the workflow env below (or repo Variables) to change them.
// ─────────────────────────────────────────────────────────────
/**
 * InkForge standalone generator — runs inside YOUR <username>/<username> repo.
 * Zero dependencies, zero external server. Writes static SVGs to ./assets and README.md.
 *
 * Config via env (set in the workflow or repo variables — see update-readme.yml):
 *   INKFORGE_USERNAME   GitHub username (defaults to repo owner)
 *   INKFORGE_TAGLINE    Custom hero tagline
 *   INKFORGE_REPOS      Comma-separated repo names (max 4); empty = top starred
 *   INKFORGE_ACTIVITY   "false" to hide the activity section
 *   INKFORGE_LINKS      "false" to hide link buttons
 *   GITHUB_TOKEN        Provided automatically by Actions (needed for GraphQL activity)
 */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const API = "https://api.github.com";
const USERNAME = (process.env.INKFORGE_USERNAME || process.env.GITHUB_REPOSITORY_OWNER || "octocat").replace(/^@/, "");
const TAGLINE = process.env.INKFORGE_TAGLINE || "";
const REPOS_ENV = (process.env.INKFORGE_REPOS || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 4);
const SHOW_ACTIVITY = process.env.INKFORGE_ACTIVITY !== "false";
const SHOW_LINKS = process.env.INKFORGE_LINKS !== "false";
const TOKEN = process.env.GITHUB_TOKEN || "";
const HEADERS = { Accept: "application/vnd.github+json", "User-Agent": "InkForge-Action", ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}) };

// ---- Seal Ink palettes (keep in sync with src/skins/seal-ink.ts: single source of truth is that file) ----
const LIGHT = { bg: "#F6F1E7", bgAlt: "#EFE7D6", border: "#D8CEBC", borderSoft: "#E2D9C6", ink: "#1C1A17", muted: "#6B6358", faint: "#9A9184", accent: "#B83828", gridEmpty: "#E7DFCE", gridLevels: ["#D8CBAF", "#9A8B6C", "#5C5548", "#1C1A17"], peak: "#B83828", mountain: ["rgba(28,26,23,0.06)", "rgba(28,26,23,0.11)", "rgba(28,26,23,0.18)"] };
const DARK = { bg: "#121110", bgAlt: "#1A1715", border: "#2C2925", borderSoft: "#24211E", ink: "#ECE5D8", muted: "#9A9184", faint: "#AFA493", accent: "#D94B38", gridEmpty: "#24211E", gridLevels: ["#3A352E", "#6B6358", "#B8AE9C", "#ECE5D8"], peak: "#D94B38", mountain: ["rgba(236,229,216,0.04)", "rgba(236,229,216,0.08)", "rgba(236,229,216,0.14)"] };
const LANG = { TypeScript: "#3178C6", JavaScript: "#F1E05A", Python: "#3572A5", Go: "#00ADD8", Rust: "#DEA584", Java: "#B07219", "C++": "#F34B7D", Ruby: "#701516", PHP: "#4F5D95", Swift: "#F05138", Kotlin: "#A97BFF", Vue: "#41B883", Shell: "#89E051" };

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const trunc = (s, n) => { const t = String(s || "").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
const compact = (n) => n < 1000 ? String(n) : n < 1e6 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "") + "k" : (n / 1e6).toFixed(1) + "M";
function wrap(text, per, maxLines) {
  const words = String(text || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const lines = []; let cur = "";
  for (const w of words) { if (!cur) cur = w; else if (cur.length + 1 + w.length <= per) cur += " " + w; else { lines.push(cur); cur = w; } if (lines.length >= maxLines) break; }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines.slice(0, maxLines);
}
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "repo";
// GitHub `blog` often has no protocol; without it the link becomes relative and 404s.
const normalizeUrl = (raw) => { const s = String(raw || "").trim(); if (!s) return ""; return /^https?:\/\//i.test(s) ? s : `https://${s.replace(/^\/+/, "")}`; };
// Accept "repo", "owner/repo" or "owner/repo.git" and compare case-insensitively.
const repoKey = (s) => String(s || "").trim().replace(/^\/+|\/+$/g, "").replace(/\.git$/i, "").split("/").pop().toLowerCase();

function fretCorner(color, s) {
  const u = s / 4;
  const horiz = `M0 0 H${s} V${u} H${s * 0.58} V${2 * u} H${s * 0.82} V${3 * u} H${s * 0.3}`;
  const vert = `M0 0 V${s} H${u} V${s * 0.58} H${2 * u} V${s * 0.82} H${3 * u} V${s * 0.3}`;
  return `<path d="${horiz}" fill="none" stroke="${color}" stroke-width="1.6"/><path d="${vert}" fill="none" stroke="${color}" stroke-width="1.6"/>`;
}
// Each corner occupies [inset, inset+size] from both edges; content must start at inset+size+clearance.
function fretCornerBound(inset, size) { return Math.max(inset, 3) + size; }
function fretCorners(p, x, y, w, h, inset = 10, size = 30) {
  const c = p.bg === "#F6F1E7" ? "#A89878" : "#6E6558";
  const s = Math.max(8, Math.min(size, w - inset * 2, h - inset * 2));
  const i = Math.max(inset, 3);
  const place = (tx, ty, deg) => `<g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(${deg})">${fretCorner(c, s)}</g>`;
  return place(x + i, y + i, 0) + place(x + w - i, y + i, 90) + place(x + w - i, y + h - i, 180) + place(x + i, y + h - i, 270);
}
function seal(x, y, size, glyph, accent, bg) {
  return `<g><rect x="${x}" y="${y}" width="${size}" height="${size}" rx="3" fill="${accent}"/><rect x="${x + size * 0.09}" y="${y + size * 0.09}" width="${size * 0.82}" height="${size * 0.82}" fill="none" stroke="${bg}" stroke-width="1.4" opacity="0.85"/><text x="${x + size / 2}" y="${y + size / 2 + size * 0.2}" text-anchor="middle" font-size="${Math.round(size * 0.42)}" font-weight="700" fill="${bg}" font-family="Georgia,'Songti SC',serif">${esc(glyph)}</text></g>`;
}
function mountains(p, w, baseY, height = 78) {
  const r = [
    `M0 ${baseY} L0 ${baseY - height * 0.45} L${w * 0.12} ${baseY - height * 0.78} L${w * 0.24} ${baseY - height * 0.4} L${w * 0.38} ${baseY - height * 0.66} L${w * 0.52} ${baseY - height * 0.36} L${w * 0.66} ${baseY - height * 0.6} L${w * 0.8} ${baseY - height * 0.38} L${w * 0.92} ${baseY - height * 0.55} L${w} ${baseY - height * 0.42} L${w} ${baseY} Z`,
    `M0 ${baseY} L0 ${baseY - height * 0.3} L${w * 0.16} ${baseY - height * 0.58} L${w * 0.3} ${baseY - height * 0.24} L${w * 0.46} ${baseY - height * 0.5} L${w * 0.6} ${baseY - height * 0.2} L${w * 0.74} ${baseY - height * 0.46} L${w} ${baseY - height * 0.26} L${w} ${baseY} Z`,
    `M0 ${baseY} L0 ${baseY - height * 0.16} L${w * 0.2} ${baseY - height * 0.38} L${w * 0.36} ${baseY - height * 0.14} L${w * 0.54} ${baseY - height * 0.34} L${w * 0.7} ${baseY - height * 0.12} L${w * 0.86} ${baseY - height * 0.3} L${w} ${baseY - height * 0.18} L${w} ${baseY} Z`,
  ];
  return r.map((d, i) => `<path d="${d}" fill="${p.mountain[i]}"/>`).join("");
}
function frame(p, w, h, id) {
  return `<defs><pattern id="${id}-dots" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="0.7" fill="${p.ink}" opacity="0.05"/></pattern></defs><rect width="${w}" height="${h}" fill="${p.bg}"/><rect width="${w}" height="${h}" fill="url(#${id}-dots)" opacity="0.6"/><rect x="0.75" y="0.75" width="${w - 1.5}" height="${h - 1.5}" fill="none" stroke="${p.border}" stroke-width="1.5"/><rect x="4.5" y="4.5" width="${w - 9}" height="${h - 9}" fill="none" stroke="${p.borderSoft}" stroke-width="1"/>`;
}
const SERIF = "Georgia,'Songti SC',serif", MONO = "ui-monospace,Menlo,Consolas,monospace", SANS = "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";

function heroSvg(p, user, avatarUri, tagline) {
  const W = 880, H = 260, tx = 232;
  const name = user.name || user.login;
  const lines = wrap(tagline || user.bio || "", 58, 2);
  const oct = (cx, cy, r) => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4; return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(" ");
  const avatar = avatarUri
    ? `<clipPath id="av"><polygon points="${oct(118, 118, 72)}"/></clipPath><image href="${avatarUri}" x="46" y="46" width="144" height="144" preserveAspectRatio="xMidYMid slice" clip-path="url(#av)"/>`
    : `<polygon points="${oct(118, 118, 72)}" fill="${p.bgAlt}"/><text x="118" y="134" text-anchor="middle" font-family="${SERIF}" font-size="44" font-weight="700" fill="${p.ink}">${esc((name[0] || "?").toUpperCase())}</text>`;
  const pill = (x, label, val) => `<g><rect x="${x}" y="168" width="118" height="34" rx="4" fill="${p.bgAlt}" stroke="${p.border}"/><text x="${x + 59}" y="183" text-anchor="middle" font-family="${MONO}" font-size="13" font-weight="700" fill="${p.ink}">${esc(val)}</text><text x="${x + 59}" y="196" text-anchor="middle" font-family="${SERIF}" font-size="9" letter-spacing="1.5" fill="${p.muted}">${esc(label.toUpperCase())}</text></g>`;
  const meta = [user.location, (user.blog || "").replace(/^https?:\/\//, "")].filter(Boolean).join("   ·   ");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${frame(p, W, H, "hero")}${mountains(p, W, H)}${avatar}<polygon points="${oct(118, 118, 79)}" fill="none" stroke="${p.border}" stroke-width="1.5"/><text x="${tx}" y="66" font-family="${SERIF}" font-size="34" font-weight="700" fill="${p.ink}">${esc(trunc(name, 28))}</text><text x="${tx}" y="90" font-family="${MONO}" font-size="15" fill="${p.accent}">@${esc(user.login)}</text>${lines.map((l, i) => `<text x="${tx}" y="${118 + i * 20}" font-family="${SANS}" font-size="14.5" fill="${p.muted}">${esc(l)}</text>`).join("")}${meta ? `<text x="${tx}" y="152" font-family="${MONO}" font-size="11.5" fill="${p.muted}">${esc(trunc(meta, 64))}</text>` : ""}${pill(tx, "Stars", compact(user.totalStars || 0))}${pill(tx + 130, "Public Repos", compact(user.publicRepos || 0))}${pill(tx + 260, "Followers", compact(user.followers || 0))}${seal(W - 92, 30, 46, "印", p.accent, p.bg)}${fretCorners(p, 0, 0, W, H, 12, 30)}</svg>`;
}
function headerSvg(p, title, index, count) {
  const W = 880, H = 48;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${p.bg}"/><line x1="0" y1="38" x2="${W}" y2="38" stroke="${p.border}"/><line x1="0" y1="41" x2="${W}" y2="41" stroke="${p.borderSoft}"/>${seal(16, 7, 34, String(index).padStart(2, "0").slice(-2), p.accent, p.bg)}<text x="76" y="30" font-family="${SERIF}" font-size="19" font-weight="700" fill="${p.ink}">${esc(trunc(title, 44))}</text>${count ? `<text x="${W - 18}" y="29" text-anchor="end" font-family="${MONO}" font-size="11" fill="${p.faint}">${count} items</text>` : ""}</svg>`;
}
function cardSvg(p, repo) {
  // Compact fretwork: inset 6 + arm 14 = 20px bound. Keep content inside padX = bound + 8, padY = bound + 8.
  const W = 430, H = 166;
  const FRET_INSET = 6, FRET_SIZE = 14, BOUND = FRET_INSET + FRET_SIZE;
  const PAD_X = BOUND + 8, PAD_Y = BOUND + 8;
  const charsPerLine = Math.max(20, Math.floor((W - PAD_X * 2) / 6.5));
  const lines = wrap(repo.description || "No description yet.", charsPerLine, 2);
  const lang = repo.language ? (LANG[repo.language] || "#8A8172") : null;
  const badgeSize = 26, badgeY = PAD_Y, badgeX = PAD_X;
  const rowBaseline = badgeY + badgeSize - 8;
  const titleX = badgeX + badgeSize + 10;
  const dotCx = W - PAD_X, dotCy = badgeY + 8;
  const descY0 = PAD_Y + 40;
  const bottomBaseline = H - PAD_Y - 4;
  const dividerY = bottomBaseline - 12 - 13;
  const langCy = bottomBaseline - 4;
  const statsX = PAD_X + 142, forksX = statsX + 70;
  const updated = repo.updated_at ? new Date(repo.updated_at).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${frame(p, W, H, "card")}<rect x="${badgeX}" y="${badgeY}" width="${badgeSize}" height="${badgeSize}" rx="3" fill="${p.accent}"/><text x="${badgeX + badgeSize / 2}" y="${badgeY + badgeSize - 8}" text-anchor="middle" font-family="${SERIF}" font-size="13" font-weight="700" fill="${p.bg}">${esc((repo.name[0] || "?").toUpperCase())}</text><text x="${titleX}" y="${rowBaseline}" font-family="${MONO}" font-size="16" font-weight="700" fill="${p.ink}">${esc(trunc(repo.name, 28))}</text>${lines.map((l, i) => `<text x="${PAD_X}" y="${descY0 + i * 19}" font-family="${SANS}" font-size="13" fill="${p.muted}">${esc(l)}</text>`).join("")}<line x1="${PAD_X}" y1="${dividerY}" x2="${W - PAD_X}" y2="${dividerY}" stroke="${p.borderSoft}"/>${lang ? `<circle cx="${PAD_X + 5}" cy="${langCy}" r="5" fill="${lang}"/><text x="${PAD_X + 17}" y="${bottomBaseline}" font-family="${MONO}" font-size="11.5" fill="${p.muted}">${esc(repo.language)}</text>` : `<text x="${PAD_X}" y="${bottomBaseline}" font-family="${MONO}" font-size="11.5" fill="${p.faint}">—</text>`}<text x="${statsX}" y="${bottomBaseline}" font-family="${MONO}" font-size="11.5" fill="${p.muted}">★ ${compact(repo.stargazers_count || 0)}</text><text x="${forksX}" y="${bottomBaseline}" font-family="${MONO}" font-size="11.5" fill="${p.muted}">⑂ ${compact(repo.forks_count || 0)}</text>${updated ? `<text x="${W - PAD_X}" y="${bottomBaseline}" text-anchor="end" font-family="${MONO}" font-size="10.5" fill="${p.faint}">${esc(updated)}</text>` : ""}<circle cx="${dotCx}" cy="${dotCy}" r="4" fill="${p.accent}"/>${fretCorners(p, 0, 0, W, H, FRET_INSET, FRET_SIZE)}</svg>`;
}
// Icon paths: keep in sync with src/lib/svg/link.ts (single source of truth is that file).
const LINK_ICONS = {
  website: '<circle cx="0" cy="0" r="6" fill="none" stroke="COLOR" stroke-width="1.6"/><path d="M-6 0 H6 M0 -6 C3 -2 3 2 0 6 C-3 2 -3 -2 0 -6" fill="none" stroke="COLOR" stroke-width="1.2"/>',
  github: '<path d="M0 -7 L2 -2 L7 -2 L3 1.5 L4.5 7 L0 4 L-4.5 7 L-3 1.5 L-7 -2 L-2 -2 Z" fill="COLOR"/>',
  repo: '<path d="M-5 -6 H5 V6 H-5 Z M-2 -2 H3 M-2 1 H3" fill="none" stroke="COLOR" stroke-width="1.5"/>',
  repos: '<path d="M-6 -5 V6 M-1.5 -5 V6 M4 -5 V6" stroke="COLOR" stroke-width="2"/>',
};
function linkSvg(p, kind, label, href) {
  const text = trunc(label || kind, 40);
  const w = Math.round(16 + 18 + (text.length + 2) * 6.9) + 14, h = 34;
  const icon = (LINK_ICONS[kind] || LINK_ICONS.repo).replace(/COLOR/g, p.accent);
  const inner = `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="4" fill="${p.bgAlt}" stroke="${p.border}" stroke-width="1.2"/><g transform="translate(19 ${h / 2})">${icon}</g><text x="34" y="${h / 2 + 4}" font-family="${MONO}" font-size="12" fill="${p.ink}">${esc(text)}</text><circle cx="${w - 12}" cy="${h / 2}" r="2.2" fill="${p.accent}"/>`;
  const body = href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>` : inner;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
}
function activitySvg(p, weeksInput, total, streak = 0, longest = 0, username = USERNAME) {
  // Compact fretwork: inset 6 + arm 14 = 20px bound. All content shares padX = bound + 12.
  const FRET_INSET = 6, FRET_SIZE = 14, BOUND = FRET_INSET + FRET_SIZE, CLEAR = 8;
  const W = 880, padX = BOUND + 12, innerW = W - padX * 2;
  const weeks = (weeksInput || []).slice(-53);
  const cols = Math.max(1, weeks.length);
  const gap = 3;
  const cell = Math.max(8, Math.floor((innerW - (cols - 1) * gap) / cols));
  const step = cell + gap;
  const gridW = cols * cell + (cols - 1) * gap;
  const gridX = padX + (innerW - gridW) / 2;
  const metaY = BOUND + 16, monthY = metaY + 22, gridY = monthY + 8;
  const gridH = 7 * cell + 6 * gap;
  const legendY = gridY + gridH + 14;
  const legendBottom = legendY + 11;
  const H = Math.ceil(legendBottom + CLEAR + BOUND) + 4;
  const max = Math.max(1, ...weeks.flatMap((w) => w.days.map((d) => d.count)));
  const peak = Math.max(6, Math.ceil(max * 0.82));
  const lvl = (c) => c === 0 ? 0 : c <= max * 0.25 ? 1 : c <= max * 0.5 ? 2 : c <= max * 0.75 ? 3 : 4;
  let cells = "", monthLabels = "", lastMonth = -1;
  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  weeks.forEach((week, wi) => {
    const d0 = week.days && week.days[0];
    if (d0) { const mm = new Date(d0.date).getUTCMonth(); if (mm !== lastMonth) { lastMonth = mm; monthLabels += `<text x="${(gridX + wi * step).toFixed(1)}" y="${monthY}" font-family="${MONO}" font-size="10" fill="${p.faint}">${MONTHS[mm]}</text>`; } }
    (week.days || []).forEach((day, di) => {
      if (di >= 7 || new Date(day.date) > new Date()) return;
      const fill = day.count >= peak ? p.peak : day.count === 0 ? p.gridEmpty : p.gridLevels[lvl(day.count) - 1];
      cells += `<rect x="${(gridX + wi * step).toFixed(1)}" y="${(gridY + di * step).toFixed(1)}" width="${cell}" height="${cell}" rx="2.5" fill="${fill}"><title>${esc(day.date)}: ${day.count}</title></rect>`;
    });
  });
  const sw = 11, swGap = 3, legendTextGap = 6, lessW = 24, moreW = 28;
  const legendTotalW = lessW + legendTextGap + 5 * sw + 4 * swGap + legendTextGap + moreW;
  const legendX = W - padX - legendTotalW;
  const swatches = [0,1,2,3,4].map((i) => { const fill = i === 0 ? p.gridEmpty : i === 4 ? p.peak : p.gridLevels[i-1]; return `<rect x="${(legendX + lessW + legendTextGap + i * (sw + swGap)).toFixed(1)}" y="${legendY}" width="${sw}" height="${sw}" rx="2.5" fill="${fill}"/>`; }).join("");
  const moreX = legendX + lessW + legendTextGap + 5 * sw + 4 * swGap + legendTextGap;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${frame(p, W, H, "act")}<text x="${padX}" y="${metaY}" font-family="${MONO}" font-size="11" fill="${p.muted}">@${esc(username)} · last 52 weeks</text><text x="${W - padX}" y="${metaY}" text-anchor="end" font-family="${MONO}" font-size="11" fill="${p.muted}">${compact(total)} contributions · streak ${streak}d · best ${longest}d</text>${monthLabels}${cells}<text x="${legendX.toFixed(1)}" y="${legendY + 9}" font-family="${MONO}" font-size="10" fill="${p.faint}">Less</text>${swatches}<text x="${moreX.toFixed(1)}" y="${legendY + 9}" font-family="${MONO}" font-size="10" fill="${p.faint}">More</text>${fretCorners(p, 0, 0, W, H, FRET_INSET, FRET_SIZE)}</svg>`;
}

async function gh(path) {
  const res = await fetch(`${API}${path}`, { headers: HEADERS });
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json();
}

async function main() {
  const user = await gh(`/users/${encodeURIComponent(USERNAME)}`);
  let avatarUri = "";
  if (user.avatar_url) {
    const r = await fetch(user.avatar_url);
    if (r.ok) avatarUri = `data:${r.headers.get("content-type") || "image/jpeg"};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
  }
  const allRepos = await gh(`/users/${encodeURIComponent(USERNAME)}/repos?per_page=100&sort=updated`);
  const repoNames = new Set(allRepos.map((r) => String(r.name).toLowerCase()));
  // REST profile field is `public_repos`; the hero reads `publicRepos`. Never report 0 when repos exist.
  user.publicRepos = Math.max(Number(user.public_repos) || 0, allRepos.length);
  const sorted = [...allRepos].sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0));
  const findRepo = (want) => {
    const key = repoKey(want);
    if (!key) return null;
    return allRepos.find((r) => String(r.name).toLowerCase() === key)
      || allRepos.find((r) => String(r.full_name || "").toLowerCase() === String(want).trim().toLowerCase())
      || allRepos.find((r) => slug(r.name) === slug(key))
      || null;
  };
  const picked = [];
  for (const want of REPOS_ENV) {
    let hit = findRepo(want);
    if (!hit && repoKey(want) && !repoNames.has(repoKey(want))) {
      // Older repo outside the first 100 results: look it up directly.
      try { hit = await gh(`/repos/${encodeURIComponent(USERNAME)}/${encodeURIComponent(repoKey(want))}`); } catch { hit = null; }
    }
    if (hit && !picked.some((r) => r.name === hit.name)) picked.push(hit);
  }
  const nonFork = sorted.filter((r) => !r.fork);
  const chosen = (picked.length ? picked : nonFork.length ? nonFork : sorted).slice(0, 4);
  user.totalStars = allRepos.reduce((s, r) => s + (r.stargazers_count || 0), 0);
  const SITE = normalizeUrl(user.blog || "");
  const LINKS = [
    ["github", "GitHub", `https://github.com/${USERNAME}`],
    ["website", "Website", SITE || `https://github.com/${USERNAME}`],
    ["repos", "Repositories", `https://github.com/${USERNAME}?tab=repositories`],
  ];

  // Activity: GraphQL when token present, else empty-grid fallback (events API is not calendar-complete).
  let weeks = [], total = 0;
  if (TOKEN) {
    try {
      const q = `query($l:String!){user(login:$l){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
      const res = await fetch(`${API}/graphql`, { method: "POST", headers: HEADERS, body: JSON.stringify({ query: q, variables: { l: USERNAME } }) });
      const cal = (await res.json())?.data?.user?.contributionsCollection?.contributionCalendar;
      if (cal) { weeks = cal.weeks.map((w) => ({ days: w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })) })); total = cal.totalContributions; }
    } catch {}
  }
  if (!weeks.length) { // deterministic empty-ish grid so layout still renders
    const today = new Date(); today.setUTCHours(0,0,0,0);
    const cur = new Date(today); cur.setUTCDate(cur.getUTCDate() - cur.getUTCDay() - 51 * 7);
    for (let w = 0; w < 52; w++) { const days = []; for (let d = 0; d < 7; d++) { const dt = new Date(cur); dt.setUTCDate(cur.getUTCDate() + d); days.push({ date: dt.toISOString().slice(0, 10), count: 0 }); } weeks.push({ days }); cur.setUTCDate(cur.getUTCDate() + 7); }
  }

  const flatDays = weeks.flatMap((w) => w.days);
  let streakNow = 0; for (let i = flatDays.length - 1; i >= 0; i--) { if (flatDays[i].count > 0) streakNow++; else if (i === flatDays.length - 1) continue; else break; }
  let longestNow = 0, runNow = 0; for (const d of flatDays) { runNow = d.count > 0 ? runNow + 1 : 0; longestNow = Math.max(longestNow, runNow); }
  const assets = join(ROOT, "assets");
  await mkdir(assets, { recursive: true });
  const write = async (name, svg) => writeFile(join(assets, name), svg, "utf8");
  const pic = (file, alt) => `<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="./assets/${file}-dark.svg">\n  <img src="./assets/${file}-light.svg" alt="${esc(alt)}">\n</picture>`;

  for (const [mode, p] of [["light", LIGHT], ["dark", DARK]]) {
    await write(`hero-${mode}.svg`, heroSvg(p, user, avatarUri, TAGLINE));
    if (chosen.length) await write(`header-repos-${mode}.svg`, headerSvg(p, "Selected Repositories", "01", chosen.length));
    await write(`header-activity-${mode}.svg`, headerSvg(p, "Contribution Activity", chosen.length ? "02" : "01"));
    if (SHOW_ACTIVITY) await write(`activity-${mode}.svg`, activitySvg(p, weeks, total, streakNow, longestNow, USERNAME));
    if (SHOW_LINKS) for (const [k, label, href] of LINKS) await write(`link-${k}-${mode}.svg`, linkSvg(p, k, label, href));
    for (const r of chosen) await write(`card-${slug(r.name)}-${mode}.svg`, cardSvg(p, r));
  }

  // Link buttons must be real anchors; an <img> alone is not clickable on GitHub.
  const linked = (file, alt, href) => `<a href="${esc(href)}">${pic(file, alt).replace(/\n\s*/g, "")}</a>`;
  const parts = [pic("hero", `${USERNAME} profile`), ""];
  if (SHOW_LINKS) { for (const [k, label, href] of LINKS) parts.push(linked(`link-${k}`, label, href)); parts.push(""); }
  if (chosen.length) {
    parts.push(pic("header-repos", "Selected Repositories"), "", "");
    // Real HTML table: a markdown table needs a header row, and <br> inside a cell breaks <picture>.
    const rows = [];
    for (let i = 0; i < chosen.length; i += 2) {
      const a = chosen[i], b = chosen[i + 1];
      const cellA = pic(`card-${slug(a.name)}`, a.name).replace(/\n\s*/g, "");
      const cellB = b ? pic(`card-${slug(b.name)}`, b.name).replace(/\n\s*/g, "") : "";
      rows.push(`<tr><td>${cellA}</td><td>${cellB}</td></tr>`);
    }
    parts.push("<table>", ...rows, "</table>", "");
  }
  if (SHOW_ACTIVITY) parts.push(pic("header-activity", "Contribution Activity"), "", pic("activity", `${USERNAME} activity`), "");
  await writeFile(join(ROOT, "README.md"), parts.join("\n").replace(/\n+$/, "\n"), "utf8");
  console.log(`InkForge: publicRepos=${user.publicRepos} wrote ${chosen.length} repo cards (${chosen.map((r) => r.name).join(", ") || "none"}), activity=${SHOW_ACTIVITY}, total=${total}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
