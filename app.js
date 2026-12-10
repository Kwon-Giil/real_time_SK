(() => {
  "use strict";

  const LIVE_STORAGE_KEY = "t04_live_hybrid_state_v1";
  const REPLAY_STORAGE_KEY = "t04_replay_state_v1";

  const SIGNAL_CONFIGS = {
    "usd-krw": {
      signal_id: "usd-krw",
      shortLabel: "원/달러",
      group: "환율",
      mark: "USD",
      title: "원/달러 환율 (USD/KRW)",
      unit: "KRW",
      mode: "direct",
      routeLabel: "공개 CORS 직접 조회 (ECB/Frankfurter)",
      source_name: "Frankfurter Exchange Rate API (ECB)",
      source_url: "https://api.frankfurter.app/latest?from=USD&to=KRW",
      endpoints: [
        "https://api.frankfurter.app/latest?from=USD&to=KRW",
        "https://open.er-api.com/v6/latest/USD",
        "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json"
      ]
    },
    "jpy-krw-100": {
      signal_id: "jpy-krw-100",
      shortLabel: "원/100엔",
      group: "환율",
      mark: "JPY",
      title: "원/100엔 환율 (100 JPY/KRW)",
      unit: "KRW",
      mode: "direct",
      routeLabel: "공개 CORS 직접 조회 (ECB/Frankfurter)",
      source_name: "Frankfurter Exchange Rate API (ECB)",
      source_url: "https://api.frankfurter.app/latest?amount=100&from=JPY&to=KRW",
      endpoints: [
        "https://api.frankfurter.app/latest?amount=100&from=JPY&to=KRW",
        "https://open.er-api.com/v6/latest/JPY"
      ]
    },
    "eur-krw": {
      signal_id: "eur-krw",
      shortLabel: "유로/원",
      group: "환율",
      mark: "EUR",
      title: "유로/원 환율 (EUR/KRW)",
      unit: "KRW",
      mode: "direct",
      routeLabel: "공개 CORS 직접 조회 (ECB/Frankfurter)",
      source_name: "Frankfurter Exchange Rate API (ECB)",
      source_url: "https://api.frankfurter.app/latest?from=EUR&to=KRW",
      endpoints: [
        "https://api.frankfurter.app/latest?from=EUR&to=KRW",
        "https://open.er-api.com/v6/latest/EUR"
      ]
    },
    "seoul-temperature-c": {
      signal_id: "seoul-temperature-c",
      shortLabel: "서울 기온",
      group: "날씨",
      mark: "°C",
      title: "서울 현재 기온 (°C)",
      unit: "°C",
      mode: "direct",
      routeLabel: "공개 CORS 직접 조회 (서울 좌표)",
      source_name: "Open-Meteo Seoul Weather API",
      source_url: "https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.9780&current=temperature_2m&hourly=temperature_2m&past_days=1&timezone=Asia%2FSeoul",
      endpoints: [
        "https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.9780&current=temperature_2m&hourly=temperature_2m&past_days=1&timezone=Asia%2FSeoul",
        "https://wttr.in/Seoul?format=j1"
      ]
    },
    "seoul-pm25": {
      signal_id: "seoul-pm25",
      shortLabel: "초미세먼지",
      group: "대기",
      mark: "PM",
      title: "서울 초미세먼지 (PM2.5)",
      unit: "µg/m³",
      mode: "direct",
      routeLabel: "공개 CORS 직접 조회 (서울 대기질)",
      source_name: "Open-Meteo Seoul Air Quality API",
      source_url: "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=37.5665&longitude=126.9780&current=pm10,pm2_5&hourly=pm2_5&past_days=1&timezone=Asia%2FSeoul",
      endpoints: [
        "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=37.5665&longitude=126.9780&current=pm10,pm2_5&hourly=pm2_5&past_days=1&timezone=Asia%2FSeoul"
      ]
    },
    "samsung-005930": {
      signal_id: "samsung-005930",
      group: "시세",
      mark: "삼전",
      shortLabel: "삼성전자",
      title: "삼성전자 주가 (005930)",
      unit: "KRW",
      mode: "direct",
      routeLabel: "공개 CORS 직접 조회 (KRX 시세)",
      source_name: "TradingView (KRX:005930)",
      source_url: "https://www.tradingview.com/symbols/KRX-005930/",
      endpoints: [
        "https://scanner.tradingview.com/korea/scan",
        "https://aikstockdata.com/data/public/s/005930_history.json",
        "https://aikstockdata.com/data/public/s/005930.json"
      ],
      request: {
        method: "POST",
        headers: {
          "Accept": "application/json",
          "Content-Type": "text/plain"
        },
        body: JSON.stringify({
          symbols: { tickers: ["KRX:005930"] },
          columns: ["close", "change", "change_abs"]
        })
      }
    }
  };

  const SIGNAL_ORDER = ["usd-krw", "jpy-krw-100", "eur-krw", "samsung-005930", "seoul-temperature-c", "seoul-pm25"];

  const NORMALIZED_KEYS = Object.freeze([
    "signal_id",
    "normalized_value",
    "unit",
    "source_name",
    "source_url",
    "source_time",
    "fetched_at",
    "record_timezone",
    "record_date"
  ]);

  const ERROR_CODES = Object.freeze([
    "timeout",
    "auth",
    "rate_limit",
    "offline",
    "schema_error"
  ]);

  const ERROR_GUIDE = {
    timeout: {
      title: "외부 응답 시간 초과 (timeout)",
      desc: "외부 데이터 원천이 제한 시간 내에 응답하지 않았습니다. 마지막 정상값과 기존 일별 기록은 안전하게 보존됩니다.",
      action: "다음 조치: 네트워크 상태를 확인한 뒤 '다시 시도' 버튼을 눌러 재조회하세요."
    },
    auth: {
      title: "외부 데이터 원천 접근 거절 (auth: 401/403)",
      desc: "외부 데이터 API 서버가 요청을 거절했습니다(401/403). 앱 로그인이 아니라 원천 서버의 접근 정책 오류입니다.",
      action: "다음 조치: 원천 API 공개 접근 정책을 확인한 뒤 '다시 시도'를 실행하세요."
    },
    rate_limit: {
      title: "외부 원천 호출 제한 (rate_limit: 429)",
      desc: "단시간 요청 횟수 제한(HTTP 429)에 도달했습니다. 기존 정상값은 유지됩니다.",
      action: "다음 조치: 안내된 대기 시간(Retry-After) 이후 '다시 시도'를 눌러 주세요."
    },
    offline: {
      title: "네트워크 오프라인 또는 연결 실패 (offline)",
      desc: "인터넷 연결이 끊겼거나 외부 원천에 연결할 수 없습니다. 직전 정상값과 일별 기록은 보존됩니다.",
      action: "다음 조치: 네트워크 연결을 확인한 뒤 '다시 시도' 버튼을 눌러 주세요."
    },
    schema_error: {
      title: "응답 형식(스키마) 변경 오류 (schema_error)",
      desc: "외부 원천의 응답 구조 또는 필수 필드 형식이 정규화 스키마와 일치하지 않아 저장을 건너뛰었습니다.",
      action: "다음 조치: 응답 파서/어댑터를 점검한 뒤 '다시 시도'를 실행하세요."
    }
  };

  const FIXTURES = {
  "T04-AUTH-401": {
"fixture_id": "T04-AUTH-401",
"contract_version": "1.1.0",
"description_ko": "외부 출처가 인증을 거절한 응답: auth를 기록한다.",
"virtual_now": "2026-08-24T10:01:00.000Z",
"transport": {
  "mode": "http",
  "status": 401,
  "delay_ms": 20,
  "deadline_ms": 1500,
  "headers": {
    "content-type": "application/json"
  }
},
"payload": {
  "message": "unauthorized synthetic fixture"
},
"expected": {
  "freshness": "stale",
  "error_code": "auth",
  "row_count": 1,
  "stored_value": 105,
  "delta": null,
  "preserve_last_good": true
}
  },
  "T04-NORMAL-D1-A": {
"fixture_id": "T04-NORMAL-D1-A",
"contract_version": "1.1.0",
"description_ko": "가상 1일차 첫 정상 조회: 새 일별 행을 만든다.",
"virtual_now": "2026-08-24T00:00:00.000Z",
"transport": {
  "mode": "http",
  "status": 200,
  "delay_ms": 20,
  "deadline_ms": 1500,
  "headers": {
    "content-type": "application/json"
  }
},
"payload": {
  "signal_id": "aleph-demo-index",
  "normalized_value": 100,
  "unit": "pt",
  "source_name": "ALEPH 결정론 replay",
  "source_url": "https://fixtures.aleph.invalid/t04/demo-index",
  "source_time": "2026-08-23T23:59:00.000Z",
  "fetched_at": "2026-08-24T00:00:00.000Z",
  "record_timezone": "Asia/Seoul",
  "record_date": "2026-08-24"
},
"expected": {
  "freshness": "fresh",
  "error_code": "none",
  "row_count": 1,
  "stored_value": 100,
  "delta": null,
  "preserve_last_good": true,
  "record_date": "2026-08-24"
}
  },
  "T04-NORMAL-D1-B": {
"fixture_id": "T04-NORMAL-D1-B",
"contract_version": "1.1.0",
"description_ko": "가상 1일차 두 번째 정상 조회: 새 행 없이 같은 행을 갱신한다.",
"virtual_now": "2026-08-24T09:00:00.000Z",
"transport": {
  "mode": "http",
  "status": 200,
  "delay_ms": 20,
  "deadline_ms": 1500,
  "headers": {
    "content-type": "application/json"
  }
},
"payload": {
  "signal_id": "aleph-demo-index",
  "normalized_value": 105,
  "unit": "pt",
  "source_name": "ALEPH 결정론 replay",
  "source_url": "https://fixtures.aleph.invalid/t04/demo-index",
  "source_time": null,
  "fetched_at": "2026-08-24T09:00:00.000Z",
  "record_timezone": "Asia/Seoul",
  "record_date": "2026-08-24"
},
"expected": {
  "freshness": "fresh",
  "error_code": "none",
  "row_count": 1,
  "stored_value": 105,
  "delta": null,
  "preserve_last_good": true,
  "same_record_id_as": "T04-NORMAL-D1-A",
  "record_date": "2026-08-24"
}
  },
  "T04-NORMAL-D2": {
"fixture_id": "T04-NORMAL-D2",
"contract_version": "1.1.0",
"description_ko": "가상 2일차 정상 조회: 새 행과 전일 대비 +15를 만든다.",
"virtual_now": "2026-08-25T00:00:00.000Z",
"transport": {
  "mode": "http",
  "status": 200,
  "delay_ms": 20,
  "deadline_ms": 1500,
  "headers": {
    "content-type": "application/json"
  }
},
"payload": {
  "signal_id": "aleph-demo-index",
  "normalized_value": 120,
  "unit": "pt",
  "source_name": "ALEPH 결정론 replay",
  "source_url": "https://fixtures.aleph.invalid/t04/demo-index",
  "source_time": "2026-08-24T23:59:00.000Z",
  "fetched_at": "2026-08-25T00:00:00.000Z",
  "record_timezone": "Asia/Seoul",
  "record_date": "2026-08-25"
},
"expected": {
  "freshness": "fresh",
  "error_code": "none",
  "row_count": 2,
  "stored_value": 120,
  "delta": 15,
  "preserve_last_good": true,
  "record_date": "2026-08-25"
}
  },
  "T04-OFFLINE": {
"fixture_id": "T04-OFFLINE",
"contract_version": "1.1.0",
"description_ko": "네트워크 연결 중단: 마지막 정상값을 보존하고 offline을 기록한다.",
"virtual_now": "2026-08-24T10:03:00.000Z",
"transport": {
  "mode": "offline",
  "status": null,
  "delay_ms": 0,
  "deadline_ms": 1500,
  "headers": {}
},
"payload": null,
"expected": {
  "freshness": "stale",
  "error_code": "offline",
  "row_count": 1,
  "stored_value": 105,
  "delta": null,
  "preserve_last_good": true
}
  },
  "T04-RATE-429": {
"fixture_id": "T04-RATE-429",
"contract_version": "1.1.0",
"description_ko": "외부 출처의 호출 제한 응답: rate_limit과 Retry-After 관측값을 기록한다.",
"virtual_now": "2026-08-24T10:02:00.000Z",
"transport": {
  "mode": "http",
  "status": 429,
  "delay_ms": 20,
  "deadline_ms": 1500,
  "headers": {
    "content-type": "application/json",
    "retry-after": "60"
  }
},
"payload": {
  "message": "rate limited synthetic fixture"
},
"expected": {
  "freshness": "stale",
  "error_code": "rate_limit",
  "row_count": 1,
  "stored_value": 105,
  "delta": null,
  "preserve_last_good": true
}
  },
  "T04-RECOVER-D2": {
"fixture_id": "T04-RECOVER-D2",
"contract_version": "1.1.0",
"description_ko": "오류 뒤 가상 2일차 재시도 성공: fresh/none으로 회복하고 전일 대비 +15를 만든다.",
"virtual_now": "2026-08-25T00:00:00.000Z",
"transport": {
  "mode": "http",
  "status": 200,
  "delay_ms": 20,
  "deadline_ms": 1500,
  "headers": {
    "content-type": "application/json"
  }
},
"payload": {
  "signal_id": "aleph-demo-index",
  "normalized_value": 120,
  "unit": "pt",
  "source_name": "ALEPH 결정론 replay",
  "source_url": "https://fixtures.aleph.invalid/t04/demo-index",
  "source_time": "2026-08-24T23:59:00.000Z",
  "fetched_at": "2026-08-25T00:00:00.000Z",
  "record_timezone": "Asia/Seoul",
  "record_date": "2026-08-25"
},
"expected": {
  "freshness": "fresh",
  "error_code": "none",
  "row_count": 2,
  "stored_value": 120,
  "delta": 15,
  "preserve_last_good": true,
  "record_date": "2026-08-25"
}
  },
  "T04-SCHEMA-BREAK": {
"fixture_id": "T04-SCHEMA-BREAK",
"contract_version": "1.1.0",
"description_ko": "HTTP 성공이지만 필수값 타입이 바뀐 응답: schema_error를 기록한다.",
"virtual_now": "2026-08-24T10:04:00.000Z",
"transport": {
  "mode": "http",
  "status": 200,
  "delay_ms": 20,
  "deadline_ms": 1500,
  "headers": {
    "content-type": "application/json"
  }
},
"payload": {
  "signal_id": "aleph-demo-index",
  "normalized_value": "105",
  "unit": "pt",
  "source_name": "ALEPH 결정론 replay",
  "source_url": "https://fixtures.aleph.invalid/t04/demo-index",
  "source_time": null,
  "fetched_at": "2026-08-24T10:04:00.000Z",
  "record_timezone": "Asia/Seoul",
  "record_date": "2026-08-24"
},
"expected": {
  "freshness": "stale",
  "error_code": "schema_error",
  "row_count": 1,
  "stored_value": 105,
  "delta": null,
  "preserve_last_good": true
}
  },
  "T04-TIMEOUT": {
"fixture_id": "T04-TIMEOUT",
"contract_version": "1.1.0",
"description_ko": "제한시간보다 늦은 응답: 마지막 정상값을 보존하고 timeout을 기록한다.",
"virtual_now": "2026-08-24T10:00:00.000Z",
"transport": {
  "mode": "timeout",
  "status": null,
  "delay_ms": 5000,
  "deadline_ms": 1500,
  "headers": {}
},
"payload": null,
"expected": {
  "freshness": "stale",
  "error_code": "timeout",
  "row_count": 1,
  "stored_value": 105,
  "delta": null,
  "preserve_last_good": true
}
  }
};

  const FIXTURE_ORDER = [
    "T04-NORMAL-D1-A",
    "T04-NORMAL-D1-B",
    "T04-NORMAL-D2",
    "T04-TIMEOUT",
    "T04-AUTH-401",
    "T04-RATE-429",
    "T04-OFFLINE",
    "T04-SCHEMA-BREAK",
    "T04-RECOVER-D2"
  ];

  function clone(val) {
    return JSON.parse(JSON.stringify(val));
  }

  function kstDate(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
      throw new TypeError("fetched_at must be a valid ISO-8601 date-time");
    }
    const parts = new Intl.DateTimeFormat("en", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(date);
    const byType = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${byType.year}-${byType.month}-${byType.day}`;
  }

  function validateNormalizedReading(reading) {
    if (!reading || typeof reading !== "object" || Array.isArray(reading)) {
      throw new TypeError("normalized reading must be an object");
    }
    const actualKeys = Object.keys(reading).sort();
    const expectedKeys = [...NORMALIZED_KEYS].sort();
    if (actualKeys.length !== expectedKeys.length || actualKeys.some((k, i) => k !== expectedKeys[i])) {
      throw new TypeError("normalized reading keys mismatch");
    }
    if (!/^[a-z0-9][a-z0-9._-]*$/.test(reading.signal_id) || reading.signal_id.length > 100) {
      throw new TypeError("signal_id is invalid");
    }
    if (typeof reading.normalized_value !== "number" || !Number.isFinite(reading.normalized_value)) {
      throw new TypeError("normalized_value must be a finite number");
    }
    for (const field of ["unit", "source_name"]) {
      if (typeof reading[field] !== "string" || reading[field].trim() === "") {
        throw new TypeError(`${field} must be non-empty string`);
      }
    }
    let parsedUrl;
    try {
      parsedUrl = new URL(reading.source_url);
    } catch {
      throw new TypeError("source_url must be valid URL");
    }
    if (parsedUrl.protocol !== "https:") {
      throw new TypeError("source_url must use HTTPS");
    }
    if (reading.source_time !== null && Number.isNaN(new Date(reading.source_time).getTime())) {
      throw new TypeError("source_time must be valid date-time or null");
    }
    if (Number.isNaN(new Date(reading.fetched_at).getTime())) {
      throw new TypeError("fetched_at must be valid date-time");
    }
    if (reading.record_timezone !== "Asia/Seoul") {
      throw new TypeError("record_timezone must be Asia/Seoul");
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(reading.record_date) || reading.record_date !== kstDate(reading.fetched_at)) {
      throw new TypeError("record_date must match Asia/Seoul date of fetched_at");
    }
    return true;
  }

  function resetBoardState() {
    return {
      schema_version: "aleph-t04-evaluation-state-v1",
      selected_signal_id: "usd-krw",
      daily_readings: [],
      current_reading: null,
      status: null,
      last_delta: null,
      last_comparison: {
        state: "insufficient",
        direction: null,
        magnitude: null,
        unit: null
      },
      last_run: null,
      sequence: 0
    };
  }

  function comparisonFor(rows, current) {
    const previous = rows
      .filter((row) => row.signal_id === current.signal_id && row.record_date < current.record_date)
      .sort((a, b) => b.record_date.localeCompare(a.record_date))[0];
    if (!previous) {
      return { state: "insufficient", direction: null, magnitude: null, unit: null };
    }
    if (previous.unit !== current.unit) {
      return { state: "unit_mismatch", direction: null, magnitude: null, unit: null };
    }
    const signed = Number((current.normalized_value - previous.normalized_value).toFixed(4));
    return {
      state: "comparable",
      direction: signed > 0 ? "increase" : signed < 0 ? "decrease" : "unchanged",
      magnitude: Math.abs(signed),
      unit: current.unit
    };
  }

  function applySuccessfulReading(inputState, reading, runMeta = {}) {
    validateNormalizedReading(reading);
    const next = clone(inputState);
    const idx = next.daily_readings.findIndex(
      (row) => row.signal_id === reading.signal_id && row.record_date === reading.record_date
    );
    const existing = idx >= 0 ? next.daily_readings[idx] : null;
    const row = {
      record_id: existing ? existing.record_id : `${runMeta.prefix || "rec"}-${reading.signal_id}-${reading.record_date}`,
      signal_id: reading.signal_id,
      record_date: reading.record_date,
      normalized_value: reading.normalized_value,
      unit: reading.unit,
      first_fetched_at: existing ? existing.first_fetched_at : reading.fetched_at,
      last_fetched_at: reading.fetched_at,
      reading: clone(reading)
    };

    if (idx >= 0) next.daily_readings[idx] = row;
    else next.daily_readings.push(row);
    next.daily_readings.sort((a, b) => a.record_date.localeCompare(b.record_date));

    next.current_reading = clone(reading);
    next.status = { freshness: "fresh", error_code: "none" };
    next.last_comparison = comparisonFor(next.daily_readings, row);
    next.last_delta = next.last_comparison.magnitude;
    next.sequence += 1;
    next.last_run = {
      fixture_id: runMeta.fixture_id || null,
      virtual_now: runMeta.virtual_now || reading.fetched_at,
      outcome: "success",
      error_code: "none",
      retry_after_seconds: null
    };
    return next;
  }

  function applyError(inputState, errorCode, runMeta = {}) {
    if (!ERROR_CODES.includes(errorCode)) {
      throw new TypeError(`unsupported error code: ${errorCode}`);
    }
    const next = clone(inputState);
    next.status = { freshness: "stale", error_code: errorCode };
    next.sequence += 1;
    next.last_run = {
      fixture_id: runMeta.fixture_id || null,
      virtual_now: runMeta.virtual_now || null,
      outcome: "error",
      error_code: errorCode,
      retry_after_seconds: runMeta.retry_after_seconds ?? null
    };
    return next;
  }

  function runFixture(inputState, fixture) {
    const meta = {
      prefix: "demo",
      fixture_id: fixture.fixture_id,
      virtual_now: fixture.virtual_now,
      retry_after_seconds: fixture.transport.headers && fixture.transport.headers["retry-after"]
        ? Number(fixture.transport.headers["retry-after"])
        : null
    };
    if (fixture.transport.mode === "timeout") return applyError(inputState, "timeout", meta);
    if (fixture.transport.mode === "offline") return applyError(inputState, "offline", meta);
    if (fixture.transport.status === 401 || fixture.transport.status === 403) return applyError(inputState, "auth", meta);
    if (fixture.transport.status === 429) return applyError(inputState, "rate_limit", meta);
    if (fixture.transport.status >= 200 && fixture.transport.status < 300) {
      try {
        return applySuccessfulReading(inputState, fixture.payload, meta);
      } catch {
        return applyError(inputState, "schema_error", meta);
      }
    }
    return applyError(inputState, "schema_error", meta);
  }

  function loadState(storageKey) {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return resetBoardState();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.daily_readings)) {
        return resetBoardState();
      }
      if (!parsed.selected_signal_id || !SIGNAL_CONFIGS[parsed.selected_signal_id]) {
        parsed.selected_signal_id = "usd-krw";
      }
      return parsed;
    } catch {
      return resetBoardState();
    }
  }

  function saveState(storageKey, data) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(data));
    } catch {
      // 스토리지 제한 환경 무시
    }
  }

  function formatComparison(comp) {
    if (!comp || comp.state !== "comparable") {
      return "비교 데이터 부족 (서로 다른 날짜 2건 필요)";
    }
    const sign = comp.direction === "increase" ? "+" : comp.direction === "decrease" ? "-" : "±";
    const label = comp.direction === "increase" ? "상승" : comp.direction === "decrease" ? "하락" : "변동 없음";
    return `${sign}${comp.magnitude} ${comp.unit} (${label})`;
  }

  const dom = {
    tabLive: document.getElementById("tabLive"),
    tabReplay: document.getElementById("tabReplay"),
    livePanel: document.getElementById("livePanel"),
    replayPanel: document.getElementById("replayPanel"),
    tickerStrip: document.getElementById("tickerStrip"),
    btnRefreshAll: document.getElementById("btnRefreshAll"),
    liveSignalTitle: document.getElementById("liveSignalTitle"),
    liveRouteBadge: document.getElementById("liveRouteBadge"),
    liveFreshnessPill: document.getElementById("liveFreshnessPill"),
    liveErrorPill: document.getElementById("liveErrorPill"),
    liveMetricValue: document.getElementById("liveMetricValue"),
    liveMetricUnit: document.getElementById("liveMetricUnit"),
    liveDeltaText: document.getElementById("liveDeltaText"),
    liveErrorBox: document.getElementById("liveErrorBox"),
    liveErrorTitle: document.getElementById("liveErrorTitle"),
    liveErrorDesc: document.getElementById("liveErrorDesc"),
    liveErrorAction: document.getElementById("liveErrorAction"),
    btnLiveRetry: document.getElementById("btnLiveRetry"),
    liveSourceName: document.getElementById("liveSourceName"),
    liveSourceUrl: document.getElementById("liveSourceUrl"),
    liveSourceTime: document.getElementById("liveSourceTime"),
    liveFetchedAt: document.getElementById("liveFetchedAt"),
    liveTimezone: document.getElementById("liveTimezone"),
    liveRecordDate: document.getElementById("liveRecordDate"),
    btnLiveFetch: document.getElementById("btnLiveFetch"),
    btnLiveClear: document.getElementById("btnLiveClear"),
    liveRowCountBadge: document.getElementById("liveRowCountBadge"),
    liveTableBody: document.getElementById("liveTableBody"),
    btnDownloadLiveCsv: document.getElementById("btnDownloadLiveCsv"),
    btnDownloadLiveJson: document.getElementById("btnDownloadLiveJson"),
    liveJsonRestoreInput: document.getElementById("liveJsonRestoreInput"),
    liveJsonPreview: document.getElementById("liveJsonPreview"),
    replayFreshnessPill: document.getElementById("replayFreshnessPill"),
    replayErrorPill: document.getElementById("replayErrorPill"),
    replayMetricValue: document.getElementById("replayMetricValue"),
    replayMetricUnit: document.getElementById("replayMetricUnit"),
    replayDeltaText: document.getElementById("replayDeltaText"),
    replayErrorBox: document.getElementById("replayErrorBox"),
    replayErrorTitle: document.getElementById("replayErrorTitle"),
    replayErrorDesc: document.getElementById("replayErrorDesc"),
    replayErrorAction: document.getElementById("replayErrorAction"),
    btnReplayRecover: document.getElementById("btnReplayRecover"),
    btnReplayReset: document.getElementById("btnReplayReset"),
    btnRunMockClock: document.getElementById("btnRunMockClock"),
    btnRunAllFixtures: document.getElementById("btnRunAllFixtures"),
    fixtureButtons: document.getElementById("fixtureButtons"),
    replayRowCountBadge: document.getElementById("replayRowCountBadge"),
    replayTableBody: document.getElementById("replayTableBody"),
    replayLogBox: document.getElementById("replayLogBox")
  };

  let liveState = loadState(LIVE_STORAGE_KEY);
  let replayState = loadState(REPLAY_STORAGE_KEY);
  let livePreviewBySignal = {};
  let liveStatusBySignal = {};
  let sparklineBySignal = {};
  let marketMoveBySignal = {};

  function buildSparklineSvg(points, direction) {
    const clean = (Array.isArray(points) ? points : []).filter((v) => typeof v === "number" && Number.isFinite(v));
    if (clean.length < 2) {
      return '<svg class="ticker-spark" viewBox="0 0 60 26" preserveAspectRatio="none" aria-hidden="true"><line x1="2" y1="13" x2="58" y2="13" stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="2 2"/></svg>';
    }
    const min = Math.min(...clean);
    const max = Math.max(...clean);
    const span = max - min || 1;
    const coords = clean.map((val, idx) => {
      const x = 2 + (idx / (clean.length - 1)) * 56;
      const y = 23 - ((val - min) / span) * 19;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const stroke = direction === "increase" ? "#dc2626" : direction === "decrease" ? "#2563eb" : "#64748b";
    const fill = direction === "increase" ? "rgba(220,38,38,0.12)" : direction === "decrease" ? "rgba(37,99,235,0.12)" : "rgba(100,116,139,0.10)";
    const areaPoints = `2,24 ${coords.join(" ")} 58,24`;
    return `<svg class="ticker-spark" viewBox="0 0 60 26" preserveAspectRatio="none" aria-hidden="true"><polygon points="${areaPoints}" fill="${fill}"/><polyline points="${coords.join(" ")}" fill="none" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  function renderTickerStrip() {
    if (!dom.tickerStrip) return;
    dom.tickerStrip.innerHTML = "";

    for (const sid of SIGNAL_ORDER) {
      const cfg = SIGNAL_CONFIGS[sid];
      if (!cfg) continue;
      const signalRows = (liveState.daily_readings || []).filter((r) => r.signal_id === sid);
      const latestSaved = signalRows.length ? signalRows[signalRows.length - 1] : null;
      const preview = livePreviewBySignal[sid] || null;
      const cur = preview || (latestSaved ? latestSaved.reading : null);
      const sigStatus = liveStatusBySignal[sid] || null;
      const isSelected = liveState.selected_signal_id === sid;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `ticker-card${isSelected ? " is-selected" : ""}`;
      btn.dataset.signalId = sid;
      btn.setAttribute("aria-pressed", isSelected ? "true" : "false");

      const settledClose = cur && typeof cur.source_url === "string" && cur.source_url.includes("aikstockdata.com") && cur.source_time;
      const statusText = sigStatus && sigStatus.freshness !== "fresh"
        ? `지연(${sigStatus.error_code})`
        : (settledClose
          ? `${kstDate(cur.source_time).slice(5).replace("-", "/")} 종가`
          : (cfg.signal_id === "samsung-005930" && cur
            ? "시세"
            : (sigStatus && sigStatus.freshness === "fresh" ? "실시간" : (cur ? "저장됨" : "대기"))));
      const dotClass = sigStatus ? sigStatus.freshness : (cur ? "fresh" : "");

      let comp = { state: "insufficient", direction: null, magnitude: null, unit: cfg.unit };
      if (cur) {
        comp = comparisonFor(signalRows, {
          signal_id: cur.signal_id,
          record_date: cur.record_date,
          normalized_value: cur.normalized_value,
          unit: cur.unit
        });
      }

      const marketMove = marketMoveBySignal[sid] || null;
      let deltaHtml = '<span class="ticker-delta flat">전일 비교 대기</span>';
      if (comp.state === "comparable") {
        const cls = comp.direction === "increase" ? "up" : comp.direction === "decrease" ? "down" : "flat";
        const arrow = comp.direction === "increase" ? "▲ +" : comp.direction === "decrease" ? "▼ -" : "± ";
        deltaHtml = `<span class="ticker-delta ${cls}">${arrow}${comp.magnitude} ${comp.unit}</span>`;
      } else if (marketMove && Number.isFinite(marketMove.change)) {
        const cls = marketMove.change > 0 ? "up" : marketMove.change < 0 ? "down" : "flat";
        const arrow = marketMove.change > 0 ? "▲ " : marketMove.change < 0 ? "▼ " : "";
        const mag = Math.abs(marketMove.change).toLocaleString("ko-KR");
        const pct = Number.isFinite(marketMove.pct) ? ` (${marketMove.pct > 0 ? "+" : ""}${marketMove.pct}%)` : "";
        const unitWord = cfg.unit === "KRW" ? "원" : ` ${cfg.unit}`;
        deltaHtml = `<span class="ticker-delta ${cls}">${arrow}${mag}${unitWord}${pct}</span>`;
      }

      const fallbackSeries = signalRows.map((r) => r.normalized_value);
      const series = (sparklineBySignal[sid] && sparklineBySignal[sid].length >= 2)
        ? sparklineBySignal[sid]
        : (fallbackSeries.length >= 2 ? fallbackSeries : (cur ? [cur.normalized_value, cur.normalized_value] : []));

      const sparkDir = comp.state === "comparable"
        ? comp.direction
        : (marketMove && marketMove.change > 0 ? "increase" : marketMove && marketMove.change < 0 ? "decrease" : null);
      const sparkSvg = buildSparklineSvg(series, sparkDir);
      const displayVal = cur ? Number(cur.normalized_value).toLocaleString("ko-KR") : "--";

      btn.innerHTML = `
        <div class="ticker-top">
          <span class="ticker-mark">${cfg.mark}</span>
          <span class="ticker-id">
            <span class="ticker-kicker">${cfg.group}</span>
            <span class="ticker-name">${cfg.shortLabel}</span>
          </span>
          <span class="ticker-status"><span class="status-dot ${dotClass}"></span>${statusText}</span>
        </div>
        <div class="ticker-mid">
          <span class="ticker-val">${displayVal}</span>
          <span class="ticker-unit">${cfg.unit}</span>
        </div>
        <div class="ticker-foot">
          ${deltaHtml}
        </div>
        ${sparkSvg}
      `;

      btn.addEventListener("click", () => {
        if (liveState.selected_signal_id !== sid) {
          liveState.selected_signal_id = sid;
          saveState(LIVE_STORAGE_KEY, liveState);
          renderLiveUI();
        }
      });

      dom.tickerStrip.appendChild(btn);
    }
  }

  function renderLiveUI() {
    const cfg = SIGNAL_CONFIGS[liveState.selected_signal_id] || SIGNAL_CONFIGS["usd-krw"];
    dom.liveSignalTitle.textContent = cfg.title;
    dom.liveRouteBadge.textContent = cfg.routeLabel;

    renderTickerStrip();

    const st = liveStatusBySignal[cfg.signal_id] || liveState.status;
    if (!st) {
      dom.liveFreshnessPill.textContent = "조회 전";
      dom.liveFreshnessPill.className = "pill neutral";
      dom.liveErrorPill.textContent = "error_code: none";
      dom.liveErrorPill.className = "pill neutral";
    } else {
      dom.liveFreshnessPill.textContent = `freshness: ${st.freshness}`;
      dom.liveFreshnessPill.className = `pill ${st.freshness}`;
      dom.liveErrorPill.textContent = `error_code: ${st.error_code}`;
      dom.liveErrorPill.className = st.error_code === "none" ? "pill fresh" : "pill error";
    }

    if (st && st.freshness === "stale" && ERROR_GUIDE[st.error_code]) {
      const guide = ERROR_GUIDE[st.error_code];
      dom.liveErrorTitle.textContent = guide.title;
      dom.liveErrorDesc.textContent = guide.desc;
      dom.liveErrorAction.textContent = guide.action;
      dom.liveErrorBox.classList.remove("hidden");
    } else {
      dom.liveErrorBox.classList.add("hidden");
    }

    const signalRows = (liveState.daily_readings || []).filter((r) => r.signal_id === cfg.signal_id);
    const latestForSignal = signalRows.length ? signalRows[signalRows.length - 1] : null;
    const previewReading = livePreviewBySignal[cfg.signal_id] || null;
    const cur = previewReading || (latestForSignal ? latestForSignal.reading : null);

    if (cur) {
      dom.liveMetricValue.textContent = String(cur.normalized_value);
      dom.liveMetricUnit.textContent = cur.unit;
      dom.liveSourceName.textContent = cur.source_name;
      dom.liveSourceUrl.innerHTML = `<a href="${cur.source_url}" target="_blank" rel="noopener noreferrer">${cur.source_url}</a>`;
      dom.liveSourceTime.textContent = cur.source_time || "null";
      dom.liveFetchedAt.textContent = cur.fetched_at;
      dom.liveTimezone.textContent = cur.record_timezone;
      dom.liveRecordDate.textContent = cur.record_date;
      dom.liveJsonPreview.textContent = JSON.stringify(cur, null, 2);
      dom.liveDeltaText.textContent = formatComparison(comparisonFor(signalRows, {
        signal_id: cur.signal_id,
        record_date: cur.record_date,
        normalized_value: cur.normalized_value,
        unit: cur.unit
      }));
    } else {
      dom.liveMetricValue.textContent = "--";
      dom.liveMetricUnit.textContent = cfg.unit;
      dom.liveSourceName.textContent = cfg.source_name;
      dom.liveSourceUrl.innerHTML = `<a href="${cfg.source_url}" target="_blank" rel="noopener noreferrer">${cfg.source_url}</a>`;
      dom.liveSourceTime.textContent = "-";
      dom.liveFetchedAt.textContent = "-";
      dom.liveTimezone.textContent = "Asia/Seoul";
      dom.liveRecordDate.textContent = "-";
      dom.liveJsonPreview.textContent = "조회 후 정규화된 저장 데이터가 표시됩니다.";
      dom.liveDeltaText.textContent = "비교 데이터 부족 (서로 다른 날짜 2건 필요)";
    }

    dom.liveRowCountBadge.textContent = `${signalRows.length}건`;
    if (!signalRows.length) {
      dom.liveTableBody.innerHTML = '<tr><td colspan="5" style="color:var(--muted); text-align:center;">선택한 항목의 일별 기록이 아직 없습니다.</td></tr>';
    } else {
      dom.liveTableBody.innerHTML = signalRows
        .map((r) => `<tr><td>${r.record_date}</td><td>${r.normalized_value}</td><td>${r.unit}</td><td>${r.reading.source_time || "-"}</td><td>${r.last_fetched_at}</td></tr>`)
        .join("");
    }
  }

  function renderReplayUI() {
    const cur = replayState.current_reading;
    const st = replayState.status;

    if (!st) {
      dom.replayFreshnessPill.textContent = "초기화됨";
      dom.replayFreshnessPill.className = "pill neutral";
      dom.replayErrorPill.textContent = "error_code: none";
      dom.replayErrorPill.className = "pill neutral";
    } else {
      dom.replayFreshnessPill.textContent = `freshness: ${st.freshness}`;
      dom.replayFreshnessPill.className = `pill ${st.freshness}`;
      dom.replayErrorPill.textContent = `error_code: ${st.error_code}`;
      dom.replayErrorPill.className = st.error_code === "none" ? "pill fresh" : "pill error";
    }

    if (st && st.freshness === "stale" && ERROR_GUIDE[st.error_code]) {
      const guide = ERROR_GUIDE[st.error_code];
      const retryNote = replayState.last_run && replayState.last_run.retry_after_seconds
        ? ` (Retry-After: ${replayState.last_run.retry_after_seconds}초)`
        : "";
      dom.replayErrorTitle.textContent = guide.title + retryNote;
      dom.replayErrorDesc.textContent = guide.desc;
      dom.replayErrorAction.textContent = guide.action;
      dom.replayErrorBox.classList.remove("hidden");
    } else {
      dom.replayErrorBox.classList.add("hidden");
    }

    if (cur) {
      dom.replayMetricValue.textContent = String(cur.normalized_value);
      dom.replayMetricUnit.textContent = cur.unit;
    } else {
      dom.replayMetricValue.textContent = "--";
      dom.replayMetricUnit.textContent = "pt";
    }

    dom.replayDeltaText.textContent = formatComparison(replayState.last_comparison);

    const rows = replayState.daily_readings || [];
    dom.replayRowCountBadge.textContent = `${rows.length}건`;
    if (!rows.length) {
      dom.replayTableBody.innerHTML = '<tr><td colspan="5" style="color:var(--muted); text-align:center;">합성 일별 행이 비어 있습니다.</td></tr>';
    } else {
      dom.replayTableBody.innerHTML = rows
        .map((r) => `<tr><td>${r.record_id}</td><td>${r.record_date}</td><td>${r.normalized_value}</td><td>${r.unit}</td><td>${r.last_fetched_at}</td></tr>`)
        .join("");
    }
  }

  function parseSignalPayload(cfg, endpointUrl, json, fetchedAt) {
    if (cfg.signal_id === "usd-krw" || cfg.signal_id === "jpy-krw-100" || cfg.signal_id === "eur-krw") {
      const isHundred = cfg.signal_id === "jpy-krw-100";
      if (endpointUrl.includes("frankfurter.app") && json && json.rates && typeof json.rates.KRW === "number") {
        const srcTime = typeof json.date === "string" ? new Date(`${json.date}T00:00:00Z`).toISOString() : null;
        return {
          reading: {
            signal_id: cfg.signal_id,
            normalized_value: Number(json.rates.KRW.toFixed(2)),
            unit: cfg.unit,
            source_name: cfg.source_name,
            source_url: cfg.source_url,
            source_time: srcTime,
            fetched_at: fetchedAt,
            record_timezone: "Asia/Seoul",
            record_date: kstDate(fetchedAt)
          },
          sparkline: null
        };
      }
      if (json && (json.rates || json.conversion_rates)) {
        const rateMap = json.rates || json.conversion_rates;
        if (typeof rateMap.KRW === "number") {
          const mult = isHundred ? 100 : 1;
          const srcTime = typeof json.time_last_update_unix === "number"
            ? new Date(json.time_last_update_unix * 1000).toISOString()
            : null;
          return {
            reading: {
              signal_id: cfg.signal_id,
              normalized_value: Number((rateMap.KRW * mult).toFixed(2)),
              unit: cfg.unit,
              source_name: "ExchangeRate-API Open Access",
              source_url: endpointUrl,
              source_time: srcTime,
              fetched_at: fetchedAt,
              record_timezone: "Asia/Seoul",
              record_date: kstDate(fetchedAt)
            },
            sparkline: null
          };
        }
      }
      if (cfg.signal_id === "usd-krw" && json && json.usd && typeof json.usd.krw === "number") {
        const srcTime = typeof json.date === "string" ? new Date(`${json.date}T00:00:00Z`).toISOString() : null;
        return {
          reading: {
            signal_id: cfg.signal_id,
            normalized_value: Number(json.usd.krw.toFixed(2)),
            unit: cfg.unit,
            source_name: "Fawazahmed0 Currency API (CDN)",
            source_url: endpointUrl,
            source_time: srcTime,
            fetched_at: fetchedAt,
            record_timezone: "Asia/Seoul",
            record_date: kstDate(fetchedAt)
          },
          sparkline: null
        };
      }
      return null;
    }

    if (cfg.signal_id === "seoul-temperature-c") {
      if (json && json.current && typeof json.current.temperature_2m === "number" && typeof json.current.time === "string") {
        const sourceTimeIso = json.current.time.length === 16 ? `${json.current.time}:00+09:00` : json.current.time;
        const hourlyVals = json.hourly && Array.isArray(json.hourly.temperature_2m)
          ? json.hourly.temperature_2m.filter((v) => typeof v === "number" && Number.isFinite(v)).slice(-24)
          : null;
        return {
          reading: {
            signal_id: cfg.signal_id,
            normalized_value: Number(json.current.temperature_2m),
            unit: (json.current_units && json.current_units.temperature_2m) || "°C",
            source_name: cfg.source_name,
            source_url: cfg.source_url,
            source_time: new Date(sourceTimeIso).toISOString(),
            fetched_at: fetchedAt,
            record_timezone: "Asia/Seoul",
            record_date: kstDate(fetchedAt)
          },
          sparkline: hourlyVals
        };
      }
      if (json && Array.isArray(json.current_condition) && json.current_condition[0] && json.current_condition[0].temp_C !== undefined) {
        const tempVal = Number(json.current_condition[0].temp_C);
        if (Number.isFinite(tempVal)) {
          return {
            reading: {
              signal_id: cfg.signal_id,
              normalized_value: tempVal,
              unit: "°C",
              source_name: "wttr.in Seoul Weather",
              source_url: "https://wttr.in/Seoul?format=j1",
              source_time: fetchedAt,
              fetched_at: fetchedAt,
              record_timezone: "Asia/Seoul",
              record_date: kstDate(fetchedAt)
            },
            sparkline: null
          };
        }
      }
      return null;
    }

    if (cfg.signal_id === "seoul-pm25") {
      if (json && json.current && typeof json.current.pm2_5 === "number" && typeof json.current.time === "string") {
        const sourceTimeIso = json.current.time.length === 16 ? `${json.current.time}:00+09:00` : json.current.time;
        const hourlyVals = json.hourly && Array.isArray(json.hourly.pm2_5)
          ? json.hourly.pm2_5.filter((v) => typeof v === "number" && Number.isFinite(v)).slice(-24)
          : null;
        return {
          reading: {
            signal_id: cfg.signal_id,
            normalized_value: Number(json.current.pm2_5),
            unit: (json.current_units && json.current_units.pm2_5) || "µg/m³",
            source_name: cfg.source_name,
            source_url: cfg.source_url,
            source_time: new Date(sourceTimeIso).toISOString(),
            fetched_at: fetchedAt,
            record_timezone: "Asia/Seoul",
            record_date: kstDate(fetchedAt)
          },
          sparkline: hourlyVals
        };
      }
      return null;
    }

    if (cfg.signal_id === "samsung-005930") {
      const tradeIso = (ymd) => {
        const s = String(ymd || "");
        if (!/^\d{8}$/.test(s)) return null;
        return new Date(`${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}T15:30:00+09:00`).toISOString();
      };
      const liveRow = json && Array.isArray(json.data) ? json.data.find((row) => row && row.s === "KRX:005930") : null;
      if (liveRow && Array.isArray(liveRow.d) && typeof liveRow.d[0] === "number" && Number.isFinite(liveRow.d[0])) {
        const close = Number(liveRow.d[0]);
        const pct = typeof liveRow.d[1] === "number" && Number.isFinite(liveRow.d[1]) ? Number(liveRow.d[1].toFixed(2)) : null;
        const change = typeof liveRow.d[2] === "number" && Number.isFinite(liveRow.d[2]) ? Number(liveRow.d[2].toFixed(2)) : null;
        const prev = change === null ? null : Number((close - change).toFixed(2));
        return {
          reading: {
            signal_id: cfg.signal_id,
            normalized_value: close,
            unit: cfg.unit,
            source_name: cfg.source_name,
            source_url: cfg.source_url,
            source_time: fetchedAt,
            fetched_at: fetchedAt,
            record_timezone: "Asia/Seoul",
            record_date: kstDate(fetchedAt)
          },
          sparkline: prev === null ? [close, close] : [prev, close],
          marketMove: change === null ? null : { change, pct }
        };
      }
      if (json && Array.isArray(json.rows) && json.rows.length) {
        const rows = json.rows.filter((row) => Array.isArray(row) && typeof row[1] === "number" && Number.isFinite(row[1]));
        if (!rows.length) return null;
        const last = rows[rows.length - 1];
        const prev = rows.length >= 2 ? rows[rows.length - 2] : null;
        const close = Number(last[1]);
        const change = prev ? Number((close - Number(prev[1])).toFixed(2)) : null;
        const pct = prev && Number(prev[1]) !== 0 ? Number(((change / Number(prev[1])) * 100).toFixed(2)) : null;
        return {
          reading: {
            signal_id: cfg.signal_id,
            normalized_value: close,
            unit: cfg.unit,
            source_name: "한국주식데이터 (확정 종가)",
            source_url: "https://aikstockdata.com/s/005930",
            source_time: tradeIso(last[0]),
            fetched_at: fetchedAt,
            record_timezone: "Asia/Seoul",
            record_date: kstDate(fetchedAt)
          },
          sparkline: rows.slice(-30).map((row) => row[1]),
          marketMove: change === null ? null : { change, pct }
        };
      }
      if (json && json.quote && typeof json.quote.close === "number" && Number.isFinite(json.quote.close)) {
        const quote = json.quote;
        const change = typeof quote.change === "number" && Number.isFinite(quote.change) ? quote.change : null;
        const pct = typeof quote.change_pct === "number" && Number.isFinite(quote.change_pct) ? quote.change_pct : null;
        return {
          reading: {
            signal_id: cfg.signal_id,
            normalized_value: Number(quote.close),
            unit: cfg.unit,
            source_name: "한국주식데이터 (확정 종가)",
            source_url: "https://aikstockdata.com/s/005930",
            source_time: tradeIso(quote.as_of),
            fetched_at: fetchedAt,
            record_timezone: "Asia/Seoul",
            record_date: kstDate(fetchedAt)
          },
          sparkline: null,
          marketMove: change === null ? null : { change, pct }
        };
      }
      return null;
    }

    return null;
  }

  async function fetchSingleSignal(cfg, { saveDaily = false } = {}) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      liveStatusBySignal[cfg.signal_id] = { freshness: "stale", error_code: "offline" };
      if (cfg.signal_id === liveState.selected_signal_id) {
        liveState = applyError(liveState, "offline");
      }
      return false;
    }

    const endpoints = cfg.endpoints || [];
    let lastErrorCode = "offline";
    let lastRetryAfter = null;

    for (let i = 0; i < endpoints.length; i++) {
      const url = endpoints[i];
      const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;

      try {
        const init = controller ? { signal: controller.signal } : {};
        if (cfg.request && url.indexOf("scanner.tradingview.com") !== -1) {
          init.method = cfg.request.method || "POST";
          init.headers = cfg.request.headers;
          init.body = cfg.request.body;
        }
        const res = await fetch(url, init);
        if (timer) clearTimeout(timer);

        if (res.status === 401 || res.status === 403) {
          lastErrorCode = "auth";
          continue;
        }
        if (res.status === 429) {
          lastErrorCode = "rate_limit";
          lastRetryAfter = res.headers && res.headers.get ? Number(res.headers.get("retry-after")) || null : null;
          continue;
        }
        if (!res.ok) {
          lastErrorCode = "schema_error";
          continue;
        }

        const json = await res.json();
        const fetchedAt = new Date().toISOString();
        const parsed = parseSignalPayload(cfg, url, json, fetchedAt);

        if (!parsed || !parsed.reading) {
          lastErrorCode = "schema_error";
          continue;
        }

        livePreviewBySignal[cfg.signal_id] = parsed.reading;
        if (parsed.sparkline && parsed.sparkline.length >= 2) {
          sparklineBySignal[cfg.signal_id] = parsed.sparkline;
        }
        if (parsed.marketMove && Number.isFinite(parsed.marketMove.change)) {
          marketMoveBySignal[cfg.signal_id] = parsed.marketMove;
        }
        liveStatusBySignal[cfg.signal_id] = { freshness: "fresh", error_code: "none" };

        if (saveDaily) {
          liveState = applySuccessfulReading(liveState, parsed.reading, { prefix: "live" });
        } else if (cfg.signal_id === liveState.selected_signal_id) {
          liveState.status = { freshness: "fresh", error_code: "none" };
        }
        return true;
      } catch (err) {
        if (timer) clearTimeout(timer);
        lastErrorCode = err && err.name === "AbortError" ? "timeout" : "offline";
      }
    }

    liveStatusBySignal[cfg.signal_id] = { freshness: "stale", error_code: lastErrorCode };
    if (cfg.signal_id === liveState.selected_signal_id) {
      liveState = applyError(liveState, lastErrorCode, { retry_after_seconds: lastRetryAfter });
    }
    return false;
  }

  async function fetchLiveReading({ saveDaily = true } = {}) {
    const cfg = SIGNAL_CONFIGS[liveState.selected_signal_id] || SIGNAL_CONFIGS["usd-krw"];
    dom.btnLiveFetch.disabled = true;
    dom.btnLiveRetry.disabled = true;
    await fetchSingleSignal(cfg, { saveDaily });
    saveState(LIVE_STORAGE_KEY, liveState);
    renderLiveUI();
    dom.btnLiveFetch.disabled = false;
    dom.btnLiveRetry.disabled = false;
  }

  async function fetchAllLiveSignals({ saveDaily = false } = {}) {
    if (dom.btnRefreshAll) dom.btnRefreshAll.disabled = true;
    await Promise.allSettled(
      SIGNAL_ORDER.map((sid) => fetchSingleSignal(SIGNAL_CONFIGS[sid], { saveDaily }))
    );
    saveState(LIVE_STORAGE_KEY, liveState);
    renderLiveUI();
    if (dom.btnRefreshAll) dom.btnRefreshAll.disabled = false;
  }

  function executeFixtureById(fixtureId) {
    const fx = FIXTURES[fixtureId];
    if (!fx) return;
    replayState = runFixture(replayState, fx);
    saveState(REPLAY_STORAGE_KEY, replayState);
    renderReplayUI();
    dom.replayLogBox.textContent = `[${fixtureId}] 실행 완료\n- freshness: ${replayState.status.freshness}\n- error_code: ${replayState.status.error_code}\n- 행 수: ${replayState.daily_readings.length}건\n- 현재 표시값: ${replayState.current_reading ? replayState.current_reading.normalized_value : "없음"}`;
  }

  function runMockClockSequence() {
    let st = resetBoardState();
    const logs = [];
    const sameDayReads = [
      { t: "2026-08-24T01:00:00.000Z", v: 100 },
      { t: "2026-08-24T06:00:00.000Z", v: 103 },
      { t: "2026-08-24T14:30:00.000Z", v: 105 }
    ];
    sameDayReads.forEach((item, idx) => {
      st = applySuccessfulReading(st, {
        signal_id: "aleph-demo-index",
        normalized_value: item.v,
        unit: "pt",
        source_name: "Mock Clock Test",
        source_url: "https://fixtures.aleph.invalid/t04/mock-clock",
        source_time: item.t,
        fetched_at: item.t,
        record_timezone: "Asia/Seoul",
        record_date: kstDate(item.t)
      }, { prefix: "demo", virtual_now: item.t });
      logs.push(`같은 날 ${idx + 1}회 (${kstDate(item.t)}, 값 ${item.v}): 행 수 = ${st.daily_readings.length}건`);
    });

    const nextDayIso = "2026-08-24T15:05:00.000Z";
    st = applySuccessfulReading(st, {
      signal_id: "aleph-demo-index",
      normalized_value: 120,
      unit: "pt",
      source_name: "Mock Clock Test",
      source_url: "https://fixtures.aleph.invalid/t04/mock-clock",
      source_time: nextDayIso,
      fetched_at: nextDayIso,
      record_timezone: "Asia/Seoul",
      record_date: kstDate(nextDayIso)
    }, { prefix: "demo", virtual_now: nextDayIso });
    logs.push(`다음 날 1회 (${kstDate(nextDayIso)}, 값 120): 행 수 = ${st.daily_readings.length}건, 전일 대비 = ${formatComparison(st.last_comparison)}`);

    replayState = st;
    saveState(REPLAY_STORAGE_KEY, replayState);
    renderReplayUI();
    dom.replayLogBox.textContent = logs.join("\n");
  }

  function runAllFixturesVerification() {
    const logs = [];
    let st = resetBoardState();
    st = runFixture(st, FIXTURES["T04-NORMAL-D1-A"]);
    st = runFixture(st, FIXTURES["T04-NORMAL-D1-B"]);
    st = runFixture(st, FIXTURES["T04-NORMAL-D2"]);
    logs.push(`[정상 시퀀스] 행 수=${st.daily_readings.length} (기대 2), 값=${st.current_reading.normalized_value} (기대 120), 전일대비=${st.last_delta} (기대 15)`);

    const failIds = ["T04-TIMEOUT", "T04-AUTH-401", "T04-RATE-429", "T04-OFFLINE", "T04-SCHEMA-BREAK"];
    for (const fid of failIds) {
      let fst = resetBoardState();
      fst = runFixture(fst, FIXTURES["T04-NORMAL-D1-A"]);
      fst = runFixture(fst, FIXTURES["T04-NORMAL-D1-B"]);
      fst = runFixture(fst, FIXTURES[fid]);
      logs.push(`[${fid}] ${fst.status.freshness}/${fst.status.error_code}, 행 수=${fst.daily_readings.length}, 마지막 정상값=${fst.current_reading.normalized_value}`);
    }

    let rst = resetBoardState();
    rst = runFixture(rst, FIXTURES["T04-NORMAL-D1-A"]);
    rst = runFixture(rst, FIXTURES["T04-NORMAL-D1-B"]);
    rst = runFixture(rst, FIXTURES["T04-TIMEOUT"]);
    rst = runFixture(rst, FIXTURES["T04-RECOVER-D2"]);
    logs.push(`[복구 시퀀스] ${rst.status.freshness}/${rst.status.error_code}, 행 수=${rst.daily_readings.length}, 값=${rst.current_reading.normalized_value}, 전일대비=${rst.last_delta}`);

    replayState = rst;
    saveState(REPLAY_STORAGE_KEY, replayState);
    renderReplayUI();
    dom.replayLogBox.textContent = logs.join("\n");
  }

  function buildFixtureButtons() {
    dom.fixtureButtons.innerHTML = "";
    for (const fid of FIXTURE_ORDER) {
      const fx = FIXTURES[fid];
      if (!fx) continue;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn fixture-btn";
      const strong = document.createElement("strong");
      strong.textContent = fid;
      const span = document.createElement("span");
      span.textContent = fx.description_ko;
      btn.appendChild(strong);
      btn.appendChild(span);
      btn.addEventListener("click", () => executeFixtureById(fid));
      dom.fixtureButtons.appendChild(btn);
    }
  }

  dom.tabLive.addEventListener("click", () => {
    dom.livePanel.classList.remove("hidden");
    dom.replayPanel.classList.add("hidden");
    dom.tabReplay.classList.remove("hidden");
  });

  dom.tabReplay.addEventListener("click", () => {
    dom.livePanel.classList.add("hidden");
    dom.replayPanel.classList.remove("hidden");
    dom.tabReplay.classList.add("hidden");
  });

  if (dom.btnRefreshAll) {
    dom.btnRefreshAll.addEventListener("click", () => fetchAllLiveSignals({ saveDaily: false }));
  }

  dom.btnLiveFetch.addEventListener("click", () => fetchLiveReading({ saveDaily: true }));
  dom.btnLiveRetry.addEventListener("click", () => fetchLiveReading({ saveDaily: true }));

  function triggerFileDownload(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      if (a.parentNode) a.parentNode.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function escapeCsvCell(val) {
    const s = String(val ?? "");
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }

  dom.btnDownloadLiveCsv.addEventListener("click", () => {
    const cfg = SIGNAL_CONFIGS[liveState.selected_signal_id] || SIGNAL_CONFIGS["usd-krw"];
    let rows = (liveState.daily_readings || []).filter((r) => r.signal_id === cfg.signal_id);
    if (!rows.length && livePreviewBySignal[cfg.signal_id]) {
      const cur = livePreviewBySignal[cfg.signal_id];
      rows = [{
        signal_id: cur.signal_id,
        record_date: cur.record_date,
        normalized_value: cur.normalized_value,
        unit: cur.unit,
        first_fetched_at: cur.fetched_at,
        last_fetched_at: cur.fetched_at,
        reading: cur
      }];
    }
    const header = ["signal_id", "record_date(KST)", "normalized_value", "unit", "source_name", "source_url", "source_time", "first_fetched_at", "last_fetched_at"];
    const csvLines = [header.join(",")];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const rd = r.reading || {};
      csvLines.push([
        r.signal_id,
        r.record_date,
        r.normalized_value,
        r.unit,
        rd.source_name || cfg.source_name,
        rd.source_url || cfg.source_url,
        rd.source_time || "",
        r.first_fetched_at || "",
        r.last_fetched_at || ""
      ].map(escapeCsvCell).join(","));
    }
    const bom = "\uFEFF";
    triggerFileDownload(`t04_${cfg.signal_id}_daily_${kstDate(new Date().toISOString())}.csv`, bom + csvLines.join("\r\n"), "text/csv;charset=utf-8;");
  });

  dom.btnDownloadLiveJson.addEventListener("click", () => {
    const cfg = SIGNAL_CONFIGS[liveState.selected_signal_id] || SIGNAL_CONFIGS["usd-krw"];
    const readings = (liveState.daily_readings && liveState.daily_readings.length)
      ? liveState.daily_readings
      : (livePreviewBySignal[cfg.signal_id] ? [{
          record_id: `preview-${cfg.signal_id}-${livePreviewBySignal[cfg.signal_id].record_date}`,
          signal_id: cfg.signal_id,
          record_date: livePreviewBySignal[cfg.signal_id].record_date,
          normalized_value: livePreviewBySignal[cfg.signal_id].normalized_value,
          unit: livePreviewBySignal[cfg.signal_id].unit,
          first_fetched_at: livePreviewBySignal[cfg.signal_id].fetched_at,
          last_fetched_at: livePreviewBySignal[cfg.signal_id].fetched_at,
          reading: livePreviewBySignal[cfg.signal_id]
        }] : []);
    const payload = {
      exported_at: new Date().toISOString(),
      selected_signal_id: cfg.signal_id,
      daily_readings: readings
    };
    triggerFileDownload(`t04_live_backup_${kstDate(new Date().toISOString())}.json`, JSON.stringify(payload, null, 2), "application/json");
  });

  dom.liveJsonRestoreInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const list = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.daily_readings) ? parsed.daily_readings : null);
        if (!list) {
          dom.liveJsonPreview.textContent = "복원 실패: 올바른 일별 기록 JSON 형식이 아닙니다.";
          return;
        }
        let restoredState = resetBoardState();
        restoredState.selected_signal_id = liveState.selected_signal_id;
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          const reading = item && item.reading ? item.reading : item;
          restoredState = applySuccessfulReading(restoredState, reading, { prefix: "live" });
        }
        liveState = restoredState;
        saveState(LIVE_STORAGE_KEY, liveState);
        renderLiveUI();
      } catch (_err) {
        dom.liveJsonPreview.textContent = "복원 실패: JSON 파싱 또는 스키마 검증 오류";
      } finally {
        dom.liveJsonRestoreInput.value = "";
      }
    };
    reader.readAsText(file, "utf-8");
  });

  dom.btnLiveClear.addEventListener("click", () => {
    const keepSignal = liveState.selected_signal_id;
    livePreviewBySignal = {};
    liveStatusBySignal = {};
    sparklineBySignal = {};
    marketMoveBySignal = {};
    liveState = resetBoardState();
    liveState.selected_signal_id = keepSignal;
    saveState(LIVE_STORAGE_KEY, liveState);
    renderLiveUI();
  });

  dom.btnReplayReset.addEventListener("click", () => {
    replayState = resetBoardState();
    saveState(REPLAY_STORAGE_KEY, replayState);
    renderReplayUI();
    dom.replayLogBox.textContent = "합성 평가 상태가 빈 상태로 초기화되었습니다.";
  });
  dom.btnReplayRecover.addEventListener("click", () => executeFixtureById("T04-RECOVER-D2"));
  dom.btnRunMockClock.addEventListener("click", runMockClockSequence);
  dom.btnRunAllFixtures.addEventListener("click", runAllFixturesVerification);

  window.addEventListener("load", () => {
    buildFixtureButtons();
    renderLiveUI();
    renderReplayUI();
    fetchAllLiveSignals({ saveDaily: false });
  });
})();
