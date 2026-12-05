/* So far: sky maths and sky drawing. Positions are good to about half a degree,
   plenty for a picture of the night sky. All angles in degrees unless noted. */
(function () {
  const R = Math.PI / 180, D = 180 / Math.PI, EPS = 23.43928 * R;
  const sin = (x) => Math.sin(x * R), cos = (x) => Math.cos(x * R);
  const norm = (x) => ((x % 360) + 360) % 360;
  const jd = (ms) => ms / 86400000 + 2440587.5;

  // JPL "approximate positions of the planets", table 1 (1800-2050)
  const EL = {
    mercury: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
    venus: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
    earth: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
    mars: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
    jupiter: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
    saturn: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  };

  function helio(p, T) {
    const e0 = EL[p], a = e0[0] + e0[6] * T, e = e0[1] + e0[7] * T, I = e0[2] + e0[8] * T,
      L = e0[3] + e0[9] * T, w = e0[4] + e0[10] * T, O = e0[5] + e0[11] * T;
    const M = norm(L - w) * R, om = (w - O) * R, On = O * R, In = I * R;
    let E = M + e * Math.sin(M);
    for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
    const co = Math.cos(om), so = Math.sin(om), cO = Math.cos(On), sO = Math.sin(On), cI = Math.cos(In), sI = Math.sin(In);
    return [
      (co * cO - so * sO * cI) * xp + (-so * cO - co * sO * cI) * yp,
      (co * sO + so * cO * cI) * xp + (-so * sO + co * cO * cI) * yp,
      so * sI * xp + co * sI * yp,
    ];
  }
  function eclToEq(x, y, z) {
    const ye = Math.cos(EPS) * y - Math.sin(EPS) * z, ze = Math.sin(EPS) * y + Math.cos(EPS) * z;
    return { ra: norm(Math.atan2(ye, x) * D), dec: Math.atan2(ze, Math.hypot(x, ye)) * D };
  }
  function lonLatToEq(l, b) {
    return eclToEq(cos(b) * cos(l), cos(b) * sin(l), sin(b));
  }
  function sunLon(d) {
    const L = 280.46 + 0.9856474 * d, g = 357.528 + 0.9856003 * d;
    return norm(L + 1.915 * sin(g) + 0.02 * sin(2 * g));
  }
  function moonEcl(T) {
    const l = 218.32 + 481267.881 * T + 6.29 * sin(135.0 + 477198.87 * T) - 1.27 * sin(259.3 - 413335.36 * T)
      + 0.66 * sin(235.7 + 890534.22 * T) + 0.21 * sin(269.9 + 954397.74 * T) - 0.19 * sin(357.5 + 35999.05 * T)
      - 0.11 * sin(186.5 + 966404.03 * T);
    const b = 5.13 * sin(93.3 + 483202.02 * T) + 0.28 * sin(228.2 + 960400.89 * T) - 0.28 * sin(318.3 + 6003.15 * T)
      - 0.17 * sin(217.6 - 407332.21 * T);
    return [norm(l), b];
  }

  // Everything the sky needs for one instant (ms since epoch, UTC)
  function bodies(ms) {
    const d = jd(ms) - 2451545.0, T = d / 36525;
    const E = helio('earth', T), out = {};
    ['mercury', 'venus', 'mars', 'jupiter', 'saturn'].forEach((p) => {
      const h = helio(p, T), g = [h[0] - E[0], h[1] - E[1], h[2] - E[2]];
      out[p] = eclToEq(g[0], g[1], g[2]);
      out[p].dist = Math.hypot(...g);
    });
    const sl = sunLon(d);
    out.sun = lonLatToEq(sl, 0);
    const [ml, mb] = moonEcl(T);
    out.moon = lonLatToEq(ml, mb);
    const elong = norm(ml - sl);
    out.moon.elong = elong;
    out.moon.frac = (1 - cos(elong)) / 2;
    out.moon.waxing = elong < 180;
    out.sunLon = sl;
    return out;
  }

  function gmst(ms) {
    return norm(280.46061837 + 360.98564736629 * (jd(ms) - 2451545.0));
  }
  function altAz(ra, dec, lat, lst) {
    const H = (lst - ra) * R, de = dec * R, ph = lat * R;
    const alt = Math.asin(Math.sin(ph) * Math.sin(de) + Math.cos(ph) * Math.cos(de) * Math.cos(H));
    const az = Math.atan2(-Math.sin(H) * Math.cos(de), Math.cos(ph) * Math.sin(de) - Math.sin(ph) * Math.cos(de) * Math.cos(H));
    return [alt * D, norm(az * D)];
  }

  // Moon phase name index: 0 new, 1 waxing crescent, 2 first quarter, 3 waxing gibbous,
  // 4 full, 5 waning gibbous, 6 last quarter, 7 waning crescent
  function phaseIndex(elong) {
    return Math.floor(norm(elong + 22.5) / 45) % 8;
  }
  const SYN = 29.530588853, FULL0 = Date.UTC(2000, 0, 21, 4, 40);
  function fullMoonsBetween(a, b) {
    const n = (t) => Math.floor((t - FULL0) / 86400000 / SYN);
    return n(b) - n(a);
  }

  // Constellation the Sun actually stood in front of (IAU boundaries, current era)
  const SUN_CON = [[1, 20, 'Sgr'], [2, 16, 'Cap'], [3, 11, 'Aqr'], [4, 18, 'Psc'], [5, 13, 'Ari'], [6, 21, 'Tau'], [7, 20, 'Gem'],
    [8, 10, 'Cnc'], [9, 16, 'Leo'], [10, 30, 'Vir'], [11, 23, 'Lib'], [11, 29, 'Sco'], [12, 17, 'Oph'], [12, 32, 'Sgr']];
  const SIGN = [[1, 20, 'Cap'], [2, 19, 'Aqr'], [3, 21, 'Psc'], [4, 20, 'Ari'], [5, 21, 'Tau'], [6, 21, 'Gem'], [7, 23, 'Cnc'],
    [8, 23, 'Leo'], [9, 23, 'Vir'], [10, 23, 'Lib'], [11, 22, 'Sco'], [12, 22, 'Sgr'], [12, 32, 'Cap']];
  function pick(tbl, m, d) {
    for (const [mm, dd, c] of tbl) if (m < mm || (m === mm && d < dd)) return c;
    return tbl[tbl.length - 1][2];
  }
  const sunConstellation = (m, d) => pick(SUN_CON, m, d);
  const starSign = (m, d) => pick(SIGN, m, d);

  function bvColor(bv) {
    if (bv < 0) return '#b9cdff';
    if (bv < 0.3) return '#dde6ff';
    if (bv < 0.6) return '#fbf8f0';
    if (bv < 1.0) return '#ffe9c2';
    if (bv < 1.4) return '#ffd29a';
    return '#ffbd85';
  }
  const PLANET_COLOR = { mercury: '#d9d2c5', venus: '#fff3d6', mars: '#ff9a6b', jupiter: '#f6e2b8', saturn: '#eadb9e' };

  /* Draw the sky dome into ctx, centred at (cx, cy) with radius r.
     opts: { ms, lat, lon, data (sky.json), labels: {key:text}, theme, fontScale, starNames } */
  function draw(ctx, o) {
    const { cx, cy, r, ms, lat, lon, data } = o;
    const th = o.theme || {};
    const fs = o.fontScale || 1;
    const lst = norm(gmst(ms) + lon);
    const proj = (ra, dec) => {
      const [alt, az] = altAz(ra, dec, lat, lst);
      if (alt < -1) return null;
      const k = r * Math.tan(((90 - alt) / 2) * R);
      return [cx - k * Math.sin(az * R), cy - k * Math.cos(az * R), alt];
    };
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, th.skyIn || '#0d1530');
    g.addColorStop(1, th.skyOut || '#16224a');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.clip();

    // altitude rings
    ctx.strokeStyle = th.grid || 'rgba(170,190,255,.10)';
    ctx.lineWidth = Math.max(1, r / 400);
    [30, 60].forEach((a) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r * Math.tan(((90 - a) / 2) * R), 0, Math.PI * 2);
      ctx.stroke();
    });

    // constellation figures
    ctx.strokeStyle = th.lines || 'rgba(150,190,255,.28)';
    ctx.lineWidth = Math.max(1, r / 320);
    data.lines.forEach((poly) => {
      ctx.beginPath();
      let pen = false;
      for (let i = 0; i < poly.length; i += 2) {
        const p = proj(poly[i], poly[i + 1]);
        if (!p) { pen = false; continue; }
        if (pen) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]);
        pen = true;
      }
      ctx.stroke();
    });

    // stars: [ra, dec, mag, bv]
    const s = data.stars, sc = r / 300;
    for (let i = 0; i < s.length; i += 4) {
      const p = proj(s[i], s[i + 1]);
      if (!p) continue;
      const m = s[i + 2], rad = Math.max(0.45, (5.6 - m) * 0.55) * sc;
      ctx.globalAlpha = Math.min(1, 0.35 + (5.5 - m) * 0.2) * (p[2] < 8 ? 0.6 : 1);
      ctx.fillStyle = bvColor(s[i + 3]);
      ctx.beginPath();
      ctx.arc(p[0], p[1], rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const B = bodies(ms);
    const placed = [];
    const lab = (txt, x, y, col, size) => {
      const h = size * fs;
      ctx.font = `500 ${h}px ${o.font || 'system-ui, sans-serif'}`;
      const w = ctx.measureText(txt).width;
      for (const dy of [0, h * 1.15, -h * 1.15, h * 2.3, -h * 2.3]) {
        const box = [x, y + dy - h / 2, x + w, y + dy + h / 2];
        if (placed.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
        placed.push(box);
        ctx.fillStyle = col;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, x, y + dy);
        return;
      }
    };
    const visible = [];
    ['mercury', 'venus', 'mars', 'jupiter', 'saturn'].forEach((k) => {
      const p = proj(B[k].ra, B[k].dec);
      if (!p || p[2] < 1) return;
      visible.push(k);
      ctx.fillStyle = PLANET_COLOR[k];
      ctx.beginPath();
      ctx.arc(p[0], p[1], 3.4 * sc, 0, Math.PI * 2);
      ctx.fill();
      if (o.labels) lab(o.labels[k], p[0] + 8 * sc, p[1], th.planetLabel || '#f3e6c8', 13 * sc);
    });
    const mp = proj(B.moon.ra, B.moon.dec);
    if (mp && mp[2] > 0) {
      visible.push('moon');
      moonDisc(ctx, mp[0], mp[1], 9 * sc, B.moon, th.moonDark || '#26314f');
      if (o.labels) lab(o.labels.moon, mp[0] + 14 * sc, mp[1], th.planetLabel || '#f3e6c8', 13 * sc);
    }
    // bright star names
    if (o.starNames) {
      data.names.forEach(([ra, dec, en, zh]) => {
        const p = proj(ra, dec);
        if (p && p[2] > 6) lab(o.lang === 'zh' ? zh : en, p[0] + 6 * sc, p[1], th.starLabel || 'rgba(220,228,255,.55)', 11 * sc);
      });
    }
    ctx.restore();

    // horizon rim and compass
    ctx.strokeStyle = th.rim || 'rgba(255,255,255,.22)';
    ctx.lineWidth = Math.max(1, r / 220);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    if (o.compass) {
      const c = o.compass, off = r + 12 * sc * fs;
      ctx.font = `600 ${11 * sc * fs}px ${o.font || 'system-ui, sans-serif'}`;
      ctx.fillStyle = th.compass || 'rgba(255,255,255,.6)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c[0], cx, cy - off);
      ctx.fillText(c[1], cx - off, cy);
      ctx.fillText(c[2], cx, cy + off);
      ctx.fillText(c[3], cx + off, cy);
    }
    const sun = altAz(B.sun.ra, B.sun.dec, lat, lst)[0];
    return { visible, moon: B.moon, sunAlt: sun, sunLon: B.sunLon };
  }

  // Lit moon disc seen from Earth; terminator as a half-ellipse
  function moonDisc(ctx, x, y, rr, m, dark) {
    ctx.save();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, Math.PI * 2);
    ctx.fill();
    const k = Math.cos(m.elong * R); // 1 new, -1 full
    ctx.fillStyle = '#f4eedb';
    ctx.beginPath();
    // lit limb: right side when waxing (northern view)
    const s = m.waxing ? 1 : -1;
    ctx.arc(x, y, rr, -Math.PI / 2, Math.PI / 2, s < 0);
    ctx.ellipse(x, y, Math.abs(k) * rr, rr, 0, Math.PI / 2, -Math.PI / 2, (k > 0) === (s > 0));
    ctx.fill();
    ctx.restore();
  }

  window.Sky = { bodies, draw, moonDisc, phaseIndex, fullMoonsBetween, sunConstellation, starSign, altAz, gmst };
})();
