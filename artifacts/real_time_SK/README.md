# 오늘의 진짜 정보판 (GitHub Pages 배포용)

API 키나 별도 백엔드 없이 GitHub Pages에서 바로 동작하는 공개 동적 데이터 모니터링 대시보드입니다.

## 지원 공개 데이터 (CORS · API 키 없음)
- **원/달러 환율 (USD/KRW)** — Frankfurter / ExchangeRate-API
- **원/100엔 환율 (100 JPY/KRW)** — Frankfurter / ExchangeRate-API
- **유로/원 환율 (EUR/KRW)** — Frankfurter / ExchangeRate-API
- **삼성전자 (005930) 전 거래일 확정 종가** — 한국주식데이터(aikstockdata). 실시간 호가가 아닙니다.
- **서울 현재 기온 (°C)** — Open-Meteo
- **서울 초미세먼지 (PM2.5)** — Open-Meteo Air Quality

## GitHub Pages 배포 방법
1. 저장소 루트에 `index.html`, `style.css`, `app.js`, `README.md` 4개 파일만 남기고 커밋·푸시합니다. (기존 `functions/`, `worker.js`, `wrangler.jsonc`, `public/` 폴더는 삭제)
2. GitHub 저장소 **Settings → Pages → Build and deployment**에서 **Deploy from a branch** → 브랜치 `main`, 폴더 `/ (root)`를 선택하고 **Save**를 누릅니다.
