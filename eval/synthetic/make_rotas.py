"""
Generates synthetic rota images with answer keys for `yarn eval`.

They cover layouts real rotas use (codes with a legend, times in cells,
people as columns, handwriting, colour-coded spreadsheets, no year printed)
and photo problems (angle, shadow, blur, compression). They are a starting
point: real photos from real workplaces are messier, so add those too.

Needs: pip install playwright pillow && playwright install chromium
Run from the project root:  python eval/synthetic/make_rotas.py
Optional: HANDWRITING_FONT=/path/to/caveat.woff2 for the handwritten case.
"""
import asyncio
import io
import json
import os
import random
from datetime import date, timedelta
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter
from playwright.async_api import async_playwright

OUT = Path("eval/cases")
TODAY = "2026-12-04"  # the pretend "today" stored in every answer key

WARD = {"E": ("07:00", "15:00"), "L": ("13:00", "21:30"), "LD": ("07:30", "20:00"), "N": ("20:00", "08:00")}
NAMES = [
    "Amara Jallow", "Daniel Okafor", "Sofia Petrou", "Mehmet Yılmaz", "Grace Mensah", "Tom Hughes",
    "Fatou Ceesay", "Lena Novak", "Priya Shah", "Kwame Asante", "Elena Rossi", "Oliver Brown",
    "Aisha Bello", "Marek Kowalski", "Chloe Martin", "Yusuf Demir", "Hannah Lee", "Ibrahim Touray",
]


def days(start: str, n: int):
    d0 = date.fromisoformat(start)
    return [d0 + timedelta(days=i) for i in range(n)]


def make_pattern(rng, n_days, codes, off_rate=0.35, extras=()):
    """A plausible row: runs of the same code, rest days, the odd leave day."""
    row, i = [], 0
    while i < n_days:
        if rng.random() < off_rate:
            run = rng.choice([1, 2, 2, 3])
            row += ["-"] * run
        else:
            code = rng.choice(codes)
            run = rng.choice([2, 3, 3, 4]) if code == "N" else rng.choice([1, 2, 3])
            row += [code] * run
        i = len(row)
    row = row[:n_days]
    for code, chance in extras:
        if rng.random() < chance:
            j = rng.randrange(n_days)
            row[j : j + 2] = [code] * len(row[j : j + 2])
    return row


def shift_for(code, d, legend):
    if code in ("-", "OFF", ""):
        return None
    if code == "AL":
        return {"date": d.isoformat(), "start": None, "end": None, "kind": "leave"}
    if code == "TR":
        return {"date": d.isoformat(), "start": None, "end": None, "kind": "training"}
    if code == "OC":
        s, e = legend["OC"]
        return {"date": d.isoformat(), "start": s, "end": e, "kind": "on_call"}
    s, e = legend[code]
    return {"date": d.isoformat(), "start": s, "end": e, "kind": "work"}


def answer_key(people, dates, legend, notes):
    return {
        "today": TODAY,
        "notes": notes,
        "people": [
            {"name": name, "shifts": [s for c, d in zip(row, dates) if (s := shift_for(c, d, legend))]}
            for name, row in people
        ],
    }


# ---------------------------------------------------------------- HTML


BASE_CSS = """
* { box-sizing: border-box; }
body { margin: 0; background: white; color: #111; }
.page { padding: 28px 32px 36px; display: inline-block; }
h1 { margin: 0 0 4px; font-size: 22px; }
.sub { margin: 0 0 14px; font-size: 13px; color: #444; }
table { border-collapse: collapse; }
th, td { border: 1px solid #555; padding: 5px 7px; text-align: center; font-size: 13px; white-space: nowrap; }
th { background: #eee; font-weight: 700; }
td.name { text-align: left; font-weight: 600; }
.legend { margin-top: 14px; font-size: 12px; line-height: 1.6; }
"""


