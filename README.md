# nuua-trade-restriction

외부 파트너 전달용 기획 문서. HTML 단일 파일 기준.

## 구성

| 경로 | 내용 |
| --- | --- |
| `docs/index.html` | 문서 목록 |
| `docs/trade-restriction/index.html` | 거래제한 시간 (23:50~00:10) 대응안 (네이버용), 초안 v0.10. 안 선택 근거만 정리(배경·선택안 비교·흐름 비교) |
| `docs/trade-restriction/content.json` | 같은 문서의 표 데이터 2개 |
| `docs/assets/table-render.js` | 표 데이터 → 표 렌더러 (공통 열 규칙) |
| `schema/content.schema.json` | 표 데이터 스키마 |
| `tests/docs.spec.ts` | Playwright 화면 검수 |
| `tests/schema.spec.ts` | 표 데이터 스키마 검수 |
| `.github/workflows/pages.yml` | 테스트 → GitHub Pages 배포 |

원문: Confluence "[협의] 거래제한 시간 대응안" v11 (https://nuuainc.atlassian.net/wiki/x/jACMGg)

## 로컬 보기

```bash
npm run serve
```

http://127.0.0.1:4173 접속.

## PDF로 저장
- Chrome에서 문서를 열고 Cmd+P → 대상 "PDF로 저장" → 저장
- 첫 페이지를 뺀 섹션 페이지의 탭을 누르면 해당 섹션 페이지로 이동. 용지·여백·배경색은 문서에 지정되어 있어 설정 불필요
- "시스템 대화상자를 사용하여 인쇄"나 Safari로 저장하면 링크가 빠질 수 있음

## 테스트

```bash
npm install
npm test
```

- 로컬: 설치된 Google Chrome 사용 / CI: Playwright Chromium 사용
- 데스크톱(1280×800)·모바일(Pixel 7) 각각 검사
- 검사 항목: 스크립트 오류, 가로 스크롤, noindex 메타, 흐름도 렌더링, 섹션 링크, 전체 화면 캡처(리포트 첨부)
- 외부 글꼴 요청은 테스트에서 차단

## 배포 (GitHub Pages)

- `main` push → 테스트 통과 시 `docs/` 폴더 배포
- PR → 테스트만 실행
- 최초 1회: 저장소 Settings → Pages → Source를 **GitHub Actions**로 설정

### 보안 확인 필요

- GitHub Pages 사이트는 저장소가 비공개여도 **URL을 아는 누구나 열람 가능**(Enterprise Cloud의 접근 제한 Pages 제외)
- `noindex` 메타로 검색 노출만 차단, 접근 차단 아님
- 외부 비공개가 필요하면 Enterprise 접근 제한 Pages 또는 사내 호스팅 검토

## 표 데이터 스키마

표 내용은 `content.json`에서만 수정합니다. HTML에는 `<div data-table="표 ID">` 자리표시만 둡니다.

| 열 종류 | 폭 | 용도 |
| --- | --- | --- |
| `label` | 160px | 항목명 (첫 열) |
| `id` | 64px | M1, Q1 등 식별자 (첫 열) |
| `text` | 남는 폭 균등 분배 | 본문 |
| `status` | 136px | 상태 배지 `{ "s": "ok·pr·tbd", "t": "표시 글자" }` 배열 |

- 열 폭은 열 종류로만 결정 → 문서 전체에서 같은 종류의 열이 같은 위치·폭으로 정렬
- 셀 문자열: `` `코드` ``, 줄바꿈 `\n` 지원
- 글머리 줄(`- `, `· `, `1. `, `①안: `)은 내어쓰기: 둘째 줄부터 본문 시작 위치에 맞춤
- 정렬은 공백 반복이 아닌 구조(머리·본문 분리)로 처리 → PC·모바일 동일
- 검사(`npm test`): 칸 수 = 열 수, 열 종류·배지 값, [M]·Q 참조 존재, 자리표시 1:1 대응, 실제 화면의 열 폭·시작/끝 위치 일치
- `content.json`은 fetch로 읽으므로 파일을 더블클릭해 열면 표가 보이지 않음 → `npm run serve` 사용

## 다음 할 일

- 흐름도 노드·엣지도 데이터로 분리
