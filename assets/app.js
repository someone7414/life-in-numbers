/* So far: the report. Everything runs in the browser. */
(function () {
  const BASE = document.currentScript.src.replace(/assets\/app\.js.*$/, '');
  const $ = (s, el = document) => el.querySelector(s);
  const lang = () => (document.documentElement.dataset.lang === 'zh' ? 'zh' : 'en');
  const loc = () => (lang() === 'zh' ? 'zh-Hant-TW' : 'en');
  const DAY = 86400000, YEAR = 365.2425 * DAY;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const TX = {
    en: {
      age: (y, d) => `${y} years and ${d} days`, born: 'Born', bornOn: (s) => `Born ${s}`,
      soFar: 'So far', soFarSub: 'Counting live from the moment you were born',
      seconds: 'seconds alive', heart: 'heartbeats', km: 'km around the Sun', breaths: 'breaths', sleep: 'years asleep',
      moons: 'full moons', galaxy: 'km through the Milky Way', spins: 'times Earth has turned',
      next: 'Coming up', nextSub: 'Round numbers worth a small celebration', passed: 'Already behind you',
      bday: (n) => `Turning ${n}`, days: (n) => `Day ${n}`, weeks: (n) => `Week ${n}`, secs: (n) => `${n} seconds`, mins: (n) => `${n} minutes`,
      beats: (n) => `${n} heartbeats`, inDays: (n) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`), ago: (n) => `${n} days ago`,
      planets: 'Your age elsewhere', planetsSub: 'One year is one trip around the Sun. Other planets take longer, or much less.',
      marsNext: (s) => `Next birthday on Mars: ${s}`,
      world: 'Then and now', worldSub: (y, c) => `The world in ${y}, the year you arrived, next to the latest figures. ${c} on the left, the whole world on the right.`,
      pop: 'Population', life: 'Life expectancy', fert: 'Children per woman', u5: 'Child deaths before 5, per 1,000', median: 'Median age',
      urban: 'Living in cities', net: 'Using the internet', co2: 'CO₂ in the air', yrs: 'yrs', ppm: 'ppm',
      worldName: 'World', nodata: 'no data', babies: (n, d) => `About ${n} babies were born around the world on ${d}. Every one of them shares your birthday.`,
      sky: 'The sky the night you were born', skySub: (p, t) => `Over ${p} at ${t}, local time. Drag the sky to move through the night.`,
      dragHint: 'Drag sideways to change the hour', reset: 'Back to birth time',
      moonLine: (ph, pc) => `${ph}, ${pc}% lit`, planetsUp: 'Planets above the horizon', none: 'none',
      daySky: 'The Sun was up at this hour, so the stars were hidden. This is the sky behind the daylight.',
      sunIn: (a, b) => `Astrology says ${a}. The Sun was really in front of ${b}.`, sunSame: (a) => `The Sun was in front of ${a}, matching your star sign.`,
      weeksT: 'Your life in weeks', weeksSub: (n, le, c) => `Each dot is one week, 52 to a year, 90 years in all. You have lived ${n} weeks. A baby born in ${c} today can expect about ${le} years.`,
      poster: 'Make my poster', posterSub: 'Your birth sky and your numbers on one page, ready to save or share',
      share: 'Copy link to this report', copied: 'Link copied',
      mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', moon: 'Moon',
      compass: ['N', 'E', 'S', 'W'], future: 'That date is in the future.',
      phase: ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'],
      con: { Sgr: 'Sagittarius', Cap: 'Capricornus', Aqr: 'Aquarius', Psc: 'Pisces', Ari: 'Aries', Tau: 'Taurus', Gem: 'Gemini', Cnc: 'Cancer', Leo: 'Leo', Vir: 'Virgo', Lib: 'Libra', Sco: 'Scorpius', Oph: 'Ophiuchus' },
      sign: { Sgr: 'Sagittarius', Cap: 'Capricorn', Aqr: 'Aquarius', Psc: 'Pisces', Ari: 'Aries', Tau: 'Taurus', Gem: 'Gemini', Cnc: 'Cancer', Leo: 'Leo', Vir: 'Virgo', Lib: 'Libra', Sco: 'Scorpio' },
      y: 'years',
    },
    zh: {
      age: (y, d) => `${y} 歲又 ${d} 天`, born: '出生', bornOn: (s) => `出生於 ${s}`,
      soFar: '至今', soFarSub: '從你出生那一刻起，即時計算',
      seconds: '秒', heart: '次心跳', km: '公里，繞著太陽', breaths: '次呼吸', sleep: '年在睡覺',
      moons: '次滿月', galaxy: '公里，穿越銀河', spins: '次地球自轉',
      next: '即將到來', nextSub: '值得小小慶祝一下的整數', passed: '已經走過',
      bday: (n) => `${n} 歲生日`, days: (n) => `第 ${n} 天`, weeks: (n) => `第 ${n} 週`, secs: (n) => `第 ${n} 秒`, mins: (n) => `第 ${n} 分鐘`,
      beats: (n) => `第 ${n} 次心跳`, inDays: (n) => (n === 0 ? '今天' : n === 1 ? '明天' : `${n} 天後`), ago: (n) => `${n} 天前`,
      planets: '你在其他行星上的年齡', planetsSub: '一歲就是繞太陽一圈。其他行星繞得更久，或快得多。',
      marsNext: (s) => `下一個火星生日：${s}`,
      world: '當年與現在', worldSub: (y, c) => `你出生的 ${y} 年，和最新數據並排比較。左邊是${c}，右邊是全世界。`,
      pop: '人口', life: '平均壽命', fert: '每位女性生育數', u5: '每千名兒童五歲前死亡', median: '年齡中位數',
      urban: '住在城市', net: '使用網路', co2: '大氣二氧化碳', yrs: '歲', ppm: 'ppm',
      worldName: '全世界', nodata: '無資料', babies: (n, d) => `${d}這一天，全世界大約有 ${n} 個嬰兒出生，每一個都和你同一天生日。`,
      sky: '你出生那晚的星空', skySub: (p, t) => `${p}上空，當地時間 ${t}。左右拖動星空，可以在夜裡前後移動。`,
      dragHint: '左右拖動來改變時間', reset: '回到出生時間',
      moonLine: (ph, pc) => `${ph}，亮面 ${pc}%`, planetsUp: '地平線上的行星', none: '沒有',
      daySky: '這個時間太陽還在天上，星星被日光蓋住了。畫面是藏在日光後面的星空。',
      sunIn: (a, b) => `星座運勢說你是${a}，但太陽當時其實在${b}前方。`, sunSame: (a) => `太陽當時在${a}前方，和你的星座一致。`,
      weeksT: '你的人生週曆', weeksSub: (n, le, c) => `每一點是一週，一年 52 點，共 90 年。你已經活了 ${n} 週。今天在${c}出生的嬰兒，平均可以活到約 ${le} 歲。`,
      poster: '製作我的海報', posterSub: '出生星空和你的數字放在同一頁，可以保存或分享',
      share: '複製這份報告的連結', copied: '已複製連結',
      mercury: '水星', venus: '金星', mars: '火星', jupiter: '木星', saturn: '土星', moon: '月亮',
      compass: ['北', '東', '南', '西'], future: '這個日期還沒到。',
      phase: ['新月', '眉月', '上弦月', '盈凸月', '滿月', '虧凸月', '下弦月', '殘月'],
      con: { Sgr: '人馬座', Cap: '摩羯座', Aqr: '寶瓶座', Psc: '雙魚座', Ari: '白羊座', Tau: '金牛座', Gem: '雙子座', Cnc: '巨蟹座', Leo: '獅子座', Vir: '室女座', Lib: '天秤座', Sco: '天蠍座', Oph: '蛇夫座' },
      sign: { Sgr: '射手座', Cap: '摩羯座', Aqr: '水瓶座', Psc: '雙魚座', Ari: '牡羊座', Tau: '金牛座', Gem: '雙子座', Cnc: '巨蟹座', Leo: '獅子座', Vir: '處女座', Lib: '天秤座', Sco: '天蠍座' },
      y: '歲',
    },
  };
  const t = () => TX[lang()];
  const nf = (n, d = 0) => new Intl.NumberFormat(loc(), { maximumFractionDigits: d, minimumFractionDigits: d }).format(n);
  const compact = (n) => new Intl.NumberFormat(loc(), { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  const dfmt = (ms, opts) => new Intl.DateTimeFormat(loc(), Object.assign({ timeZone: 'UTC' }, opts)).format(new Date(ms));
  const longDate = (ms) => dfmt(ms, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });

  // Approximate local time zone from the capital, with fixes for large countries
  const TZ = { CHN: 8, IND: 5.5, ESP: 1, FRA: 1, BEL: 1, NLD: 1, LUX: 1, ARG: -3, KOR: 9, JPN: 9, HKG: 8, MAC: 8, SGP: 8, MYS: 8, PHL: 8, IDN: 7, VNM: 7, THA: 7, IRN: 3.5, NPL: 5.75, MMR: 6.5, AFG: 4.5, USA: -5, CAN: -5, RUS: 3, AUS: 10, NZL: 12, GBR: 0, PRT: 0, IRL: 0, BRA: -3, MEX: -6, CHL: -4, ISL: 0, LKA: 5.5, TWN: 8, MNG: 8, KAZ: 5 };

  // Age bands: [until age in years, value]
  const HEART = [[1, 125], [3, 110], [6, 100], [12, 88], [18, 80], [200, 75]]; // beats per minute
  const BREATH = [[1, 40], [3, 28], [6, 24], [12, 20], [18, 17], [200, 15]]; // breaths per minute
  const SLEEP = [[1, 14], [3, 12.5], [6, 11], [13, 10], [18, 9], [200, 7.5]]; // hours per day
  function integrate(bands, years) {
    let prev = 0, sum = 0;
    for (const [until, v] of bands) {
      const span = Math.max(0, Math.min(years, until) - prev);
      sum += span * v;
      prev = until;
      if (years <= until) break;
    }
    return sum; // value * years
  }
  const MIN_PER_YEAR = 525949.2;
  const beatsAt = (yrs) => integrate(HEART, yrs) * MIN_PER_YEAR;
  const PLANETS = [['mercury', 0.2408467], ['venus', 0.61519726], ['mars', 1.8808158], ['jupiter', 11.862615], ['saturn', 29.447498]];

  let META = null, SKY = null, state = null, cache = {};
  const getJSON = (p) => (cache[p] = cache[p] || fetch(BASE + p).then((r) => r.json()));

  const form = $('#entry'), report = $('#report');
  if (!form) return;
  const fDate = $('#f-date'), fTime = $('#f-time'), fCountry = $('#f-country');
  fDate.max = new Date().toISOString().slice(0, 10);

  function countryName(iso2, fallback) {
    try {
      return new Intl.DisplayNames([lang() === 'zh' ? 'zh-Hant-TW' : 'en'], { type: 'region' }).of(iso2) || fallback;
    } catch (e) {
      return fallback;
    }
  }
  function fillCountries(selected) {
    const rows = META.countries.map((c) => [c[0], countryName(c[1], c[2])]);
    rows.sort((a, b) => a[1].localeCompare(b[1], loc()));
    fCountry.innerHTML = rows.map(([iso, n]) => `<option value="${iso}">${n}</option>`).join('');
    fCountry.value = selected;
  }
  function guessCountry() {
    const tag = navigator.language || 'en-US';
    let region = '';
    try { region = new Intl.Locale(tag).maximize().region || ''; } catch (e) { /* ignore */ }
    if (/^zh/i.test(tag) && !/CN|HK|MO|SG/.test(region)) region = 'TW';
    const hit = META.countries.find((c) => c[1] === region);
    return hit ? hit[0] : 'TWN';
  }

  function readHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    return { d: h.get('d'), t: h.get('t'), c: h.get('c') };
  }

  function heroSky() {
    const cv = $('#hero-sky');
    if (!cv || !META || !SKY) return;
    const c = META.countries.find((r) => r[0] === fCountry.value);
    if (!c) return;
    const tz = TZ[c[0]] != null ? TZ[c[0]] : Math.round((c[4] / 15) * 2) / 2;
    const now = Date.now(), local = new Date(now + tz * 3600000);
    let ms = now;
    const h = local.getUTCHours();
    if (h >= 6 && h < 18) ms = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 21, 0) - tz * 3600000;
    const size = cv.clientWidth, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = cv.height = Math.round(size * dpr);
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    Sky.draw(ctx, { cx: size / 2, cy: size / 2, r: size / 2 - 20, ms, lat: c[3], lon: c[4], data: SKY, lang: lang(), labels: t(), compass: t().compass, starNames: true,
      theme: { compass: getComputedStyle(document.documentElement).getPropertyValue('--muted').trim(), rim: 'rgba(18,26,44,.12)' } });
    const time = dfmt(ms + tz * 3600000, { hour: '2-digit', minute: '2-digit', hour12: false });
    const place = countryName(c[1], c[2]);
    $('#hero-cap').textContent = lang() === 'zh' ? `今晚 ${time}，${place}上空。你出生那晚的星空在報告裡。` : `Tonight at ${time} over ${place}. Your report shows the sky the night you were born.`;
  }
  fCountry.addEventListener('change', heroSky);
  document.addEventListener('sf-lang', () => setTimeout(heroSky));
  window.addEventListener('resize', () => setTimeout(heroSky, 150));

  getJSON('assets/data/meta.json').then((m) => {
    META = m;
    getJSON('assets/data/sky.json').then((sk) => { SKY = sk; heroSky(); });
    const h = readHash();
    fillCountries(h.c && META.countries.some((c) => c[0] === h.c) ? h.c : guessCountry());
    const qy = new URLSearchParams(location.search).get('y');
    if (h.d) {
      fDate.value = h.d;
      if (h.t) fTime.value = h.t;
      run(false);
    } else if (qy && /^\d{4}$/.test(qy)) {
      fDate.value = `${qy}-01-01`;
      fDate.focus();
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    run(true);
  });
  document.addEventListener('sf-lang', () => {
    if (!META) return;
    fillCountries(fCountry.value);
    if (state) render();
  });

  async function run(scroll) {
    const d = fDate.value;
    if (!d) return;
    const [Y, M, D] = d.split('-').map(Number);
    const iso = fCountry.value;
    const c = META.countries.find((r) => r[0] === iso);
    const tz = TZ[iso] != null ? TZ[iso] : Math.round((c[4] / 15) * 2) / 2;
    const hasTime = !!fTime.value;
    const [hh, mm] = hasTime ? fTime.value.split(':').map(Number) : [12, 0];
    const birth = Date.UTC(Y, M - 1, D, hh, mm) - tz * 3600000;
    if (birth > Date.now()) {
      alertInline(t().future);
      return;
    }
    const skyMs = hasTime ? birth : Date.UTC(Y, M - 1, D, 21, 0) - tz * 3600000;
    const params = new URLSearchParams({ d, c: iso });
    if (hasTime) params.set('t', fTime.value);
    history.replaceState(null, '', '#' + params.toString());
    const [cdata, wdata, sky] = await Promise.all([getJSON(`assets/data/c/${iso}.json`), getJSON('assets/data/c/WLD.json'), getJSON('assets/data/sky.json')]);
    SKY = sky;
    state = { Y, M, D, iso, iso2: c[1], cname: c[2], lat: c[3], lon: c[4], tz, hasTime, birth, skyMs, cdata, wdata, skyOffset: 0 };
    report.hidden = false;
    render();
    if (scroll) report.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  function alertInline(msg) {
    let n = $('.form-msg', form);
    if (!n) {
      n = document.createElement('p');
      n.className = 'form-msg';
      n.setAttribute('role', 'status');
      form.appendChild(n);
    }
    n.textContent = msg;
  }

  // ------------------------------------------------------------ numbers
  function counts(now) {
    const s = state, ms = now - s.birth, yrs = ms / YEAR;
    return {
      ms, yrs,
      seconds: ms / 1000,
      heart: beatsAt(yrs),
      breaths: integrate(BREATH, yrs) * MIN_PER_YEAR,
      sleepYears: integrate(SLEEP, yrs) / 24,
      km: yrs * 940e6,
      galaxy: (ms / 1000) * 230,
      moons: Sky.fullMoonsBetween(s.birth, now),
      spins: Math.floor(ms / 86164091),
    };
  }
  function ageParts(now) {
    const s = state, d = new Date(now + s.tz * 3600000);
    let y = d.getUTCFullYear() - s.Y;
    let last = Date.UTC(s.Y + y, s.M - 1, s.D);
    if (last > Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())) { y -= 1; last = Date.UTC(s.Y + y, s.M - 1, s.D); }
    const days = Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - last) / DAY);
    return { y, days };
  }

  function milestones(now) {
    const s = state, L = t(), out = [];
    const birthDay = Date.UTC(s.Y, s.M - 1, s.D);
    const add = (label, ms, big) => out.push({ label, ms, big });
    const { y } = ageParts(now);
    for (let k = y + 1; k <= y + 1; k++) add(L.bday(k), Date.UTC(s.Y + k, s.M - 1, s.D), true);
    [5000, 10000, 15000, 20000, 25000, 30000, 35000].forEach((n) => add(L.days(nf(n)), birthDay + (n - 1) * DAY));
    [1000, 2000, 3000, 4000].forEach((n) => add(L.weeks(nf(n)), birthDay + n * 7 * DAY));
    [5e8, 1e9, 1.5e9, 2e9, 2.5e9, 3e9].forEach((n) => add(L.secs(compact(n)), s.birth + n * 1000));
    [1e7, 2e7, 3e7, 4e7].forEach((n) => add(L.mins(compact(n)), s.birth + n * 60000));
    [1e9, 2e9, 3e9].forEach((n) => {
      let lo = 0, hi = 120;
      for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (beatsAt(mid) < n) lo = mid; else hi = mid; }
      add(L.beats(compact(n)), s.birth + lo * YEAR);
    });
    out.sort((a, b) => a.ms - b.ms);
    const today = Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate());
    const up = out.filter((m) => m.ms >= today - DAY / 2).slice(0, 6);
    const past = out.filter((m) => m.ms < today - DAY / 2).slice(-3).reverse();
    return { up, past, today };
  }

  function val(series, year) {
    if (!series) return null;
    if (series[year] != null) return [series[year], year];
    const ys = Object.keys(series).map(Number).sort((a, b) => a - b);
    if (!ys.length) return null;
    const best = ys.reduce((b, y) => (Math.abs(y - year) < Math.abs(b - year) ? y : b), ys[0]);
    return Math.abs(best - year) <= 3 ? [series[best], best] : null;
  }
  function last(series) {
    if (!series) return null;
    const ys = Object.keys(series).map(Number);
    if (!ys.length) return null;
    const y = Math.max(...ys);
    return [series[y], y];
  }

  // ------------------------------------------------------------ render
  let tickTimer = null;
  function render() {
    const s = state, L = t(), now = Date.now(), c = counts(now), a = ageParts(now);
    const place = countryName(s.iso2, s.cname);
    const bornStr = longDate(Date.UTC(s.Y, s.M - 1, s.D));
    const ms = milestones(now);
    const tiles = [
      ['heart', c.heart, L.heart, true], ['km', c.km, L.km, true], ['breaths', c.breaths, L.breaths],
      ['moons', c.moons, L.moons], ['sleep', c.sleepYears, L.sleep, false, 1], ['spins', c.spins, L.spins],
      ['galaxy', c.galaxy, L.galaxy, true],
    ];
    const wideTile = { heart: 1, galaxy: 1 };
    const msRow = (m, past) => {
      const n = Math.round(Math.abs(m.ms - ms.today) / DAY);
      return `<li class="${past ? 'past' : ''}"><span class="ms-label">${m.label}</span><span class="ms-date">${longDate(m.ms)}</span><span class="ms-when">${past ? L.ago(nf(n)) : L.inDays(n)}</span></li>`;
    };
    const planetRows = PLANETS.map(([k, p]) => {
      const age = c.yrs / p;
      return `<div class="planet"><span class="pl-dot pl-${k}" aria-hidden="true"></span><span class="pl-name">${L[k]}</span><span class="pl-age">${nf(age, age < 10 ? 1 : 0)}</span></div>`;
    }).join('');
    const marsYear = 1.8808158 * YEAR;
    const nextMars = s.birth + Math.ceil(c.ms / marsYear) * marsYear;

    // then and now
    const by = s.Y;
    const rows = [
      ['pop', 'p', (v) => compact(v)], ['life', 'l', (v) => nf(v, 1) + ' ' + L.yrs], ['fert', 'f', (v) => nf(v, 1)],
      ['u5', 'u', (v) => nf(v, 0)], ['median', 'm', (v) => nf(v, 1) + ' ' + L.yrs], ['urban', 'r', (v) => nf(v, 0) + '%'], ['net', 'n', (v) => nf(v, 0) + '%'],
    ];
    const cellPair = (series, key, f) => {
      let th = val(series, by);
      if (key === 'n' && by < 1990) th = [0, by];
      const nw = last(series);
      if (!th && !nw) return `<td class="na" colspan="2">${L.nodata}</td>`;
      return `<td><span class="then">${th ? f(th[0]) : '–'}</span></td><td><span class="now">${nw ? f(nw[0]) : '–'}</span><small>${nw ? nw[1] : ''}</small></td>`;
    };
    const worldRows = rows.map(([k, key, f]) => `<tr><th>${L[k]}</th>${cellPair(s.cdata[key], key, f)}${cellPair(s.wdata[key], key, f)}</tr>`).join('');
    const co2 = META.co2, co2Then = co2[by] || (by < 1959 ? null : null), co2Now = last(co2);
    const co2Row = `<tr><th>${L.co2}</th><td colspan="2" class="na"></td><td><span class="then">${co2Then ? nf(co2Then, 0) + ' ' + L.ppm : '–'}</span></td><td><span class="now">${nf(co2Now[0], 0)} ${L.ppm}</span><small>${co2Now[1]}</small></td></tr>`;
    const wp = val(s.wdata.p, by), cbr = META.cbr[by] || META.cbr[Math.max(1960, Math.min(2024, by))];
    const babies = wp && cbr ? (wp[0] * cbr) / 1000 / 365.25 : null;
    const leNow = last(s.cdata.l) || last(s.wdata.l);
    const fromYear = val(s.cdata.p, by) ? Math.max(by, Math.min(...Object.keys(s.cdata.p).map(Number))) : by;

    report.innerHTML = `
<section class="r-head wrap">
  <p class="eyebrow">${L.bornOn(bornStr)} · ${place}</p>
  <h2 class="age">${L.age(a.y, a.days)}</h2>
  <div class="ticker"><span class="tick-n" data-tick="seconds">${nf(c.seconds)}</span><span class="tick-l">${L.seconds}</span></div>
  <div class="r-actions">
    <button class="btn primary" type="button" id="open-poster">${L.poster}</button>
    <button class="btn" type="button" id="copy-link">${L.share}</button>
  </div>
</section>
<section class="wrap block">
  <h2>${L.soFar}</h2><p class="muted">${L.soFarSub}</p>
  <div class="tiles">${tiles.map(([k, v, lab, live, dp]) => `<div class="tile${wideTile[k] ? ' tile-lead' : ''}${nf(v, dp || 0).length > 10 ? ' tile-long' : ''}"><span class="tile-n"${live ? ` data-tick="${k}"` : ''}>${nf(v, dp || 0)}</span><span class="tile-l">${lab}</span></div>`).join('')}</div>
</section>
<section class="wrap block">
  <h2>${L.next}</h2><p class="muted">${L.nextSub}</p>
  <ol class="ms">${ms.up.map((m) => msRow(m)).join('')}</ol>
  ${ms.past.length ? `<h3 class="ms-h">${L.passed}</h3><ol class="ms">${ms.past.map((m) => msRow(m, true)).join('')}</ol>` : ''}
</section>
<section class="wrap block sky-block">
  <div class="sky-card">
    <div class="sky-text">
      <h2>${L.sky}</h2>
      <p class="sky-sub" id="sky-sub"></p>
      <ul class="sky-facts" id="sky-facts"></ul>
      <button class="btn ghost-dark" type="button" id="sky-reset" hidden>${L.reset}</button>
    </div>
    <div class="sky-stage">
      <canvas id="sky" aria-label="${L.sky}" role="img"></canvas>
      <p class="sky-hint">${L.dragHint}</p>
    </div>
  </div>
</section>
<section class="wrap block">
  <h2>${L.world}</h2><p class="muted">${L.worldSub(fromYear, place)}</p>
  <div class="table-wrap"><table class="cmp cmp4">
    <thead><tr><th></th><th colspan="2">${place}</th><th colspan="2">${L.worldName}</th></tr>
    <tr class="sub"><th></th><th>${fromYear}</th><th>${lang() === 'zh' ? '最新' : 'Latest'}</th><th>${fromYear}</th><th>${lang() === 'zh' ? '最新' : 'Latest'}</th></tr></thead>
    <tbody>${worldRows}${co2Row}</tbody></table></div>
  ${babies ? `<p class="callout">${L.babies(nf(Math.round(babies / 1000) * 1000), lang() === 'zh' ? `${s.Y} 年 ${s.M} 月 ${s.D} 日` : dfmt(Date.UTC(s.Y, s.M - 1, s.D), { year: 'numeric', month: 'long', day: 'numeric' }))}</p>` : ''}
</section>
<section class="wrap block">
  <h2>${L.planets}</h2><p class="muted">${L.planetsSub}</p>
  <div class="planets">${planetRows}</div>
  <p class="muted small">${L.marsNext(longDate(nextMars))}</p>
</section>
<section class="wrap block">
  <h2>${L.weeksT}</h2><p class="muted">${L.weeksSub(nf(Math.floor(c.ms / (7 * DAY))), leNow ? nf(leNow[0], 0) : '–', place)}</p>
  <canvas id="weeks" class="weeks" aria-hidden="true"></canvas>
</section>
<section class="wrap block poster-cta card">
  <div><h2>${L.poster}</h2><p class="muted">${L.posterSub}</p></div>
  <button class="btn primary" type="button" id="open-poster-2">${L.poster}</button>
</section>`;

    $('#copy-link').addEventListener('click', async (e) => {
      try { await navigator.clipboard.writeText(location.href); e.target.textContent = L.copied; } catch (err) { /* ignore */ }
    });
    const openPoster = () => window.Poster && window.Poster.open(posterData());
    $('#open-poster').addEventListener('click', openPoster);
    $('#open-poster-2').addEventListener('click', openPoster);
    setupSky();
    drawWeeks(c, leNow ? leNow[0] : null);
    clearInterval(tickTimer);
    tickTimer = setInterval(tick, 1000 / 4);
  }

  function tick() {
    if (!state || document.hidden) return;
    const c = counts(Date.now());
    document.querySelectorAll('[data-tick]').forEach((el) => {
      el.textContent = nf(c[el.dataset.tick]);
    });
  }

  // ------------------------------------------------------------ sky
  let skyAnim = null;
  function skyTheme() {
    return { skyIn: '#0b1430', skyOut: '#14214a' };
  }
  function drawSky() {
    const cv = $('#sky');
    if (!cv) return null;
    const s = state, L = t();
    const size = cv.clientWidth, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(size * dpr)) { cv.width = Math.round(size * dpr); cv.height = Math.round(size * dpr); }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const ms = s.skyMs + s.skyOffset * 60000;
    const res = Sky.draw(ctx, {
      cx: size / 2, cy: size / 2, r: size / 2 - 22, ms, lat: s.lat, lon: s.lon, data: SKY, lang: lang(),
      labels: L, compass: L.compass, starNames: true, theme: skyTheme(),
    });
    // facts
    const local = ms + s.tz * 3600000;
    const time = dfmt(local, { hour: '2-digit', minute: '2-digit', hour12: false });
    const day = dfmt(local, { month: 'short', day: 'numeric' });
    $('#sky-sub').textContent = L.skySub(countryName(s.iso2, s.cname), s.skyOffset ? `${day} ${time}` : time);
    const ph = Sky.phaseIndex(res.moon.elong);
    const planets = res.visible.filter((k) => k !== 'moon').map((k) => L[k]);
    const sc = Sky.sunConstellation(s.M, s.D), sg = Sky.starSign(s.M, s.D);
    const facts = [
      `<li><span class="moon-ico" data-moon></span>${L.moonLine(L.phase[ph], Math.round(res.moon.frac * 100))}</li>`,
      `<li><b>${L.planetsUp}</b> ${planets.length ? planets.join(lang() === 'zh' ? '、' : ', ') : L.none}</li>`,
      `<li>${sc === sg ? L.sunSame(L.con[sc]) : L.sunIn(L.sign[sg], L.con[sc])}</li>`,
    ];
    if (res.sunAlt > -6) facts.push(`<li class="muted">${L.daySky}</li>`);
    $('#sky-facts').innerHTML = facts.join('');
    const mi = $('[data-moon]');
    if (mi) {
      const m = document.createElement('canvas');
      m.width = m.height = 36;
      Sky.moonDisc(m.getContext('2d'), 18, 18, 16, res.moon, '#2a3558');
      mi.appendChild(m);
    }
    $('#sky-reset').hidden = Math.abs(s.skyOffset) < 1;
    state.skyRes = res;
    return res;
  }

  // Direct manipulation: drag maps 1:1 to time, release carries momentum,
  // the ends rubber-band. 1 px = 2 minutes.
  function setupSky() {
    const cv = $('#sky');
    const PX = 2, LIMIT = 12 * 60;
    let drag = null;
    const rubber = (x) => {
      const over = Math.abs(x) - LIMIT;
      if (over <= 0) return x;
      const dim = 240, k = 0.55;
      return Math.sign(x) * (LIMIT + (over * dim * k) / (dim + k * over));
    };
    const stop = () => { if (skyAnim) cancelAnimationFrame(skyAnim); skyAnim = null; };
    cv.addEventListener('pointerdown', (e) => {
      stop();
      cv.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, base: state.skyOffset, hist: [[e.clientX, e.timeStamp]], raw: state.skyOffset };
      cv.classList.add('grabbing');
    });
    cv.addEventListener('pointermove', (e) => {
      if (!drag) return;
      drag.raw = drag.base - ((e.clientX - drag.x) * PX);
      state.skyOffset = rubber(drag.raw);
      drag.hist.push([e.clientX, e.timeStamp]);
      if (drag.hist.length > 6) drag.hist.shift();
      drawSky();
    });
    const end = (e) => {
      if (!drag) return;
      cv.classList.remove('grabbing');
      const h = drag.hist, a = h[0], b = h[h.length - 1];
      const dt = Math.max(1, b[1] - a[1]);
      let v = -((b[0] - a[0]) / dt) * 1000 * PX; // minutes per second
      if (e.timeStamp - b[1] > 80) v = 0;
      drag = null;
      momentum(reduce ? 0 : v);
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        state.skyOffset = Math.max(-LIMIT, Math.min(LIMIT, state.skyOffset + (e.key === 'ArrowRight' ? 30 : -30)));
        drawSky();
        e.preventDefault();
      }
    });
    cv.tabIndex = 0;
    function momentum(v) {
      let last = performance.now();
      const step = (now) => {
        const dt = Math.min(0.032, (now - last) / 1000);
        last = now;
        const x = state.skyOffset;
        if (Math.abs(x) > LIMIT) {
          // spring back to the limit, critically damped
          const target = Math.sign(x) * LIMIT, w = (2 * Math.PI) / 0.4;
          const acc = -w * w * (x - target) - 2 * w * v;
          v += acc * dt;
          state.skyOffset = x + v * dt;
          if (Math.abs(state.skyOffset - target) < 0.5 && Math.abs(v) < 5) { state.skyOffset = target; drawSky(); skyAnim = null; return; }
        } else {
          v *= Math.pow(0.998, dt * 1000);
          state.skyOffset = x + v * dt;
          if (Math.abs(v) < 2) { drawSky(); skyAnim = null; return; }
        }
        drawSky();
        skyAnim = requestAnimationFrame(step);
      };
      skyAnim = requestAnimationFrame(step);
    }
    $('#sky-reset').addEventListener('click', () => {
      stop();
      const from = state.skyOffset, t0 = performance.now(), dur = reduce ? 1 : 500;
      const ease = (x) => 1 - Math.pow(1 - x, 3);
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        state.skyOffset = from * (1 - ease(k));
        drawSky();
        if (k < 1) skyAnim = requestAnimationFrame(step);
      };
      skyAnim = requestAnimationFrame(step);
    });
    drawSky();
  }
  let rz;
  window.addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => { if (state && $('#sky')) { drawSky(); drawWeeks(counts(Date.now()), (last(state.cdata.l) || [null])[0]); } }, 120);
  });

  // ------------------------------------------------------------ weeks
  function drawWeeks(c, le) {
    const cv = $('#weeks');
    if (!cv) return;
    const W = cv.clientWidth, dpr = Math.min(2, window.devicePixelRatio || 1), byYearCol = W >= 700;
    const cols = byYearCol ? 90 : 52, rows = byYearCol ? 52 : 90;
    const cell = W / cols, axis = byYearCol ? 22 : 0, H = cell * rows + axis;
    cv.style.height = H + 'px';
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const lived = Math.floor(c.ms / (7 * DAY));
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue('--ink').trim(), acc = css.getPropertyValue('--accent').trim(), faint = css.getPropertyValue('--dot').trim();
    const r = Math.max(0.8, cell * 0.32);
    for (let i = 0; i < 90 * 52; i++) {
      const a = byYearCol ? Math.floor(i / 52) : i % 52, b = byYearCol ? i % 52 : Math.floor(i / 52);
      const x = a * cell + cell / 2, y = b * cell + cell / 2;
      ctx.fillStyle = i < lived ? ink : i === lived ? acc : faint;
      ctx.beginPath();
      ctx.arc(x, y, i === lived ? r * 1.6 : r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = css.getPropertyValue('--muted').trim();
    ctx.font = '500 11px ' + css.getPropertyValue('--font');
    ctx.textBaseline = 'bottom';
    for (let yr = 0; byYearCol && yr <= 90; yr += 10) {
      ctx.textAlign = yr === 0 ? 'left' : yr === 90 ? 'right' : 'center';
      ctx.fillText(String(yr), yr * cell, H);
    }
    if (le) {
      const p = Math.min(90, le) * cell;
      ctx.strokeStyle = acc;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      if (byYearCol) { ctx.moveTo(p, 0); ctx.lineTo(p, H - axis); } else { ctx.moveTo(0, p); ctx.lineTo(W, p); }
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // ------------------------------------------------------------ poster data
  function posterData() {
    const s = state, L = t(), c = counts(Date.now()), a = ageParts(Date.now());
    const place = countryName(s.iso2, s.cname);
    const local = s.skyMs + s.skyOffset * 60000 + s.tz * 3600000;
    return {
      lang: lang(), sky: SKY, ms: s.skyMs + s.skyOffset * 60000, lat: s.lat, lon: s.lon, labels: L, compass: L.compass,
      born: dfmt(Date.UTC(s.Y, s.M - 1, s.D), { year: 'numeric', month: 'long', day: 'numeric' }),
      skyLine: `${place} · ${dfmt(local, { hour: '2-digit', minute: '2-digit', hour12: false })}`,
      age: L.age(a.y, a.days),
      stats: [
        [nf(Math.floor(c.ms / DAY)), lang() === 'zh' ? '天' : 'days'],
        [compact(c.heart), L.heart],
        [compact(c.km), lang() === 'zh' ? '公里繞太陽' : 'km around the Sun'],
        [nf(c.moons), L.moons],
        [compact(c.breaths), L.breaths],
        [nf(c.yrs / 1.8808158, 1), lang() === 'zh' ? '火星歲' : 'years old on Mars'],
      ],
      moon: L.moonLine(L.phase[Sky.phaseIndex(s.skyRes.moon.elong)], Math.round(s.skyRes.moon.frac * 100)),
      seed: s.Y * 10000 + s.M * 100 + s.D,
    };
  }
  window.SoFar = { posterData };
})();