def grid_html(title, sub, dates, people, header_fmt, cell=lambda c: "" if c == "-" else c, legend_html="", css="", font="Liberation Sans"):
    head = "".join(f"<th>{header_fmt(d)}</th>" for d in dates)
    body = "".join(
        f"<tr><td class='name'>{n}</td>" + "".join(f"<td class='c-{c}'>{cell(c)}</td>" for c in row) + "</tr>" for n, row in people
    )
    return f"""<html><head><style>{BASE_CSS} body {{ font-family: '{font}'; }} {css}</style></head>
    <body><div class="page"><h1>{title}</h1><p class="sub">{sub}</p>
    <table><tr><th>Name</th>{head}</tr>{body}</table><div class="legend">{legend_html}</div></div></body></html>"""


WARD_LEGEND = "Key: E = Early 07:00–15:00 &nbsp; L = Late 13:00–21:30 &nbsp; LD = Long day 07:30–20:00 &nbsp; N = Night 20:00–08:00 &nbsp; AL = Annual leave &nbsp; TR = Training"

# ---------------------------------------------------------------- photo effects


def find_coeffs(src, dst):
    import numpy as np

    m = []
    for (x, y), (u, v) in zip(dst, src):
        m.append([x, y, 1, 0, 0, 0, -u * x, -u * y])
        m.append([0, 0, 0, x, y, 1, -v * x, -v * y])
    a = np.array(m, dtype=float)
    b = np.array(src, dtype=float).reshape(8)
    return np.linalg.solve(a, b).tolist()


def photograph(img: Image.Image, rng, strength=1.0) -> Image.Image:
    """Puts the page on a table at an angle, with uneven light, blur and JPEG artefacts."""
    w, h = img.size
    pad = int(max(w, h) * 0.12)
    W, H = w + 2 * pad, h + 2 * pad
    table = Image.new("RGB", (W, H), (rng.randint(90, 130), rng.randint(75, 100), rng.randint(55, 75)))
    noise = Image.effect_noise((W, H), 18).convert("RGB")
    table = Image.blend(table, noise, 0.12)

    j = lambda k: int(rng.uniform(-k, k) * strength)
    corners = [(pad + j(40), pad + j(30)), (pad + w + j(40), pad + j(30)), (pad + w + j(40), pad + h + j(30)), (pad + j(40), pad + h + j(30))]
    coeffs = find_coeffs([(0, 0), (w, 0), (w, h), (0, h)], corners)
    warped = img.convert("RGBA").transform((W, H), Image.PERSPECTIVE, coeffs, Image.BICUBIC)
    table.paste(warped, (0, 0), warped)

    # Uneven lighting: a soft shadow from one side.
    shade = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(shade)
    for x in range(W):
        d.line([(x, 0), (x, H)], fill=int(70 * strength * max(0, 1 - x / (W * rng.uniform(0.6, 1.1)))))
    table = Image.composite(Image.new("RGB", (W, H), (20, 20, 25)), table, shade.filter(ImageFilter.GaussianBlur(40)))

    table = table.filter(ImageFilter.GaussianBlur(rng.uniform(0.6, 1.2) * strength))
    buf = io.BytesIO()
    table.save(buf, "JPEG", quality=int(78 - 12 * strength))
    return Image.open(io.BytesIO(buf.getvalue()))


# ---------------------------------------------------------------- cases


