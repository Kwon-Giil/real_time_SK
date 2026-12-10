# 인수인계 문서 (과제 5 — 7개 항목 규격)

## 1. 목표
- 정적 호스팅(GitHub Pages) 기반 **오늘의 진짜 정보판(`real_time_SK`)**을 기존 드롭다운(`#signalSelect`) 방식에서 **상단 5종 티커 카드 스트립 UI**로 개편하고, 신규 공개 지표 2종(`eur-krw`, `seoul-pm25`) 추가·반응형 카드 디스플레이·검사실(`#replayPanel`) 진입 버튼 톤다운을 반영해 고정 검사 10개(`TC-01`~`TC-10`)를 모두 통과시킨다.

## 2. 현재 상태
- **저장소 버전 ID (AI A 중단 시점 commit SHA)**: `[GitHub 푸시 후 실제 40자리 commit SHA 입력]`
- **AI A 구현 완료 항목**:
  - `index.html`, `style.css`, `app.js`에서 `#signalSelect` 드롭다운을 제거하고, `#tickerStrip` 상단 5종 티커 카드 스트립(`usd-krw`, `jpy-krw-100`, `eur-krw`, `seoul-temperature-c`, `seoul-pm25`)과 `Promise.allSettled` 병렬 조회·SVG 스파크라인·카드 클릭 전환을 구현함.
  - 상단 헤더의 큰 2분할 테스트 탭(`.mode-tabs`)을 제거하고, 하단 푸터(`.app-footer`)의 작은 보조 버튼(`#tabReplay`: `검증 모드 (Fixture · Mock Clock)`) 및 검사실 내 복귀 버튼(`#tabLive`)으로 톤다운함.
  - 상단 `전체 현재값 새로고침`(`#btnRefreshAll`)과 하단 `오늘 일별 기록 저장 / 갱신`(`#btnLiveFetch`) 역할을 분리함.
- **계획된 작업 중단 지점**:
  - 데스크톱(`1280px`) 5열 티커 카드 레이아웃까지 구현하고, **태블릿/모바일(`<= 1023px`, `<= 560px`) 반응형 티커 카드 디스플레이 및 `.delta-box` 정렬 보완** 직전에 작업을 중단함.

## 3. 실행 명령
새 작업 디렉터리에서 아래 명령으로 동일하게 클론·문법 검사·정적 서버 실행을 재현할 수 있습니다.

```bash
# 1) 저장소 클론 및 AI A 중단 커밋 체크아웃
git clone https://github.com/Kwon-Giil/real_time_SK.git
cd real_time_SK
git checkout <AI_A_중단_40자리_commit_SHA>

# 2) 자바스크립트 문법 검사 (필수)
node --check app.js

# 3) 로컬 정적 웹 서버 실행 (포트 8080)
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080/ 접속
```

- **런타임/환경 변수**: 별도 패키지 설치(`npm install`), 빌드 단계, 환경 변수(`.env`), API 키 없음 (순수 정적 파일).

## 4. 통과 검사
고정 검사 10개(`TC-01` ~ `TC-10`) 중 AI A 중단 시점 기준 **9개 PASS**:

- `TC-01`: PASS (`node --check app.js` 문법 오류 0건)
- `TC-02`: PASS (드롭다운 제거, 5종 티커 카드 초기 병렬 로드 확인)
- `TC-03`: PASS (`eur-krw` 카드 클릭 시 하단 상세·일별 표 전환 확인)
- `TC-04`: PASS (`1280px` 데스크톱 폭 5열 균등 그리드 및 SVG 스파크라인 표시 확인)
- `TC-06`: PASS (상단 큰 테스트 탭 제거, 하단 푸터 보조 버튼으로 `#replayPanel` 진입·복귀 확인)
- `TC-07`: PASS (같은 날 KST 2회 저장 시 일별 행 1건 유지 확인)
- `TC-08`: PASS (오프라인 시 직전 정상값 보존 및 `freshness: stale`, `error_code: offline` 확인)
- `TC-09`: PASS (UTF-8 BOM CSV 및 JSON 백업 내보내기·복원 확인)
- `TC-10`: PASS (검증 모드 9종 Fixture 자동 검증 및 Mock Clock 테스트 통과)

## 5. 남은 문제
고정 검사 10개 중 **1개 FAIL**:

- `TC-05`: **FAIL** — `style.css`의 `.ticker-strip`이 `grid-template-columns: repeat(5, minmax(0, 1fr))`로 고정되어 있고 `@media (max-width: 1023px)` / `@media (max-width: 560px)` 반응형 규칙이 누락되어, `375px` 모바일 폭에서 5개 카드가 과도하게 압축되거나 가로 넘침이 발생함. 또한 `.hero-metric` 내부 `.delta-box`가 모바일에서 `text-align: right`로 남아 있어 줄바꿈 시 정렬이 어색함.

## 6. 다음 작업
- AI B는 이전 대화 전문 없이 현재 저장소와 본 인수인계 문서만을 기준으로 **남은 기능 1개(모바일·태블릿 반응형 티커 카드 디스플레이 및 `.delta-box` 정렬 보완)**를 완성한다.
  1. `style.css`에 태블릿(`<= 1023px`) 2~3열 또는 가로 스크롤 규칙과 모바일(`<= 560px`) 가로 스와이프 스트립(`overflow-x: auto`, `scroll-snap-type: x mandatory`, `flex: 0 0 74%` 등) 또는 2열 컴팩트 카드 규칙을 추가하고, 좁은 폭에서 스파크라인이 숫자를 밀어내지 않도록 축소/숨김 처리한다.
  2. `@media (max-width: 560px)`에서 `.delta-box`를 `text-align: left`로 변경한다.
  3. `index.html`의 `style.css?v=` 캐시 버스팅 쿼리를 갱신한다.
  4. 고정 검사 10개(`TC-01`~`TC-10`)의 삭제·조건 완화·기대값 변경 없이 재실행해 **10/10 PASS**를 확인한다.

## 7. 변경 금지 범위
1. **무인증·무비밀·비개인 원칙**: 로그인/인증 UI, 개인정보, 평문 API 키·토큰 추가 절대 금지.
2. **백엔드 의존성 추가 금지**: GitHub Pages 단독 실행을 깨는 서버 코드(`server.js`, `functions/`, `wrangler.jsonc` 등)나 CORS 차단 API 사용 금지.
3. **정규화 스키마 9개 필드(`NORMALIZED_KEYS`)**: `signal_id`, `normalized_value`, `unit`, `source_name`, `source_url`, `source_time`, `fetched_at`, `record_timezone`, `record_date` 키 이름·구조 변경 금지.
4. **오류 코드 5종 및 Stale 보존**: `timeout`, `auth`, `rate_limit`, `offline`, `schema_error` 분류 및 실패 시 직전 정상값(`current_reading`, `daily_readings`) 보존 로직 변경 금지.
5. **Live / Replay 분리 및 Replay 로직**: `t04_live_hybrid_state_v1`와 `t04_replay_state_v1` 분리, KST 하루 1건 Upsert 규칙, Replay 9종 Fixture 및 Mock Clock 로직 수정 금지.
6. **고정 검사 10개 변경 금지**: 시작 시 확정한 `TC-01`~`TC-10`의 삭제, 조건 완화, 기대값 변경 금지.