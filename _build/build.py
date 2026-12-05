"""Build So far (life in numbers) into static pages and data files.

Data: the Elsewhere world-data file (World Bank WDI + Our World in Data, refreshed
monthly in someone7414/elsewhere), NOAA Mauna Loa CO2, star data from d3-celestial
(BSD-3, Olaf Frohn). Standard library only. Run from the repo root or anywhere.
"""
import html, json, os, sys, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = os.path.join(ROOT, "_build")
CONFIG = {
    "site": "So far",
    "base": "/life-in-numbers/",
    "url": "https://someone7414.github.io/life-in-numbers/",
    "bmc_id": "oscarkuo",
    "years": (1960, 2025),
}
BASE = CONFIG["base"]
SRC = {
    "raw": "https://raw.githubusercontent.com/someone7414/elsewhere/main/_build/raw.json",
    "stars": "https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data/stars.6.json",
    "lines": "https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data/constellations.lines.json",
    "names": "https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data/starnames.json",
    "co2": "https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_annmean_mlo.csv",
}


def fetch(key):
    """Download a source into _build/cache; reuse the cached copy if offline."""
    os.makedirs(os.path.join(B, "cache"), exist_ok=True)
    path = os.path.join(B, "cache", key)
    try:
        req = urllib.request.Request(SRC[key], headers={"User-Agent": "so-far-build/1.0"})
        with urllib.request.urlopen(req, timeout=60) as r:
            body = r.read()
        with open(path, "wb") as f:
            f.write(body)
        print("fetched", key, len(body))
    except Exception as e:  # noqa
        print("fetch failed", key, e, "(using cache)" if os.path.exists(path) else "")
        if not os.path.exists(path):
            return None
    with open(path, "rb") as f:
        return f.read()


def write(rel, text):
    path = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def jdump(obj):
    return json.dumps(obj, separators=(",", ":"), ensure_ascii=False)


# ---------------------------------------------------------------- data
STATIC = json.load(open(os.path.join(B, "static.json"), encoding="utf-8"))
RAW = json.loads(fetch("raw"))
S = RAW["series"]
CO2 = {int(k): v for k, v in STATIC["co2"].items()}
body = fetch("co2")
if body:
    for line in body.decode("utf-8", "replace").splitlines():
        parts = line.split(",")
        if len(parts) >= 2 and parts[0].isdigit():
            try:
                CO2[int(parts[0])] = float(parts[1])
            except ValueError:
                pass
CBR = {int(k): v for k, v in STATIC["cbr"].items()}
KEYS = {"pop": "p", "life": "l", "fert": "f", "u5": "u", "median": "m", "urban": "r", "net": "n", "co2": "c"}


def series(key, iso):
    return {int(y): v for y, v in (S.get(key, {}).get(iso) or {}).items() if v is not None}


def at(key, iso, year):
    """Value for a year, or the nearest earlier/later year if missing. Returns (value, year)."""
    d = series(key, iso)
    if not d:
        return None, None
    if year in d:
        return d[year], year
    best = min(d, key=lambda y: (abs(y - year), -y))
    return d[best], best


def latest(key, iso):
    d = series(key, iso)
    if not d:
        return None, None
    y = max(d)
    return d[y], y


