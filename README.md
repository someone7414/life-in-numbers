# So far: your life in numbers

https://someone7414.github.io/life-in-numbers/

Enter a birthday and country to get heartbeats so far, upcoming milestones, the world then and now, the night sky on your birthday, and a poster (PNG). Runs entirely in the browser.

- `_build/build.py` generates every page and `assets/data/` (standard library only). GitHub Actions runs it on push and on the 7th of each month, so world data refreshes from the Elsewhere data file.
- `_build/static.json`: capital coordinates, world crude birth rate, NOAA CO2 fallback.
- `assets/sky.js` astronomy (JPL approximate planet elements, Almanac Moon) and sky drawing; `assets/app.js` report; `assets/poster.js` poster sheet.
- Star data: d3-celestial by Olaf Frohn (BSD-3).
