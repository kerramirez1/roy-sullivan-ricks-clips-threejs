#!/usr/bin/env python3
# Composes labeled Motion-Critic contact sheet (sheet-vN.jpg) and 3 horizontal 6-frame motion strips using Python PIL.
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

def load_font(size):
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

def main():
    report_path = sys.argv[1]
    out_dir = sys.argv[2]
    with open(report_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    ver = data.get("version", "v1")
    font_sm = load_font(18)
    font_hdr = load_font(26)

    # 1. Still Contact Sheet (26 shots in 6 columns x 5 rows)
    shots = data["shots"]
    cols = 6
    rows = (len(shots) + cols - 1) // cols
    tw, th = 270, 480
    pad = 14
    hdr_h = 56
    lbl_h = 34

    sheet_w = cols * (tw + pad) + pad
    sheet_h = hdr_h + rows * (th + lbl_h + pad) + pad
    sheet = Image.new("RGB", (sheet_w, sheet_h), (16, 19, 34))
    draw = ImageDraw.Draw(sheet)
    draw.text(
        (pad, 14),
        f"MOTION CRITIC CONTACT SHEET ({ver.upper()}) - {len(shots)} Shots | Lang: {data['lang'].upper()}",
        fill=(250, 204, 21),
        font=font_hdr,
    )

    for idx, s in enumerate(shots):
        r = idx // cols
        c = idx % cols
        x = pad + c * (tw + pad)
        y = hdr_h + r * (th + lbl_h + pad)
        im = Image.open(s["file"]).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
        sheet.paste(im, (x, y))
        margin_pct = s["telemetry"]["minFaceMargin"] * 100
        label = f"S{s['id']:02d} [{s['shotType']}] {s['timestamp']} (m:{margin_pct:.0f}%)"
        draw.rectangle([x, y + th, x + tw, y + th + lbl_h], fill=(28, 33, 52))
        draw.text((x + 6, y + th + 7), label, fill=(241, 245, 249), font=font_sm)

    sheet_path = os.path.join(out_dir, f"sheet-{ver}.jpg")
    sheet.save(sheet_path, quality=90)
    print(f"Composed contact sheet: {sheet_path}")

    # 2. Three 6-frame horizontal motion strips
    for name, items in data["strips"].items():
        sw, sh = 270, 480
        strip_w = len(items) * (sw + pad) + pad
        strip_h = hdr_h + sh + lbl_h + pad
        strip = Image.new("RGB", (strip_w, strip_h), (16, 19, 34))
        sd = ImageDraw.Draw(strip)
        sd.text(
            (pad, 14),
            f"MOTION STRIP: {name.upper()} ({ver.upper()}) - 6 Consecutive Key Frames",
            fill=(56, 189, 248),
            font=font_hdr,
        )
        for i, item in enumerate(items):
            x = pad + i * (sw + pad)
            y = hdr_h
            im = Image.open(item["file"]).convert("RGB").resize((sw, sh), Image.Resampling.LANCZOS)
            strip.paste(im, (x, y))
            sd.rectangle([x, y + sh, x + sw, y + sh + lbl_h], fill=(28, 33, 52))
            sd.text((x + 8, y + sh + 7), f"Frame {item['frame']} ({item['timestamp']})", fill=(248, 250, 252), font=font_sm)

        sp = os.path.join(out_dir, f"strip-{name}-{ver}.jpg")
        strip.save(sp, quality=90)
        print(f"Composed motion strip: {sp}")

if __name__ == "__main__":
    main()
