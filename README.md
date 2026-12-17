# 엔셈 (yensem) — 일본 생활·여행 계산기

일본에 사는 한국인과 일본 여행자를 위한 한국어 계산기 사이트입니다.
계산기 13개 · 가이드 글 19개 · 외부 라이브러리 0개

![](docs/home.jpg)

## 무엇을 계산하나

| 일본 생활 | 일본 여행 |
|---|---|
| 월급 실수령액 (사회보험·소득세·주민세) | 면세 환급 (2026년 11월 리펀드 방식) |
| 후루사토 납세 한도 | 소비세 10%·8% |
| 집 초기비용 | 환전 비교 (현금·트래블카드·신용카드) |
| **시급 · 심야/연장 수당** | 여행 경비 |
| **퇴직금 세금** | 여행 정산 (누가 누구에게 얼마) |
| 생활비 예산 · 엔화 송금 | 교통패스 본전 |

## 만든 방식
- **의존성 없는 정적 사이트**: `build.mjs` 하나가 `src/*.html` 을 읽어 공통 틀·메뉴·FAQ·검색엔진 정보(JSON-LD)·사이트맵·보안 헤더까지 만듭니다.
- **계산과 화면을 나눔**: 세금 계산은 화면을 모르는 순수 함수(`jp-tax.js`, `jp-work.js`)라서 그대로 테스트합니다.
- **개인정보 없음**: 입력한 값은 그 브라우저에만 남고, 밖으로 나가는 요청은 환율 조회뿐입니다.
- 다크 모드, 휴대폰 화면, 키보드·화면낭독기를 지원합니다.

## 실행
```bash
npm test          # 계산 검사
npm run build     # src → dist
npm run serve     # http://localhost:4321
npm run deploy    # Cloudflare Pages 에 올리기 (지금은 내려 둔 상태. site.config.json 의 siteUrl 먼저 확인)
```

## 폴더
```
site.config.json   사이트 이름 · 주소 · 메뉴 · 계산기 목록
build.mjs          src → dist 빌드 (sitemap.xml, robots.txt, _headers 자동 생성)
serve.mjs          로컬 미리보기 서버
src/
  _layout.html     모든 페이지 공통 틀
  *.html           생활 계산기 · travel/ 여행 계산기 · guide/ 가이드 글
  assets/jp-tax.js 세율·보험료율 (매년 업데이트)
  assets/jp-work.js 퇴직금 세금 · 시급 계산
test/              계산 검사 + 메뉴에 빠진 페이지가 없는지 검사
```

### 계산기를 더하려면
1. `src/이름.html` 맨 위 `<!--meta {...}-->` 에 제목·설명·FAQ·스크립트를 적습니다.
2. `site.config.json` 의 `tools` 와 `src/index.html` 에 넣습니다. (빠뜨리면 `npm test` 가 알려 줍니다)

## 매년 업데이트할 것 (안 하면 신뢰도 하락)

| 시기 | 내용 | 파일 |
|---|---|---|
| 2~3월 | 協会けんぽ 도도부현별 건강보험료율, 개호보험료율 | `src/assets/jp-tax.js` |
| 3~4월 | 고용보험료율, 子ども・子育て支援金率 | `src/assets/jp-tax.js` |
| 12월 | 세제 개정 (基礎控除·給与所得控除) | `src/assets/jp-tax.js` |
| 수시 | 면세 제도 변경 | `src/travel/menzei.html`, `src/guide/menzei-2026.html`, `src/assets/menzei.js` |

## 보안
- 인터넷에 올라가는 건 `dist/` 폴더뿐입니다. `src/`, 설정 파일, 맥의 다른 파일은 올라가지 않습니다.
- 보안 헤더는 빌드할 때 `dist/_headers`로 자동 생성됩니다 (CSP, X-Frame-Options 등). 애드센스를 켜면 CSP는 자동으로 빠집니다.
- `.wrangler/` 폴더는 업로드 도구의 캐시입니다. 지워도 되고 업로드되지 않습니다.
- ⚠️ `wrangler pages ...` 명령이 실패하면 업로드 도구가 `package.json`을 Workers 방식으로 바꾸고 `wrangler.jsonc`를 만들 수 있습니다. 그러면 `package.json`의 deploy 줄이 `pages deploy dist` 인지 확인하세요.
- 미리보기 서버(`serve.mjs`)는 이 맥 안(127.0.0.1)에서만 열리고, dist 밖 파일은 보여주지 않습니다.