def cases():
    rng = random.Random(7)
    out = []

    # 1. Clean screenshot: codes with a legend, two weeks, leave and training.
    ds = days("2026-12-07", 14)
    ppl = [(n, make_pattern(rng, 14, ["E", "L", "LD", "N"], extras=[("AL", 0.25), ("TR", 0.2)])) for n in NAMES[:8]]
    out.append(dict(
        name="01-ward-codes-clean",
        html=grid_html("Ward 7 nursing rota", "December 2026", ds, ppl, lambda d: f"{d:%a}<br>{d.day}", legend_html=WARD_LEGEND),
        key=answer_key(ppl, ds, WARD, "Clean screenshot. Codes explained by the key under the table."),
    ))

    # 2. Same layout, photographed at an angle.
    ds = days("2026-12-21", 14)
    ppl = [(n, make_pattern(rng, 14, ["E", "L", "LD", "N"], extras=[("AL", 0.3)])) for n in NAMES[2:11]]
    out.append(dict(
        name="02-ward-codes-photo",
        html=grid_html("Ward 7 nursing rota", "21 December 2026 – 3 January 2027", ds, ppl, lambda d: f"{d:%a}<br>{d.day}", legend_html=WARD_LEGEND),
        key=answer_key(ppl, ds, WARD, "Printed and photographed at an angle in poor light. Crosses the new year."),
        photo=1.0,
    ))

    # 3. Café: times written straight into the cells, short hand.
    cafe = {"a": ("07:30", "15:30"), "b": ("12:00", "20:00"), "c": ("16:00", "23:00"), "d": ("09:00", "17:00")}
    label = {"a": "7:30-3:30", "b": "12-8", "c": "4-11", "d": "9-5"}
    ds = days("2026-12-14", 7)
    ppl = [(n, make_pattern(rng, 7, list(cafe), off_rate=0.3)) for n in ["Jess", "Marco", "Aylin", "Sam", "Nadia", "Chris"]]
    out.append(dict(
        name="03-cafe-times-in-cells",
        html=grid_html("Corner Café staff rota", "Week commencing 14/12/26", ds, ppl, lambda d: f"{d:%a} {d.day}/{d.month}", cell=lambda c: "" if c == "-" else label[c], font="DejaVu Serif"),
        key=answer_key(ppl, ds, cafe, "12-hour shorthand: 12-8 means 12:00-20:00, 4-11 means 16:00-23:00, 7:30-3:30 means 07:30-15:30."),
    ))

    # 4. Transposed: dates down the side, people across the top.
    shop = {"O": ("08:00", "16:30"), "M": ("10:00", "18:30"), "C": ("13:30", "22:00")}
    ds = days("2026-12-14", 14)
    names = ["Ruth K.", "Ahmed S.", "Bea L.", "Dmitri V.", "Zara P."]
    ppl = [(n, make_pattern(rng, 14, list(shop), off_rate=0.3)) for n in names]
    head = "".join(f"<th>{n}</th>" for n in names)
    rows = "".join(
        f"<tr><td class='name'>{d:%a %d %b}</td>" + "".join(f"<td>{'' if r[i] == '-' else shop[r[i]][0] + '–' + shop[r[i]][1]}</td>" for _, r in ppl) + "</tr>"
        for i, d in enumerate(ds)
    )
    out.append(dict(
        name="04-shop-dates-as-rows",
        html=f"<html><head><style>{BASE_CSS} body{{font-family:'Carlito'}}</style></head><body><div class='page'><h1>Northgate store, floor team</h1><p class='sub'>14–27 December 2026</p><table><tr><th>Date</th>{head}</tr>{rows}</table></div></body></html>",
        key=answer_key(ppl, ds, shop, "People are columns and dates are rows. Times written in full."),
    ))

    # 5. Nights and on-call, care home.
    care = {"D": ("08:00", "20:00"), "N": ("19:45", "08:15"), "OC": ("17:00", "09:00")}
    ds = days("2026-12-07", 14)
    ppl = [(n, make_pattern(rng, 14, ["D", "N", "N", "OC"], off_rate=0.4)) for n in NAMES[6:13]]
    out.append(dict(
        name="05-care-nights-on-call",
        html=grid_html("Riverside Care Home", "Rota 07/12/2026 to 20/12/2026", ds, ppl, lambda d: f"{d:%d/%m}<br>{d:%a}",
                       legend_html="D = Day 08:00–20:00 &nbsp; N = Night 19:45–08:15 &nbsp; OC = On call 17:00–09:00 (from home)", font="DejaVu Sans"),
        key=answer_key(ppl, ds, care, "Overnight shifts and on-call. On call counts as kind on_call."),
    ))

    # 6. No year printed, January rota made in December.
    ds = days("2027-01-04", 14)
    ppl = [(n, make_pattern(rng, 14, ["E", "L", "N"], extras=[("AL", 0.2)])) for n in NAMES[:7]]
    out.append(dict(
        name="06-january-no-year",
        html=grid_html("A&E nursing rota", "January", ds, ppl, lambda d: f"{d:%a}<br>{d.day} {d:%b}", legend_html=WARD_LEGEND),
        key=answer_key(ppl, ds, WARD, "No year printed. Made in December, so January means next year."),
    ))

    # 7. Dense four-week rota, photographed.
    ds = days("2027-01-04", 28)
    ppl = [(n, make_pattern(rng, 28, ["E", "L", "LD", "N"], extras=[("AL", 0.3), ("TR", 0.2)])) for n in NAMES[:16]]
    out.append(dict(
        name="07-dense-month-photo",
        html=grid_html("Ward 3, January 2027", "Four-week rota", ds, ppl, lambda d: f"{d:%a}"[0] + f"<br>{d.day}", legend_html=WARD_LEGEND,
                       css="th, td { font-size: 11px; padding: 3px 4px; }"),
        key=answer_key(ppl, ds, WARD, "16 people over four weeks, small print, photographed."),
        photo=0.7,
    ))

    # 8. Colour-coded spreadsheet with OFF written in.
    sheet = {"D": ("09:00", "17:00"), "S": ("14:00", "22:00"), "N": ("22:00", "06:00")}
    colours = {"D": "#c6efce", "S": "#ffeb9c", "N": "#bdd7ee", "OFF": "#f2f2f2"}
    ds = days("2026-12-14", 7)
    ppl = [(n, [("OFF" if c == "-" else c) for c in make_pattern(rng, 7, list(sheet), off_rate=0.3)]) for n in NAMES[8:18]]
    css = "".join(f".c-{k} {{ background: {v}; }}" for k, v in colours.items()) + "th, td { border-color: #c8c8c8; font-family: 'Carlito'; } th { background: #4472c4; color: white; }"
    out.append(dict(
        name="08-call-centre-spreadsheet",
        html=grid_html("Contact centre shifts", "Wk 51 (14 Dec 2026)", ds, ppl, lambda d: f"{d:%a %d/%m}", cell=lambda c: c,
                       legend_html="D 09:00–17:00 &nbsp; S 14:00–22:00 &nbsp; N 22:00–06:00", css=css, font="Carlito"),
        key=answer_key(ppl, ds, sheet, "Spreadsheet screenshot. OFF is written in, and is not a shift."),
    ))

    # 9. Handwritten on paper, photographed.
    hw = {"E": ("06:00", "14:00"), "L": ("14:00", "22:00")}
    ds = days("2026-12-14", 7)
    ppl = [(n, make_pattern(rng, 7, list(hw), off_rate=0.35)) for n in ["Kofi", "Maria", "Lewis", "Ana", "Deniz"]]
    font = os.environ.get("HANDWRITING_FONT")
    face = ""
    if font:
        import base64

        data = base64.b64encode(Path(font).read_bytes()).decode()
        face = f"@font-face {{ font-family: 'Hand'; src: url(data:font/woff2;base64,{data}) format('woff2'); }}"
    css = face + "body, th, td { font-family: 'Hand', cursive; font-size: 20px; } th { background: none; } th, td { border-color: #8aa; padding: 6px 12px; } h1 { font-size: 30px; }"
    out.append(dict(
        name="09-kitchen-handwritten",
        html=grid_html("Kitchen rota", "w/c 14th Dec", ds, ppl, lambda d: f"{d:%a}", legend_html="E = 6-2 &nbsp;&nbsp; L = 2-10", css=css, font="Hand"),
        key=answer_key(ppl, ds, hw, "Handwritten, day names only (no dates). Week commencing 14 December 2026. E = 06:00-14:00, L = 14:00-22:00."),
        photo=0.8,
    ))
    return out


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    rng = random.Random(11)
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(device_scale_factor=2)
        for case in cases():
            await page.set_content(case["html"])
            await page.evaluate("document.fonts.ready")
            await page.wait_for_timeout(150)
            png = await page.locator(".page").screenshot()
            img = Image.open(io.BytesIO(png)).convert("RGB")
            if case.get("photo"):
                img = photograph(img, rng, case["photo"])
                img.save(OUT / f"{case['name']}.jpg", "JPEG", quality=85)
            else:
                img.save(OUT / f"{case['name']}.png")
            (OUT / f"{case['name']}.expected.json").write_text(json.dumps(case["key"], indent=2, ensure_ascii=False) + "\n")
            n = sum(len(p["shifts"]) for p in case["key"]["people"])
            print(f"{case['name']}: {len(case['key']['people'])} people, {n} shifts")
        await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
