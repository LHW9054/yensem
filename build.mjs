#!/usr/bin/env node
// 의존성 없는 정적 사이트 빌더.
// 사용법: node build.mjs [https://내도메인.com]
//   src/*.html  →  dist/<이름>/index.html  (깔끔한 URL: /tedori/)
//   각 페이지 맨 위의 <!--meta {...JSON...}--> 로 제목·설명·FAQ·스크립트를 지정합니다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf8'));
const siteUrl = (process.argv[2] || process.env.SITE_URL || cfg.siteUrl).replace(/\/+$/, '');
const SRC = path.join(root, 'src');
const DIST = path.join(root, 'dist');

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });
fs.cpSync(path.join(SRC, 'assets'), path.join(DIST, 'assets'), { recursive: true });
// src/public 안의 파일은 그대로 사이트 맨 위(/)에 복사됩니다 (검색엔진 확인 파일 등)
if (fs.existsSync(path.join(SRC, 'public'))) fs.cpSync(path.join(SRC, 'public'), DIST, { recursive: true });

const layout = fs.readFileSync(path.join(SRC, '_layout.html'), 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const stripTags = (s) => String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const fill = (tpl, vars) => tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('_') || e.name === 'assets' || e.name === 'public') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

const today = new Date().toISOString().slice(0, 10);
const year = String(new Date().getFullYear());
const common = {
  siteName: esc(cfg.siteName),
  siteUrl,
  tagline: esc(cfg.tagline),
  contactEmail: esc(cfg.contactEmail),
  // 검색엔진 소유 확인: site.config.json 의 googleVerification / naverVerification 에 코드만 넣으면 됩니다.
  verifyMeta: [
    cfg.googleVerification && `<meta name="google-site-verification" content="${esc(cfg.googleVerification)}">`,
    cfg.naverVerification && `<meta name="naver-site-verification" content="${esc(cfg.naverVerification)}">`,
  ].filter(Boolean).join('\n'),
  contactLink: cfg.contactEmail ? `<a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a>` : '(문의 이메일 준비 중)',
  themeColor: cfg.themeColor,
  year,
  // 제휴 링크: site.config.json 의 "affiliates" 에 넣으면 본문의 {{affiliates}} 자리에 표시됩니다.
  affiliates: cfg.affiliates?.length
    ? `<section class="affiliates"><h2>여행 준비 추천</h2><div class="card-grid">${cfg.affiliates
        .map((a) => `<a class="card" href="${esc(a.url)}" rel="sponsored nofollow noopener" target="_blank"><strong>${esc(a.title)}</strong><span>${esc(a.desc || '')}</span></a>`)
        .join('')}</div><p class="muted" style="font-size:.8rem">일부 링크는 제휴 링크이며, 이용 시 사이트가 수수료를 받을 수 있습니다.</p></section>`
    : '',
};

const adsense = cfg.adsenseClient
  ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(cfg.adsenseClient)}" crossorigin="anonymous"></script>`
  : '';

const sitemap = [];

for (const file of walk(SRC)) {
  const rel = path.relative(SRC, file).split(path.sep).join('/');
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^<!--meta\s*([\s\S]*?)-->\s*/);
  if (!m) throw new Error(`meta 주석이 없습니다: ${rel}`);
  const meta = JSON.parse(m[1]);
  const body = raw.slice(m[0].length);

  const is404 = rel === '404.html';
  let p = rel.replace(/\.html$/, '').replace(/(^|\/)index$/, '');
  const urlPath = is404 ? '/404.html' : p ? `/${p}/` : '/';
  const canonical = siteUrl + urlPath;

  const nav = cfg.nav
    .map(([href, label]) => `<a href="${href}"${urlPath.startsWith(href) && href !== '/' ? ' aria-current="page"' : ''}>${esc(label)}</a>`)
    .join('');

  const related = meta.tool
    ? `<section class="related"><h2>${meta.section === 'travel' ? '다른 여행 계산기' : '다른 생활 계산기'}</h2><div class="card-grid">${cfg.tools
        .filter((t) => t.href !== urlPath && (t.section || 'life') === (meta.section || 'life'))
        .map((t) => `<a class="card" href="${t.href}"><strong>${esc(t.title)}</strong><span>${esc(t.desc)}</span></a>`)
        .join('')}</div><p style="margin-top:12px"><a href="${meta.section === 'travel' ? '/' : '/travel/'}">${meta.section === 'travel' ? '일본 생활 계산기도 보기 →' : '일본 여행 계산기도 보기 →'}</a></p></section>`
    : '';

  const faqList = meta.faq || [];
  const faq = faqList.length
    ? `<section class="faq"><h2>자주 묻는 질문</h2>${faqList
        .map(([q, a]) => `<details><summary>${esc(q)}</summary><div>${a}</div></details>`)
        .join('')}</section>`
    : '';

  const ld = [];
  if (urlPath === '/') ld.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: cfg.siteName, url: siteUrl + '/' });
  if (faqList.length)
    ld.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqList.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: stripTags(a) } })),
    });
  const jsonld = ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n');

  const scripts = (meta.scripts || []).map((s) => `<script type="module" src="${s}"></script>`).join('\n');
  const title = urlPath === '/' ? meta.title : `${meta.title} | ${cfg.siteName}`;

  const html = fill(layout, {
    ...common,
    title: esc(title),
    description: esc(meta.description),
    canonical,
    robots: is404 || meta.noindex ? 'noindex' : 'index,follow',
    nav,
    content: fill(body, common),
    related,
    faq,
    jsonld,
    scripts,
    adsense,
  });

  const outFile = urlPath === '/' ? path.join(DIST, 'index.html') : is404 ? path.join(DIST, '404.html') : path.join(DIST, p, 'index.html');
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, html);
  if (!is404 && !meta.noindex) sitemap.push(canonical);
}

fs.writeFileSync(
  path.join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap
    .sort()
    .map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`
);
// 보안 헤더 (Cloudflare Pages 의 _headers 파일)
// - CSP: 이 사이트 파일 + 환율 API 만 허용. 애드센스를 켜면 광고가 여러 도메인을 쓰므로 CSP 는 빼고 나머지만 적용합니다.
const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self' https://api.frankfurter.dev https://api.frankfurter.app",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');
const headers = [
  '/*',
  '  X-Content-Type-Options: nosniff',
  '  X-Frame-Options: DENY',
  '  Referrer-Policy: strict-origin-when-cross-origin',
  '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
  '  Cross-Origin-Opener-Policy: same-origin',
  '  Strict-Transport-Security: max-age=31536000',
  ...(cfg.adsenseClient ? [] : [`  Content-Security-Policy: ${csp}`]),
];
fs.writeFileSync(path.join(DIST, '_headers'), headers.join('\n') + '\n');
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`);
if (cfg.adsenseClient) {
  const pub = cfg.adsenseClient.replace(/^ca-/, '');
  fs.writeFileSync(path.join(DIST, 'ads.txt'), `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n`);
}

console.log(`빌드 완료: ${sitemap.length}개 페이지 → dist/  (사이트 주소: ${siteUrl})`);
