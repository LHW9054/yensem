# 엔셈 (yensem) — 일본 생활·여행 계산기

> 🤖 Claude 와 함께 만든 프로젝트 · 2026-11 시작 · 위치: `~/Desktop/DEV/yensem` · 공개 주소: https://yensem.pages.dev (예전 주소 ilboncalc.pages.dev 는 자동으로 이쪽으로 이동)

일본에 사는 한국인 + 일본 여행자를 위한 계산기 사이트 (생활 계산기는 `/`, 여행 계산기는 `/travel/`).
의존성 없는 정적 사이트라서 `node`만 있으면 됩니다.

> 이전의 `../nihon-life-calc`, `../nihon-travel-calc` 두 폴더를 이 폴더 하나로 합쳤습니다.

## 폴더 구조

```
site.config.json   ← 사이트 이름, 도메인, 애드센스 ID, 메뉴 (여기만 고치면 됨)
build.mjs          ← src → dist 빌드 (sitemap.xml, robots.txt, ads.txt 자동 생성)
serve.mjs          ← 로컬 미리보기 서버
src/
  _layout.html     ← 모든 페이지 공통 틀 (헤더/푸터)
  *.html           ← 페이지 (맨 위 <!--meta {...}--> 에 제목·설명·FAQ)
  guide/           ← 가이드 글 (애드센스 승인·검색 유입용)
  assets/jp-tax.js ← 세율·보험료율 (매년 업데이트 필요)
dist/              ← 빌드 결과 (이 폴더를 업로드)
```

## 로컬에서 보기

```bash
node build.mjs && node serve.mjs
```
→ http://localhost:4321

배포(인터넷에 올리기): `npm run deploy` → https://yensem.pages.dev

## 공개하기 (처음 한 번)

### 1. 도메인 구입 (아직 안 함)
연 1~2만 원 정도. 후보: `yensem.com` (2026-11-28 기준 비어 있음).
Cloudflare Registrar에서 사면 아래 배포와 연결이 가장 쉽습니다.

### 2. 설정 파일 수정
`site.config.json`:
- `siteUrl`: 산 도메인 (`https://yensem.com`)
- `contactEmail`: 사이트 전용 이메일 (개인 메일 말고 새로 만든 Gmail 권장)

### 3. Cloudflare Pages에 배포 (무료)
1. Cloudflare 가입 → **Workers & Pages → Create → Pages → Upload assets**
2. `node build.mjs` 실행 후 생성된 **`dist` 폴더를 통째로 드래그**
3. **Custom domains**에서 산 도메인 연결

수정할 때마다: `node build.mjs` → Cloudflare에서 새 배포로 `dist` 다시 업로드.
(나중에 GitHub에 올리면 자동 배포도 가능: 빌드 명령 `node build.mjs`, 출력 폴더 `dist`)

### 4. 검색엔진 등록 ✅ (2026-11-28 yensem 주소로 구글·네이버 완료)
- **Google Search Console**: 사이트 등록 → `https://도메인/sitemap.xml` 제출
- **네이버 서치어드바이저**: 한국인 대상이라 꼭 등록 → 사이트맵 제출

### 5. 애드센스 신청
1. 페이지가 검색에 몇 개 잡히고 가이드 글이 10개쯤 되면 신청 (너무 빨리 하면 ‘가치 없는 콘텐츠’로 거절되기 쉬움)
2. 신청 계정·수익 받을 계좌는 **같은 명의**여야 함
3. 승인되면 `site.config.json`의 `adsenseClient`에 `ca-pub-XXXXXXXX` 입력 → 빌드 → 재배포
   (광고 스크립트와 `ads.txt`가 자동으로 들어갑니다. 광고 위치는 애드센스 ‘자동 광고’로 설정)

### 6. 제휴 링크 (여행 계산기 첫 화면)
`site.config.json`의 `"affiliates"`에 추가하면 `/travel/` 화면에 ‘여행 준비 추천’ 박스가 생깁니다:
```json
"affiliates": [
  { "title": "일본 eSIM", "desc": "도착하자마자 바로 인터넷", "url": "제휴 링크" }
]
```

## 매년 업데이트할 것 (안 하면 신뢰도 하락)

| 시기 | 내용 | 파일 |
|---|---|---|
| 2~3월 | 協会けんぽ 도도부현별 건강보험료율, 개호보험료율 | `src/assets/jp-tax.js` |
| 3~4월 | 고용보험료율, 子ども・子育て支援金率 | `src/assets/jp-tax.js` |
| 12월 | 세제 개정 (基礎控除·給与所得控除) | `src/assets/jp-tax.js` |
| 수시 | 면세 제도 변경 | `src/travel/menzei.html`, `src/guide/menzei-2026.html`, `src/assets/menzei.js` |

## 트래픽 늘리기 아이디어
- 가이드 글을 꾸준히 추가 (예: 일본 연말정산 하는 법, 원천징수표 읽는 법, 일본 퇴직금 세금, iDeCo/NISA 기초, 일본 이직 시 건강보험)
- 계산기 추가 (예: 일본 퇴직금 세금, 일본 육아휴직 급여, 아르바이트 103만/178만 벽)
- 검색 콘솔에서 어떤 검색어로 들어오는지 보고, 그 주제의 글을 더 쓰기

## 보안 메모 (2026-11 점검)
- 인터넷에 올라가는 건 `dist/` 폴더뿐입니다. `src/`, 설정 파일, 맥의 다른 파일은 올라가지 않습니다.
- 보안 헤더는 빌드할 때 `dist/_headers`로 자동 생성됩니다 (CSP, X-Frame-Options 등). 애드센스를 켜면 CSP는 자동으로 빠집니다.
- Cloudflare 로그인 정보는 이 맥의 `~/Library/Preferences/.wrangler/` 에만 있고(본인만 읽기 가능), 프로젝트 폴더에는 없습니다.
- `.wrangler/` 폴더는 업로드 도구의 캐시입니다. 지워도 되고 업로드되지 않습니다.
- ⚠️ `wrangler pages ...` 명령이 실패하면 업로드 도구가 `package.json`을 Workers 방식으로 바꾸고 `wrangler.jsonc`를 만들 수 있습니다. 그러면 `package.json`의 deploy 줄이 `pages deploy dist` 인지 확인하세요.
- 미리보기 서버(`serve.mjs`)는 이 맥 안(127.0.0.1)에서만 열리고, dist 밖 파일은 보여주지 않습니다.
