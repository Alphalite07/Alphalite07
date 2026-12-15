#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────
// InkForge configuration generated in the studio
// Username : Alphalite07
// Tagline  : (profile bio)
// Repos P1 : inkforge, sumi, paper-planes, seal-press
// Repos P2 : (none)
// Stack    : (auto: repo topics / languages)
// Seal     : 7印   Activity: on   Stack: on   Links: on
// Edit the workflow env below (or repo Variables) to change them.
// ─────────────────────────────────────────────────────────────
/**
 * InkForge standalone generator — runs inside YOUR <username>/<username> repo.
 * Zero dependencies, zero external server. Writes static SVGs to ./assets and README.md.
 *
 * Config via env (set in the workflow or repo variables — see update-readme.yml):
 *   INKFORGE_USERNAME     GitHub username (defaults to repo owner)
 *   INKFORGE_TAGLINE      Custom hero tagline
 *   INKFORGE_REPOS        Page 1 comma-separated repo names (max 4); empty = pinned / top starred
 *   INKFORGE_REPOS_PAGE2  Page 2 comma-separated repo names (max 4)
 *   INKFORGE_ACTIVITY     "false" to hide the activity section
 *   INKFORGE_LINKS        "false" to hide link buttons
 *   INKFORGE_SHOW_STACK   "false" to hide the Languages & Stack section
 *   INKFORGE_STACK        Comma-separated tech stack chips; empty = repo topics / top languages
 *   INKFORGE_SEAL         Custom 1-2 char cinnabar seal glyph (default "印")
 *   INKFORGE_LINKEDIN     Optional LinkedIn URL or handle
 *   INKFORGE_TWITTER      Optional X / Twitter URL or @handle
 *   INKFORGE_EMAIL        Optional email address
 *   GITHUB_TOKEN          Provided automatically by Actions (needed for GraphQL activity & pinned)
 */

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const API = "https://api.github.com";
const USERNAME = (process.env.INKFORGE_USERNAME || process.env.GITHUB_REPOSITORY_OWNER || "octocat").replace(/^@/, "");
const TAGLINE = process.env.INKFORGE_TAGLINE || "";
const REPOS_ENV = (process.env.INKFORGE_REPOS || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 4);
const REPOS_PAGE2_ENV = (process.env.INKFORGE_REPOS_PAGE2 || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 4);
const SHOW_ACTIVITY = process.env.INKFORGE_ACTIVITY !== "false";
const SHOW_LINKS = process.env.INKFORGE_LINKS !== "false";
const SHOW_STACK = process.env.INKFORGE_SHOW_STACK !== "false";
const STACK_ENV = (process.env.INKFORGE_STACK || "").split(",").map((s) => s.trim()).filter(Boolean);
const SEAL = (process.env.INKFORGE_SEAL || "印").trim().slice(0, 2) || "印";
const LINKEDIN_ENV = process.env.INKFORGE_LINKEDIN || "";
const TWITTER_ENV = process.env.INKFORGE_TWITTER || "";
const EMAIL_ENV = process.env.INKFORGE_EMAIL || "";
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
const normalizeUrl = (raw) => { const s = String(raw || "").trim(); if (!s) return ""; return /^https?:\/\//i.test(s) ? s : `https://${s.replace(/^\/+/, "")}`; };
const normalizeEmail = (raw) => { const s = String(raw || "").trim(); if (!s) return ""; return /^mailto:/i.test(s) ? s : `mailto:${s}`; };
const normalizeTwitter = (raw) => { const s = String(raw || "").trim(); if (!s) return ""; if (/^https?:\/\//i.test(s)) return s; if (s.startsWith("@") || (!s.includes("/") && !s.includes("."))) return `https://x.com/${s.replace(/^@/, "")}`; return normalizeUrl(s); };
const normalizeLinkedIn = (raw) => { const s = String(raw || "").trim(); if (!s) return ""; if (/^https?:\/\//i.test(s)) return s; if (!s.includes("/") && !s.includes(".")) return `https://www.linkedin.com/in/${s}`; return normalizeUrl(s); };
// Accept "repo", "owner/repo" or "owner/repo.git" and compare case-insensitively.
const repoKey = (s) => String(s || "").trim().replace(/^\/+|\/+$/g, "").replace(/\.git$/i, "").split("/").pop().toLowerCase();

function fretCorner(color, s) {
  const u = s / 4;
  const horiz = `M0 0 H${s} V${u} H${s * 0.58} V${2 * u} H${s * 0.82} V${3 * u} H${s * 0.3}`;
  const vert = `M0 0 V${s} H${u} V${s * 0.58} H${2 * u} V${s * 0.82} H${3 * u} V${s * 0.3}`;
  return `<path d="${horiz}" fill="none" stroke="${color}" stroke-width="1.6"/><path d="${vert}" fill="none" stroke="${color}" stroke-width="1.6"/>`;
}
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
function stampDot(p, cx, cy, r = 4) {
  return `<g><circle cx="${cx}" cy="${cy}" r="${r}" fill="${p.accent}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.55}" fill="none" stroke="${p.bg}" stroke-width="0.8" opacity="0.7"/></g>`;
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

function heroSvg(p, user, avatarUri, tagline, sealGlyph = "印") {
  const W = 880, H = 260, tx = 232;
  const name = user.name || user.login;
  const lines = wrap(tagline || user.bio || "", 58, 2);
  const oct = (cx, cy, r) => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4; return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(" ");
  const avatar = avatarUri
    ? `<clipPath id="av"><polygon points="${oct(118, 118, 72)}"/></clipPath><image href="${avatarUri}" x="46" y="46" width="144" height="144" preserveAspectRatio="xMidYMid slice" clip-path="url(#av)"/>`
    : `<polygon points="${oct(118, 118, 72)}" fill="${p.bgAlt}"/><text x="118" y="134" text-anchor="middle" font-family="${SERIF}" font-size="44" font-weight="700" fill="${p.ink}">${esc((name[0] || "?").toUpperCase())}</text>`;
  const pill = (x, y, label, val) => `<g><rect x="${x}" y="${y}" width="118" height="34" rx="4" fill="${p.bgAlt}" stroke="${p.border}"/><text x="${x + 59}" y="${y + 15}" text-anchor="middle" font-family="${MONO}" font-size="13" font-weight="700" fill="${p.ink}">${esc(val)}</text><text x="${x + 59}" y="${y + 28}" text-anchor="middle" font-family="${SERIF}" font-size="9" letter-spacing="1.5" fill="${p.muted}">${esc(label.toUpperCase())}</text></g>`;
  const meta = [user.location, (user.blog || "").replace(/^https?:\/\//, "")].filter(Boolean).join("   ·   ");
  const hasBio = lines.length > 0;
  const metaY = hasBio ? 152 : 118;
  const pillsY = hasBio ? 168 : (meta ? 136 : 120);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${frame(p, W, H, "hero")}${mountains(p, W, H)}${avatar}<polygon points="${oct(118, 118, 79)}" fill="none" stroke="${p.border}" stroke-width="1.5"/><text x="${tx}" y="66" font-family="${SERIF}" font-size="34" font-weight="700" fill="${p.ink}">${esc(trunc(name, 28))}</text><text x="${tx}" y="90" font-family="${MONO}" font-size="15" fill="${p.accent}">@${esc(user.login)}</text>${lines.map((l, i) => `<text x="${tx}" y="${118 + i * 20}" font-family="${SANS}" font-size="14.5" fill="${p.muted}">${esc(l)}</text>`).join("")}${meta ? `<text x="${tx}" y="${metaY}" font-family="${MONO}" font-size="11.5" fill="${p.muted}">${esc(trunc(meta, 64))}</text>` : ""}${pill(tx, pillsY, "Stars", compact(user.totalStars || 0))}${pill(tx + 130, pillsY, "Public Repos", compact(user.publicRepos || 0))}${pill(tx + 260, pillsY, "Followers", compact(user.followers || 0))}${seal(W - 92, 30, 46, sealGlyph, p.accent, p.bg)}${fretCorners(p, 0, 0, W, H, 12, 30)}</svg>`;
}
function headerSvg(p, title, index, count) {
  const W = 880, H = 48;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${p.bg}"/><line x1="0" y1="38" x2="${W}" y2="38" stroke="${p.border}"/><line x1="0" y1="41" x2="${W}" y2="41" stroke="${p.borderSoft}"/>${seal(16, 7, 34, String(index).padStart(2, "0").slice(-2), p.accent, p.bg)}<text x="76" y="30" font-family="${SERIF}" font-size="19" font-weight="700" fill="${p.ink}">${esc(trunc(title, 44))}</text>${count ? `<text x="${W - 18}" y="29" text-anchor="end" font-family="${MONO}" font-size="11" fill="${p.faint}">${esc(String(count))} items</text>` : ""}</svg>`;
}
function cardSvg(p, repo) {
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
  linkedin: '<rect x="-6" y="-6" width="12" height="12" rx="2" fill="none" stroke="COLOR" stroke-width="1.5"/><circle cx="-2.5" cy="-2.2" r="1" fill="COLOR"/><path d="M-2.5 -0.2 V3.5 M0.5 3.5 V-0.2 C0.5 -1.4 3.5 -1.4 3.5 0.5 V3.5" fill="none" stroke="COLOR" stroke-width="1.4" stroke-linecap="round"/>',
  twitter: '<path d="M-5.5 -5.5 L5.5 5.5 M5.5 -5.5 L-1 1 M1 -1 L-5.5 5.5" fill="none" stroke="COLOR" stroke-width="1.6" stroke-linecap="round"/>',
  email: '<rect x="-6.5" y="-4.5" width="13" height="9" rx="1.5" fill="none" stroke="COLOR" stroke-width="1.5"/><path d="M-6 -4 L0 1 L6 -4" fill="none" stroke="COLOR" stroke-width="1.4" stroke-linejoin="round"/>',
};
function linkSvg(p, kind, label, href) {
  const text = trunc(label || kind, 40);
  const w = Math.round(16 + 18 + (text.length + 2) * 6.9) + 14, h = 34;
  const icon = (LINK_ICONS[kind] || LINK_ICONS.repo).replace(/COLOR/g, p.accent);
  const inner = `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="4" fill="${p.bgAlt}" stroke="${p.border}" stroke-width="1.2"/><g transform="translate(19 ${h / 2})">${icon}</g><text x="34" y="${h / 2 + 4}" font-family="${MONO}" font-size="12" fill="${p.ink}">${esc(text)}</text><circle cx="${w - 12}" cy="${h / 2}" r="2.2" fill="${p.accent}"/>`;
  const body = href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>` : inner;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
}
function moreToggleSvg(p, count) {
  const n = Math.max(1, Math.min(99, Math.round(count || 1)));
  const noun = n === 1 ? "REPOSITORY" : "REPOSITORIES";
  const label = `PAGE 2 · +${n} MORE ${noun}`;
  const h = 36, w = Math.round(28 + label.length * 6.8 + 26);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="4" fill="${p.bgAlt}" stroke="${p.border}" stroke-width="1.2"/>${stampDot(p, 16, h / 2, 3)}<text x="28" y="${h / 2 + 4}" font-family="${MONO}" font-size="11.5" font-weight="700" letter-spacing="0.4" fill="${p.ink}">${esc(label)}</text><text x="${w - 15}" y="${h / 2 + 4.5}" text-anchor="middle" font-family="${MONO}" font-size="14" font-weight="700" fill="${p.accent}">›</text></svg>`;
}
function computeLanguages(repos) {
  const counts = new Map();
  const src = repos.filter((r) => !r.fork && r.language);
  const pool = src.length ? src : repos.filter((r) => r.language);
  for (const r of pool) counts.set(r.language, (counts.get(r.language) || 0) + 1);
  const total = Array.from(counts.values()).reduce((a, b) => a + b, 0);
  if (!total) return [];
  return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, count]) => ({
    name, count, pct: Math.max(1, Math.round((count / total) * 100)), color: LANG[name] || "#8A8172",
  }));
}
function deriveChips(repos, custom, langs) {
  if (custom && custom.length) return custom.slice(0, 12);
  const tc = new Map();
  const src = repos.filter((r) => !r.fork);
  const pool = src.length ? src : repos;
  for (const r of pool) for (const t of (r.topics || [])) { const k = String(t).trim(); if (k) tc.set(k, (tc.get(k) || 0) + 1); }
  if (tc.size > 0) return Array.from(tc.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8).map(([t]) => t);
  return langs.slice(0, 6).map((l) => l.name);
}
function stackSvg(p, langs, chips) {
  const W = 880, FRET_INSET = 6, FRET_SIZE = 14, BOUND = FRET_INSET + FRET_SIZE, PAD_X = BOUND + 12, PAD_Y = BOUND + 12;
  const leftX = PAD_X, leftW = 424, dividerX = leftX + leftW + 20, rightX = dividerX + 20, rightW = W - PAD_X - rightX;
  const headingY = PAD_Y + 8, barY = headingY + 12, barH = 10;
  const totalCount = langs.reduce((s, l) => s + l.count, 0) || 1;
  let barSegs = "";
  if (langs.length) {
    let cx = leftX;
    langs.forEach((l, i) => {
      const segW = i === langs.length - 1 ? leftX + leftW - cx : Math.max(4, Math.round((l.count / totalCount) * leftW));
      barSegs += `<rect x="${cx}" y="${barY}" width="${Math.max(0, segW)}" height="${barH}" fill="${l.color}"/>`;
      cx += segW;
    });
  } else {
    barSegs = `<rect x="${leftX}" y="${barY}" width="${leftW}" height="${barH}" fill="${p.borderSoft}"/>`;
  }
  const legendY0 = barY + barH + 22, colW = 212, rowH = 22;
  let legend = "";
  if (langs.length) {
    langs.forEach((l, idx) => {
      const col = idx % 2, row = Math.floor(idx / 2), lx = leftX + col * colW, ly = legendY0 + row * rowH;
      legend += `<circle cx="${lx + 5}" cy="${ly - 4}" r="4.5" fill="${l.color}"/><text x="${lx + 16}" y="${ly}" font-family="${MONO}" font-size="11.5" fill="${p.ink}">${esc(trunc(l.name, 16))}</text><text x="${lx + colW - 14}" y="${ly}" text-anchor="end" font-family="${MONO}" font-size="11" fill="${p.faint}">${l.pct}%</text>`;
    });
  } else {
    legend = `<text x="${leftX}" y="${legendY0}" font-family="${MONO}" font-size="11.5" fill="${p.faint}">No language data available</text>`;
  }
  const legendRows = Math.max(1, Math.ceil(langs.length / 2));
  const legendBottom = legendY0 + (legendRows - 1) * rowH + 4;
  const chipH = 24, chipGapX = 8, chipGapY = 8;
  let cx = rightX, cy = barY, chipRows = 1, chipsSvg = "";
  const effectiveChips = chips.length ? chips : ["Open Source"];
  for (const raw of effectiveChips.slice(0, 12)) {
    const label = trunc(raw, 22), chipW = Math.min(rightW, Math.round(label.length * 6.7 + 26));
    if (cx > rightX && cx + chipW > rightX + rightW) { if (chipRows >= 4) break; cx = rightX; cy += chipH + chipGapY; chipRows++; }
    chipsSvg += `<g><rect x="${cx}" y="${cy}" width="${chipW}" height="${chipH}" rx="3" fill="${p.bgAlt}" stroke="${p.border}" stroke-width="1"/><circle cx="${cx + 10}" cy="${cy + chipH / 2}" r="2.2" fill="${p.accent}"/><text x="${cx + 18}" y="${cy + 15.5}" font-family="${MONO}" font-size="11" fill="${p.ink}">${esc(label)}</text></g>`;
    cx += chipW + chipGapX;
  }
  const chipsBottom = cy + chipH;
  const H = Math.max(162, Math.ceil(Math.max(legendBottom, chipsBottom) + PAD_Y));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${frame(p, W, H, "stk")}<text x="${leftX}" y="${headingY}" font-family="${MONO}" font-size="10.5" font-weight="700" letter-spacing="1.4" fill="${p.muted}">TOP LANGUAGES</text>${stampDot(p, leftX + 108, headingY - 4, 2.5)}<clipPath id="stk-bar"><rect x="${leftX}" y="${barY}" width="${leftW}" height="${barH}" rx="3"/></clipPath><g clip-path="url(#stk-bar)">${barSegs}</g>${legend}<line x1="${dividerX}" y1="${PAD_Y}" x2="${dividerX}" y2="${H - PAD_Y}" stroke="${p.borderSoft}" stroke-width="1"/><text x="${rightX}" y="${headingY}" font-family="${MONO}" font-size="10.5" font-weight="700" letter-spacing="1.4" fill="${p.muted}">TECH STACK &amp; TOOLS</text>${chipsSvg}${fretCorners(p, 0, 0, W, H, FRET_INSET, FRET_SIZE)}</svg>`;
}
function activitySvg(p, weeksInput, total, streak = 0, longest = 0, username = USERNAME) {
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
  user.publicRepos = Math.max(Number(user.public_repos) || 0, allRepos.length);

  // GraphQL: fetch activity calendar + pinned items when GITHUB_TOKEN is present.
  let weeks = [], total = 0, pinnedNames = [];
  if (TOKEN) {
    try {
      const q = `query($l:String!){user(login:$l){pinnedItems(first:6,types:REPOSITORY){nodes{...on Repository{name}}}contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
      const res = await fetch(`${API}/graphql`, { method: "POST", headers: HEADERS, body: JSON.stringify({ query: q, variables: { l: USERNAME } }) });
      const data = (await res.json())?.data?.user;
      const cal = data?.contributionsCollection?.contributionCalendar;
      if (cal) { weeks = cal.weeks.map((w) => ({ days: w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })) })); total = cal.totalContributions; }
      const pNodes = data?.pinnedItems?.nodes;
      if (Array.isArray(pNodes)) pinnedNames = pNodes.map((n) => String(n?.name || "").toLowerCase()).filter(Boolean);
    } catch {}
  }

  const findRepo = (want) => {
    const key = repoKey(want);
    if (!key) return null;
    return allRepos.find((r) => String(r.name).toLowerCase() === key)
      || allRepos.find((r) => String(r.full_name || "").toLowerCase() === String(want).trim().toLowerCase())
      || allRepos.find((r) => slug(r.name) === slug(key))
      || null;
  };
  const resolveList = async (wants, exclude = new Set()) => {
    const out = [];
    for (const want of wants) {
      let hit = findRepo(want);
      if (!hit && repoKey(want) && !repoNames.has(repoKey(want))) {
        try { hit = await gh(`/repos/${encodeURIComponent(USERNAME)}/${encodeURIComponent(repoKey(want))}`); } catch { hit = null; }
      }
      if (hit && !exclude.has(hit.name) && !out.some((r) => r.name === hit.name)) out.push(hit);
    }
    return out;
  };

  const picked = await resolveList(REPOS_ENV);
  const pickedNames = new Set(picked.map((r) => r.name));
  const pickedPage2 = await resolveList(REPOS_PAGE2_ENV, pickedNames);

  // Auto-select: exclude profile repo (username/username), forks, archived; prefer pinned -> stars -> recent push.
  const uLower = USERNAME.toLowerCase();
  const autoPool = allRepos.filter((r) => String(r.name).toLowerCase() !== uLower && !r.fork && !r.archived);
  const fallbackPool = allRepos.filter((r) => String(r.name).toLowerCase() !== uLower);
  const pool = autoPool.length ? autoPool : fallbackPool.length ? fallbackPool : allRepos;
  const sorted = [...pool].sort((a, b) => {
    const pa = pinnedNames.indexOf(String(a.name).toLowerCase());
    const pb = pinnedNames.indexOf(String(b.name).toLowerCase());
    if (pa !== -1 || pb !== -1) {
      if (pa === -1) return 1;
      if (pb === -1) return -1;
      return pa - pb;
    }
    return (b.stargazers_count || 0) - (a.stargazers_count || 0) || +new Date(b.pushed_at || b.updated_at || 0) - +new Date(a.pushed_at || a.updated_at || 0);
  });

  const chosen = (picked.length ? picked : sorted).slice(0, 4);
  const page2 = pickedPage2.filter((r) => !chosen.some((c) => c.name === r.name)).slice(0, 4);

  user.totalStars = allRepos.reduce((s, r) => s + (r.stargazers_count || 0), 0);
  const SITE = normalizeUrl(user.blog || "");
  const LINKS = [
    ["github", "GitHub", `https://github.com/${USERNAME}`],
    ["website", "Website", SITE || `https://github.com/${USERNAME}`],
    ["repos", "Repositories", `https://github.com/${USERNAME}?tab=repositories`],
  ];
  const li = normalizeLinkedIn(LINKEDIN_ENV); if (li) LINKS.push(["linkedin", "LinkedIn", li]);
  const tw = normalizeTwitter(TWITTER_ENV); if (tw) LINKS.push(["twitter", "X", tw]);
  const em = normalizeEmail(EMAIL_ENV); if (em) LINKS.push(["email", "Email", em]);

  if (!weeks.length) {
    const today = new Date(); today.setUTCHours(0,0,0,0);
    const cur = new Date(today); cur.setUTCDate(cur.getUTCDate() - cur.getUTCDay() - 51 * 7);
    for (let w = 0; w < 52; w++) { const days = []; for (let d = 0; d < 7; d++) { const dt = new Date(cur); dt.setUTCDate(cur.getUTCDate() + d); days.push({ date: dt.toISOString().slice(0, 10), count: 0 }); } weeks.push({ days }); cur.setUTCDate(cur.getUTCDate() + 7); }
  }

  const flatDays = weeks.flatMap((w) => w.days);
  let streakNow = 0; for (let i = flatDays.length - 1; i >= 0; i--) { if (flatDays[i].count > 0) streakNow++; else if (i === flatDays.length - 1) continue; else break; }
  let longestNow = 0, runNow = 0; for (const d of flatDays) { runNow = d.count > 0 ? runNow + 1 : 0; longestNow = Math.max(longestNow, runNow); }

  const langs = computeLanguages(allRepos);
  const chips = deriveChips(allRepos, STACK_ENV, langs);

  let secNum = 1;
  const nextIndex = () => String(secNum++).padStart(2, "0");
  const idxRepos = chosen.length ? nextIndex() : null;
  const idxStack = SHOW_STACK ? nextIndex() : null;
  const idxActivity = SHOW_ACTIVITY ? nextIndex() : null;

  const assets = join(ROOT, "assets");
  await mkdir(assets, { recursive: true });
  const write = async (name, svg) => writeFile(join(assets, name), svg, "utf8");
  const pic = (file, alt, width) => `<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="./assets/${file}-dark.svg">\n  <img src="./assets/${file}-light.svg" alt="${esc(alt)}"${width ? ` width="${width}"` : ""}>\n</picture>`;

  for (const [mode, p] of [["light", LIGHT], ["dark", DARK]]) {
    await write(`hero-${mode}.svg`, heroSvg(p, user, avatarUri, TAGLINE, SEAL));
    if (chosen.length) {
      const countLabel = page2.length ? `${chosen.length} + ${page2.length}` : chosen.length;
      await write(`header-repos-${mode}.svg`, headerSvg(p, "Selected Repositories", idxRepos, countLabel));
    }
    if (page2.length) await write(`more-repos-${mode}.svg`, moreToggleSvg(p, page2.length));
    if (SHOW_STACK) {
      await write(`header-stack-${mode}.svg`, headerSvg(p, "Languages & Stack", idxStack));
      await write(`stack-${mode}.svg`, stackSvg(p, langs, chips));
    }
    if (SHOW_ACTIVITY) {
      await write(`header-activity-${mode}.svg`, headerSvg(p, "Contribution Activity", idxActivity));
      await write(`activity-${mode}.svg`, activitySvg(p, weeks, total, streakNow, longestNow, USERNAME));
    }
    if (SHOW_LINKS) for (const [k, label, href] of LINKS) await write(`link-${k}-${mode}.svg`, linkSvg(p, k, label, href));
    for (const r of [...chosen, ...page2]) await write(`card-${slug(r.name)}-${mode}.svg`, cardSvg(p, r));
  }

  const linked = (file, alt, href, width) => `<a href="${esc(href)}">${pic(file, alt, width).replace(/\n\s*/g, "")}</a>`;
  const repoHref = (r) => r.html_url || `https://github.com/${USERNAME}/${r.name}`;
  const appendGrid = (parts, list) => {
    for (let i = 0; i < list.length; i += 2) {
      const a = list[i], b = list[i + 1];
      parts.push("<p>", linked(`card-${slug(a.name)}`, a.name, repoHref(a), "49%"));
      if (b) parts.push(linked(`card-${slug(b.name)}`, b.name, repoHref(b), "49%"));
      parts.push("</p>", "");
    }
  };

  const parts = [pic("hero", `${USERNAME} profile`), ""];
  if (SHOW_LINKS) { for (const [k, label, href] of LINKS) parts.push(linked(`link-${k}`, label, href)); parts.push(""); }
  if (chosen.length) {
    parts.push(pic("header-repos", "Selected Repositories"), "", "");
    appendGrid(parts, chosen);
    if (page2.length) {
      const toggle = pic("more-repos", "Show Page 2 repositories").replace(/\n\s*/g, "");
      parts.push("<details>", `<summary>${toggle}</summary>`, "");
      appendGrid(parts, page2);
      parts.push("</details>", "");
    }
    parts.push("");
  }
  if (SHOW_STACK) parts.push(pic("header-stack", "Languages & Stack"), "", pic("stack", `${USERNAME} languages and stack`), "", "");
  if (SHOW_ACTIVITY) parts.push(pic("header-activity", "Contribution Activity"), "", pic("activity", `${USERNAME} activity`), "");
  await writeFile(join(ROOT, "README.md"), parts.join("\n").replace(/\n+$/, "\n"), "utf8");
  console.log(`InkForge: publicRepos=${user.publicRepos} p1=[${chosen.map((r) => r.name).join(", ")}] p2=[${page2.map((r) => r.name).join(", ")}] stack=${SHOW_STACK} activity=${SHOW_ACTIVITY} total=${total}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
