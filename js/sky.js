// 해 위치와 김해 날씨
(function () {
  const GIMHAE = { lat: 35.2285, lon: 128.8894 };
  const rad = Math.PI / 180;

  // 지금 시각의 해 높이(alt)와 방향(az, 북쪽=0, 시계방향)을 계산해요
  function sunPosition(date) {
    const d = date.getTime() / 86400000 - 10957.5;
    const g = (357.529 + 0.98560028 * d) * rad;
    const q = 280.459 + 0.98564736 * d;
    const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * rad;
    const e = (23.439 - 0.00000036 * d) * rad;
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
    const dec = Math.asin(Math.sin(e) * Math.sin(L));
    const gmst = (18.697374558 + 24.06570982441908 * d) % 24;
    const H = ((gmst * 15 + GIMHAE.lon) * rad) - ra;
    const lat = GIMHAE.lat * rad;
    const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H));
    const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(H));
    return { alt: alt / rad, az: ((az / rad) + 360) % 360 };
  }

  // 하늘 4단계: 아침 / 낮 / 저녁 / 밤
  function phaseOf(date, sun) {
    if (sun.alt < -4) return 'night';
    if (sun.alt < 12) {
      const h = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Asia/Seoul' }).format(date));
      return h < 12 ? 'morning' : 'evening';
    }
    return 'day';
  }

  // 날씨 코드(Open-Meteo) → 우리 학교 날씨 5가지
  function kindOf(code, pm10, wind, gust) {
    // 태풍·강풍: 바람이 초속 약 14m(시속 50km) 넘거나 돌풍이 시속 70km 넘을 때
    if ((wind != null && wind >= 50) || (gust != null && gust >= 70)) return 'storm';
    if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return 'rain';
    if (code === 45 || code === 48 || (pm10 != null && pm10 >= 81)) return 'fog';
    if (code >= 2) return 'cloudy';
    return 'clear';
  }

  async function fetchWeather() {
    const base = `latitude=${GIMHAE.lat}&longitude=${GIMHAE.lon}&timezone=Asia%2FSeoul`;
    const w = await fetch(`https://api.open-meteo.com/v1/forecast?${base}&current=weather_code,temperature_2m,wind_speed_10m,wind_gusts_10m`).then((r) => r.json());
    let pm10 = null;
    try {
      const a = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${base}&current=pm10`).then((r) => r.json());
      pm10 = a.current && a.current.pm10;
    } catch (e) { /* 미세먼지는 못 받아도 괜찮아요 */ }
    const cur = w.current;
    return { kind: kindOf(cur.weather_code, pm10, cur.wind_speed_10m, cur.wind_gusts_10m), temp: cur.temperature_2m, pm10 };
  }

  // 계절: 김해 기준 달(月)로 정해요. 3~5 봄, 6~8 여름, 9~11 가을, 12~2 겨울
  function seasonOf(date) {
    const m = Number(new Intl.DateTimeFormat('en-GB', { month: 'numeric', timeZone: 'Asia/Seoul' }).format(date));
    return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
  }

  window.S4A = window.S4A || {};
  window.S4A.sky = { sunPosition, phaseOf, fetchWeather, seasonOf };
})();
