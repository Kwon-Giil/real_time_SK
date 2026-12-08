# 오늘의 진짜 정보판 — 정적·동적 하이브리드 (T04)

정적 페이지(`index.html`, `style.css`, `app.js`)와 Cloudflare Pages Functions 동적 API(`functions/api/market.js`)를 하나의 저장소에서 함께 배포하는 하이브리드 대시보드입니다.

## 지원 데이터
- **정적 직접 조회 (GitHub Pages·Cloudflare Pages 모두 동작):** 원/달러 환율(`USD/KRW`), 서울 현재 기온(`°C`)
- **동적 API 조회 (Cloudflare Pages 배포 시 `/api/market` 자동 활성화):** 코스피(`^KS11`), 코스닥(`^KQ11`), 삼성전자(`005930.KS`), SK하이닉스(`000660.KS`), 나스닥(`^IXIC`), 다우존스(`^DJI`)

## Cloudflare Pages 배포 방법
1. 이 폴더 전체(`functions/` 폴더 포함)를 GitHub 저장소 루트에 푸시합니다.
2. Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git** 선택
3. 빌드 명령어(Build command)는 비워 두고, 출력 디렉터리(Build output directory)는 `/`로 설정해 배포합니다. (`functions/api/market.js`가 자동으로 `/api/market` 서버리스 함수로 배포됩니다.)

SKT_Aleph