def build_data():
    countries = []
    for iso, c in RAW["countries"].items():
        ll = STATIC["cap"].get(iso)
        if not ll or not c.get("iso2"):
            continue
        countries.append([iso, c["iso2"], c["name"], ll[0], ll[1]])
        out = {}
        for k, short in KEYS.items():
            d = S.get(k, {}).get(iso)
            if d:
                out[short] = {y: v for y, v in d.items() if v is not None}
        write(f"assets/data/c/{iso}.json", jdump(out))
    countries.sort(key=lambda r: r[2])
    w = {short: {y: v for y, v in (S.get(k, {}).get("WLD") or {}).items() if v is not None} for k, short in KEYS.items()}
    write("assets/data/c/WLD.json", jdump(w))
    meta = {"countries": countries, "cbr": CBR, "co2": CO2, "updated": RAW.get("fetched")}
    write("assets/data/meta.json", jdump(meta))

    stars = json.loads(fetch("stars"))
    flat = []
    for f in stars["features"]:
        m = f["properties"]["mag"]
        if m > 5.3:
            continue
        ra, dec = f["geometry"]["coordinates"]
        try:
            bv = float(f["properties"].get("bv") or 0.6)
        except ValueError:
            bv = 0.6
        flat += [round(ra % 360, 2), round(dec, 2), round(m, 1), round(bv, 1)]
    pos = {f["id"]: (f["geometry"]["coordinates"], f["properties"]["mag"]) for f in stars["features"]}
    lines = []
    for f in json.loads(fetch("lines"))["features"]:
        for poly in f["geometry"]["coordinates"]:
            pts = []
            for ra, dec in poly:
                pts += [round(ra % 360, 2), round(dec, 2)]
            lines.append(pts)
    zh = {"Achernar": "水委一", "Aldebaran": "畢宿五", "Rigel": "參宿七", "Capella": "五車二", "Betelgeuse": "參宿四",
          "Canopus": "老人星", "Sirius": "天狼星", "Adhara": "弧矢七", "Castor": "北河二", "Procyon": "南河三", "Pollux": "北河三",
          "Regulus": "軒轅十四", "Acrux": "十字架二", "Gacrux": "十字架一", "Mimosa": "十字架三", "Spica": "角宿一", "Hadar": "馬腹一",
          "Arcturus": "大角星", "Rigil Kentaurus": "南門二", "Antares": "心宿二", "Vega": "織女星", "Altair": "牛郎星",
          "Deneb": "天津四", "Fomalhaut": "北落師門"}
    names = []
    for hip, n in json.loads(fetch("names")).items():
        try:
            (ra, dec), m = pos[int(hip)]
        except (KeyError, ValueError):
            continue
        if n.get("name") in zh and m < 1.6:
            names.append([round(ra % 360, 2), round(dec, 2), n["name"], zh[n["name"]]])
    write("assets/data/sky.json", jdump({"stars": flat, "lines": lines, "names": names}))
    print("stars", len(flat) // 4, "lines", len(lines), "names", len(names), "countries", len(countries))
    return countries


# ---------------------------------------------------------------- html
def L(en, zh):
    return f'<span lang="en">{en}</span><span lang="zh-Hant">{zh}</span>'


def esc(s):
    return html.escape(str(s), quote=True)


ICON = (
    '<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0d1326"/>'
    '<path d="M6 22 Q16 6 26 22" fill="none" stroke="#3fc4b8" stroke-width="2.2" stroke-linecap="round"/>'
    '<circle cx="16" cy="14.1" r="2.6" fill="#f0b86e"/><circle cx="9" cy="9" r="1" fill="#cfe3ff"/>'
    '<circle cx="24" cy="8" r="1.3" fill="#cfe3ff"/><circle cx="21" cy="12.5" r=".7" fill="#cfe3ff"/></svg>'
)


def page(path, title, desc, body, scripts="", jsonld=None, title_zh=None):
    url = CONFIG["url"] + path
    t = esc(title)
    ld = f'<script type="application/ld+json">{jdump(jsonld)}</script>' if jsonld else ""
    return f"""<!doctype html>
<html lang="en" data-lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{t}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#eef1f2" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0b1020" media="(prefers-color-scheme: dark)">
<link rel="icon" href="{BASE}assets/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="{BASE}assets/style.css">
<script>(function(){{var l=localStorage.getItem('sf-lang')||((navigator.language||'').toLowerCase().indexOf('zh')===0?'zh':'en');document.documentElement.dataset.lang=l;document.documentElement.lang=l==='zh'?'zh-Hant':'en';{"document.title=" + jdump(title_zh) + ";" if title_zh else ""}if(l!=='zh')document.title={jdump(title)};}})();</script>
{ld}
</head>
<body>
<header class="bar">
  <div class="bar-in">
    <a class="brand" href="{BASE}">{ICON}<span>{L('So far', '至今')}</span></a>
    <nav class="nav">
      <a href="{BASE}born-in/">{L('Birth years', '出生年')}</a>
      <a href="{BASE}about/">{L('How it works', '計算方式')}</a>
    </nav>
    <div class="seg" role="group" aria-label="Language">
      <button type="button" data-set-lang="zh">中</button><button type="button" data-set-lang="en">EN</button>
    </div>
  </div>
</header>
<main>
{body}
</main>
<footer class="foot">
  <div class="foot-in">
    <p>{L('So far counts a life in plain numbers, from open data. Nothing you type leaves your browser.', '「至今」用公開資料把人生換算成數字。你輸入的內容不會離開你的瀏覽器。')}</p>
    <p class="foot-links">
      <a href="{BASE}about/">{L('Method and sources', '方法與資料來源')}</a>
      <a href="{BASE}privacy/">{L('Privacy', '隱私')}</a>
      <a href="https://someone7414.github.io/elsewhere/">Elsewhere</a>
      <a href="https://someone7414.github.io/taiwan-calculators/">{L('Taiwan calculators', '台灣生活計算機')}</a>
    </p>
  </div>
</footer>
<script src="{BASE}assets/common.js"></script>
{scripts}
<script data-name="BMC-Widget" data-cfasync="false" src="https://cdnjs.buymeacoffee.com/1.0.0/widget.prod.min.js" data-id="{CONFIG['bmc_id']}" data-description="Support me on Buy me a coffee!" data-message="" data-color="#0f8f86" data-position="Right" data-x_margin="18" data-y_margin="18"></script>
</body>
</html>
"""


def fmt(v, d=0):
    if v is None:
        return "–"
    return f"{v:,.{d}f}"


def big(v):
    """Short form for large counts, in both languages."""
    if v is None:
        return "–", "–"
    if v >= 1e9:
        return f"{v / 1e9:.2f} billion", f"{v / 1e8:.1f} 億"
    if v >= 1e6:
        return f"{v / 1e6:.1f} million", f"{v / 1e4:,.0f} 萬"
    return f"{v:,.0f}", f"{v:,.0f}"


def index_page(countries):
    y0, y1 = CONFIG["years"]
    years = "".join(f'<a href="{BASE}born-in/{y}/">{y}</a>' for y in range(y1, y0 - 1, -1))
    body = f"""
<section class="hero" id="top">
  <div class="wrap hero-grid">
    <div class="hero-text">
      <p class="eyebrow">{L('Your life in numbers', '你的人生，換算成數字')}</p>
      <h1>{L('Everything you have lived, counted', '活到現在的每一刻，都數給你看')}</h1>
      <p class="lede">{L('Enter your birthday. You get your heartbeats so far, the milestones coming up, how the world has changed since you arrived, and the sky as it looked the night you were born. It ends in a poster you can keep.', '輸入生日，就能看到你至今的心跳次數、即將到來的里程碑、你出生後世界的改變，還有你出生那晚的星空。最後做成一張可以保存的海報。')}</p>
    </div>
    <figure class="hero-sky">
      <canvas id="hero-sky" role="img" aria-label="Night sky"></canvas>
      <figcaption id="hero-cap"></figcaption>
    </figure>
    <div class="hero-form">
      <form class="entry card" id="entry" autocomplete="off">
        <label class="field"><span>{L('Birthday', '生日')}</span><input type="date" id="f-date" required min="1925-01-01"></label>
        <label class="field"><span>{L('Time (optional)', '時間（選填）')}</span><input type="time" id="f-time"></label>
        <label class="field wide"><span>{L('Born in', '出生地')}</span><select id="f-country" required></select></label>
        <button class="btn primary" type="submit">{L('Count my life', '開始計算')}</button>
      </form>
      <p class="note">{L('Calculated on your device. The link you can share keeps your details after the # sign, which never reaches a server.', '全部在你的裝置上計算。分享連結把資料放在 # 之後，不會送到任何伺服器。')}</p>
    </div>
  </div>
</section>
<div id="report" class="report" hidden></div>
<section class="wrap explainer" id="what">
  <h2>{L('What the report shows', '報告內容')}</h2>
  <div class="cols3">
    <div><h3>{L('So far', '至今')}</h3><p>{L('Seconds, heartbeats, breaths, sleep, full moons and the distance you have travelled around the Sun, all estimated from your exact age.', '依你的精確年齡估算秒數、心跳、呼吸、睡眠、滿月次數，以及你繞太陽走過的距離。')}</p></div>
    <div><h3>{L('Then and now', '當年與現在')}</h3><p>{L('Population, life expectancy, children per woman, internet use and CO₂ in the air, in the year you were born and today, for your country and the world.', '你出生那年與今天的人口、平均壽命、生育率、網路使用率和大氣二氧化碳，分別看你的國家與全世界。')}</p></div>
    <div><h3>{L('Your birth sky', '出生星空')}</h3><p>{L('The stars, planets and Moon over your country the night you were born. Drag the sky to move through the hours.', '你出生那晚，你的國家上空的星星、行星和月亮。拖動星空可以前後移動時間。')}</p></div>
  </div>
</section>
<section class="wrap years-block">
  <h2>{L('Born in a particular year?', '想看某一年出生的人？')}</h2>
  <p class="muted">{L('Each year has its own page: what the world looked like then, next to today.', '每一年都有一頁：當年的世界，和今天並排比較。')}</p>
  <div class="years">{years}</div>
</section>
"""
    ld = {"@context": "https://schema.org", "@type": "WebApplication", "name": "So far: your life in numbers",
          "url": CONFIG["url"], "applicationCategory": "LifestyleApplication", "operatingSystem": "Any",
          "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}}
    scripts = f'<script src="{BASE}assets/sky.js"></script><script src="{BASE}assets/app.js"></script><script src="{BASE}assets/poster.js"></script>'
    write("index.html", page("", "So far: your life in numbers, birth sky and poster",
                             "Enter your birthday to count your heartbeats, see upcoming milestones, how the world changed since you were born, and the night sky on your birthday. Free, private, makes a poster.",
                             body, scripts, ld, title_zh="至今：你的人生數字、出生星空與海報"))


ROWS = [
    ("pop", "World population", "世界人口", "big"),
    ("births", "Babies born that year", "當年出生的嬰兒", "big"),
    ("life", "Life expectancy at birth", "出生時平均壽命", "yr"),
    ("fert", "Children per woman", "每位女性生育數", "1"),
    ("u5", "Child deaths before age 5, per 1,000", "每千名兒童五歲前死亡", "0"),
    ("median", "Median age", "年齡中位數", "yr"),
    ("urban", "Living in cities", "住在城市", "pct"),
    ("net", "Using the internet", "使用網路", "pct"),
    ("co2ppm", "CO₂ in the air (ppm)", "大氣二氧化碳（ppm）", "1"),
]


def cell(v, kind):
    if v is None:
        return "–", "–"
    if kind == "big":
        return big(v)
    if kind == "yr":
        return f"{v:.1f} years", f"{v:.1f} 歲"
    if kind == "pct":
        return f"{v:.0f}%", f"{v:.0f}%"
    s = fmt(v, 1 if kind == "1" else 0)
    return s, s


def world_value(key, year):
    if key == "co2ppm":
        return CO2.get(year)
    if key == "births":
        p, _ = at("pop", "WLD", year)
        c = CBR.get(year)
        return p * c / 1000 if p and c else None
    if key == "net" and year < 1990:
        return 0.0
    v, y = at(key, "WLD", year)
    return v if y is not None and abs(y - year) <= 1 else None


def world_latest(key):
    if key == "co2ppm":
        y = max(CO2)
        return CO2[y], y
    if key == "births":
        y = max(CBR)
        p, _ = at("pop", "WLD", y)
        return p * CBR[y] / 1000, y
    return latest(key, "WLD")


def year_page(y, y0, y1):
    now = 2026
    age = now - y
    rows = []
    for key, en, zh, kind in ROWS:
        then = world_value(key, y)
        lv, ly = world_latest(key)
        a, az = cell(then, kind)
        b, bz = cell(lv, kind)
        rows.append(f'<tr><th>{L(en, zh)}</th><td>{L(a, az)}</td><td>{L(b, bz)}<small>{ly or ""}</small></td></tr>')
    tw = []
    for key, en, zh, kind in [("pop", "Population", "人口", "big"), ("life", "Life expectancy", "平均壽命", "yr"),
                              ("fert", "Children per woman", "每位女性生育數", "1"), ("median", "Median age", "年齡中位數", "yr"),
                              ("u5", "Child deaths before 5, per 1,000", "每千名兒童五歲前死亡", "0")]:
        tv, ty = at(key, "TWN", y)
        lv, ly = latest(key, "TWN")
        if tv is None or abs(ty - y) > 1:
            continue
        a, az = cell(tv, kind)
        b, bz = cell(lv, kind)
        tw.append(f'<tr><th>{L(en, zh)}</th><td>{L(a, az)}</td><td>{L(b, bz)}<small>{ly}</small></td></tr>')
    pop_then = world_value("pop", y)
    pop_now, _ = world_latest("pop")
    births = world_value("births", y)
    days = round(age * 365.2425 - 182)
    km = age * 940e6
    same_day = births / 365.25 if births else None
    share = (pop_then / pop_now * 100) if pop_then and pop_now else None
    facts = []
    if same_day:
        facts.append(L(f"About <b>{same_day:,.0f}</b> babies were born on an average day of {y}. Any one of them shares your exact birthday.",
                       f"{y} 年平均每天約有 <b>{same_day:,.0f}</b> 個嬰兒出生，其中任何一個都和你同一天生日。"))
    if share:
        facts.append(L(f"The world in {y} had {big(pop_then)[0]} people, about <b>{share:.0f}%</b> of today's {big(pop_now)[0]}.",
                       f"{y} 年世界人口約 {big(pop_then)[1]}，大約是今天 {big(pop_now)[1]} 的 <b>{share:.0f}%</b>。"))
    facts.append(L(f"Someone born in mid-{y} turns <b>{age}</b> in {now}, has lived roughly <b>{days:,}</b> days, and has ridden about <b>{km / 1e9:.0f} billion km</b> around the Sun.",
                   f"{y} 年年中出生的人，{now} 年滿 <b>{age}</b> 歲，大約活了 <b>{days:,}</b> 天，跟著地球繞太陽走了約 <b>{km / 1e8:,.0f} 億公里</b>。"))
    prev = f'<a href="{BASE}born-in/{y - 1}/">← {y - 1}</a>' if y > y0 else "<span></span>"
    nxt = f'<a href="{BASE}born-in/{y + 1}/">{y + 1} →</a>' if y < y1 else "<span></span>"
    tw_html = f"""<h2>{L(f'Taiwan in {y} and now', f'{y} 年與現在的台灣')}</h2>
  <table class="cmp"><thead><tr><th></th><th>{y}</th><th>{L('Latest', '最新')}</th></tr></thead><tbody>{''.join(tw)}</tbody></table>""" if tw else ""
    body = f"""
<section class="wrap narrow year-page">
  <p class="eyebrow"><a href="{BASE}born-in/">{L('Birth years', '出生年')}</a></p>
  <h1>{L(f'Born in {y}', f'{y} 年出生')}</h1>
  <p class="lede">{L(f'What the world looked like the year you arrived, next to the world today.', f'你出生那年的世界，和今天的世界並排比較。')}</p>
  <ul class="facts">{''.join(f'<li>{f}</li>' for f in facts)}</ul>
  <h2>{L(f'The world in {y} and now', f'{y} 年與現在的世界')}</h2>
  <table class="cmp"><thead><tr><th></th><th>{y}</th><th>{L('Latest', '最新')}</th></tr></thead><tbody>{''.join(rows)}</tbody></table>
  {tw_html}
  <div class="cta card">
    <h2>{L(f'Born in {y}? Get your own numbers', f'{y} 年出生？算算你自己的')}</h2>
    <p>{L('Add your exact birthday for your heartbeats, milestones, your birth-night sky and a poster.', '輸入精確生日，看你的心跳次數、里程碑、出生那晚的星空，還能做成海報。')}</p>
    <a class="btn primary" href="{BASE}?y={y}#top">{L('Count my life', '開始計算')}</a>
  </div>
  <p class="src">{L('Sources: World Bank and UN population estimates via Our World in Data, NOAA Mauna Loa CO₂ (1959 onward). Births are world population times the crude birth rate.', '資料來源：世界銀行、聯合國人口估計（經 Our World in Data）、NOAA 毛納羅亞二氧化碳觀測（1959 年起）。出生數＝世界人口 × 粗出生率。')}</p>
  <nav class="pager">{prev}{nxt}</nav>
</section>
"""
    pt = world_value("pop", y)
    desc = (f"Born in {y}? The world then had {big(pt)[0]} people. Life expectancy, births, internet use and CO2 in {y} compared with today, plus your own life in numbers.")
    write(f"born-in/{y}/index.html", page(f"born-in/{y}/", f"Born in {y}: the world then and now | So far", desc, body,
                                          title_zh=f"{y} 年出生：當年的世界與現在｜至今"))


def years_index(y0, y1):
    items = []
    for y in range(y1, y0 - 1, -1):
        p = world_value("pop", y)
        items.append(f'<a class="ycard" href="{BASE}born-in/{y}/"><b>{y}</b><span>{L(big(p)[0] + " people", big(p)[1] + " 人")}</span></a>')
    body = f"""
<section class="wrap">
  <h1>{L('Born in…', '出生於…')}</h1>
  <p class="lede">{L('Pick a year to see the world as it was, next to the world today.', '選一個年份，看看當年的世界和今天有什麼不同。')}</p>
  <div class="ygrid">{''.join(items)}</div>
</section>"""
    write("born-in/index.html", page("born-in/", "Born in every year from 1960: the world then and now | So far",
                                     "Year-by-year pages: world population, life expectancy, births, internet use and CO2 the year you were born, compared with today.",
                                     body, title_zh="每一個出生年：當年的世界與現在｜至今"))


def about_page():
    body = f"""
<section class="wrap narrow prose">
  <h1>{L('How So far works', '「至今」怎麼計算')}</h1>
  <p>{L('Everything is calculated in your browser from your birthday, the optional birth time and the country you choose. The numbers are estimates for an average person, so treat them as a good story rather than a medical record.', '所有數字都在你的瀏覽器裡，用你的生日、選填的出生時間和國家計算。這些是以一般人為準的估計值，當作有趣的故事看就好，不是醫療紀錄。')}</p>
  <h2>{L('Body counts', '身體數據')}</h2>
  <p>{L('Heartbeats, breaths and sleep use typical averages that change with age: a newborn heart beats about 125 times a minute, an adult heart about 75 when you average day and night. Breathing falls from about 40 breaths a minute in babies to about 15 in adults. Sleep falls from about 14 hours a day in the first year to about 7.5 hours for adults. Each band is added up for the years you spent in it.', '心跳、呼吸和睡眠依年齡使用一般平均值：新生兒心跳每分鐘約 125 下，成人日夜平均約 75 下；呼吸從嬰兒每分鐘約 40 次降到成人約 15 次；睡眠從第一年每天約 14 小時降到成人約 7.5 小時。每個年齡段分別累加。')}</p>
  <h2>{L('Space counts', '太空數據')}</h2>
  <p>{L('Earth travels about 940 million km around the Sun each year, and the Solar System moves around the galaxy at about 230 km a second. Full moons are counted from a mean lunar month of 29.53 days. Ages on other planets divide your age by each planet’s orbital period.', '地球每年繞太陽約 9.4 億公里，太陽系以每秒約 230 公里繞銀河系運行。滿月次數以平均朔望月 29.53 天計算。其他行星上的年齡＝你的年齡 ÷ 該行星公轉週期。')}</p>
  <h2>{L('The birth sky', '出生星空')}</h2>
  <p>{L('The sky is drawn for the capital of the country you choose, at your birth time or at 9 pm local time if you leave the time empty. Local time is estimated from the capital’s longitude, which can be up to an hour off in some countries. Planet positions use NASA JPL’s approximate orbital elements; the Moon uses a short series from the Astronomical Almanac. Both are accurate to well under a degree, which is finer than the drawing. Stars come from the Hipparcos-based catalogue in d3-celestial by Olaf Frohn (BSD licence).', '星空以你所選國家的首都為觀測點，時間用你的出生時間；沒填時間時用當地晚上 9 點。當地時間依首都經度估算，部分國家可能差到一小時。行星位置用 NASA JPL 的近似軌道參數，月亮用《天文年曆》的簡化公式，誤差都遠小於一度，比畫面還精細。星表取自 Olaf Frohn 的 d3-celestial（BSD 授權），源自依巴谷星表。')}</p>
  <p>{L('Astrology signs follow fixed calendar dates. The constellation the Sun was really in front of is different for most people, because Earth’s axis has drifted over two thousand years, and because the Sun also crosses Ophiuchus.', '星座運勢使用固定日期。太陽實際所在的星座對大多數人來說不一樣，因為兩千多年來地軸發生了偏移，而且太陽還會經過蛇夫座。')}</p>
  <h2>{L('World data', '世界資料')}</h2>
  <p>{L('Population, life expectancy, fertility, child mortality, city living, internet use and CO₂ per person come from the World Bank World Development Indicators. Median age and Taiwan’s figures come from the UN World Population Prospects via Our World in Data. Births use the World Bank crude birth rate. CO₂ in the air is the NOAA Mauna Loa annual mean, measured since 1959. Data is refreshed every month.', '人口、平均壽命、生育率、兒童死亡率、都市人口、網路使用率和人均二氧化碳來自世界銀行世界發展指標；年齡中位數與台灣資料來自聯合國世界人口展望（經 Our World in Data）。出生數使用世界銀行粗出生率。大氣二氧化碳為 NOAA 毛納羅亞年平均值（1959 年起）。資料每月更新。')}</p>
</section>"""
    write("about/index.html", page("about/", "How So far works: method and sources", "How So far estimates heartbeats, breaths, sleep, full moons and your birth sky, and where the world data comes from.", body,
                                   title_zh="「至今」的計算方式與資料來源"))


def privacy_page():
    body = f"""
<section class="wrap narrow prose">
  <h1>{L('Privacy', '隱私權')}</h1>
  <p>{L('So far has no accounts, no analytics and no cookies of its own. Your birthday, time and country are processed only in your browser. If you share a report link, those details sit after the # in the address, which browsers never send to a server.', '「至今」沒有帳號、沒有分析追蹤，也不設置自己的 Cookie。你的生日、時間和國家只在你的瀏覽器中處理。分享報告連結時，這些資料位於網址 # 之後，瀏覽器不會把這部分送到伺服器。')}</p>
  <p>{L('Your language choice is saved in your browser’s local storage.', '你選擇的語言會存在瀏覽器的本機儲存空間。')}</p>
  <p>{L('The site is hosted on GitHub Pages. GitHub may log your IP address for security, as described in the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub Privacy Statement</a>.', '本站架設於 GitHub Pages。GitHub 可能為了安全記錄你的 IP 位址，詳見 <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub 隱私聲明</a>。')}</p>
  <p>{L('The support button loads a widget from Buy Me a Coffee, which receives your IP address and browser details when it loads. Payments are handled by Buy Me a Coffee under its own privacy policy.', '支持按鈕會載入 Buy Me a Coffee 的小工具，載入時對方會收到你的 IP 位址與瀏覽器資訊。付款由 Buy Me a Coffee 依其隱私政策處理。')}</p>
</section>"""
    write("privacy/index.html", page("privacy/", "Privacy | So far", "So far runs in your browser and keeps no personal data.", body, title_zh="隱私權｜至今"))


def misc(y0, y1):
    write("404.html", page("404.html", "Page not found | So far", "This page does not exist.",
                           f'<section class="wrap narrow prose"><h1>{L("Nothing here", "這裡什麼都沒有")}</h1><p><a class="btn primary" href="{BASE}">{L("Count your life instead", "去算算你的人生")}</a></p></section>'))
    urls = ["", "born-in/", "about/", "privacy/"] + [f"born-in/{y}/" for y in range(y0, y1 + 1)]
    write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
          + "".join(f"  <url><loc>{CONFIG['url']}{u}</loc></url>\n" for u in urls) + "</urlset>\n")
    write("robots.txt", f"User-agent: *\nAllow: /\nSitemap: {CONFIG['url']}sitemap.xml\n")
    print("pages", len(urls) + 1)


def main():
    y0, y1 = CONFIG["years"]
    countries = build_data()
    index_page(countries)
    for y in range(y0, y1 + 1):
        year_page(y, y0, y1)
    years_index(y0, y1)
    about_page()
    privacy_page()
    misc(y0, y1)


if __name__ == "__main__":
    sys.exit(main())
