"""Draw the static social-share card and the PNG favicons.

Optional: the site does not need this. The generated PNGs are committed, so
you only run this if you want to change the card or the icons.

    python3 -m venv .venv
    .venv/bin/pip install pillow matplotlib
    .venv/bin/python tools/make-images.py

Outputs (relative to the repo root):
    assets/img/og-card.png        1200 x 630  social sharing card
    assets/img/favicon-32.png       32 x 32    browser tab icon
    assets/img/apple-touch-icon.png 180 x 180  home-screen icon
"""

import os
from pathlib import Path

import matplotlib
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "img"

FONT_DIR = Path(matplotlib.__file__).parent / "mpl-data" / "fonts" / "ttf"
REG = str(FONT_DIR / "DejaVuSans.ttf")
BOLD = str(FONT_DIR / "DejaVuSans-Bold.ttf")

INK = (19, 26, 34)
SOFT = (53, 65, 78)
MUTED = (86, 98, 111)
PAPER = (255, 255, 255)
TINT = (245, 248, 247)
ACCENT = (11, 106, 95)
ACCENT_TINT = (231, 241, 239)


def font(path, size):
    return ImageFont.truetype(path, size)


def social_card():
    w, h = 1200, 630
    img = Image.new("RGB", (w, h), PAPER)
    d = ImageDraw.Draw(img)

    # background blocks
    d.rectangle([0, 0, 18, h], fill=ACCENT)
    d.rectangle([0, h - 96, w, h], fill=TINT)

    # monogram tile
    d.rounded_rectangle([84, 84, 204, 204], radius=22, fill=ACCENT)
    d.text((144, 144), "TB", font=font(BOLD, 46), fill=PAPER, anchor="mm")

    # name + role
    d.text((84, 250), "Tyler Bergeron", font=font(BOLD, 78), fill=INK)
    d.text((84, 348), "IT Support Specialist", font=font(BOLD, 40), fill=ACCENT)
    d.text((84, 402), "CompTIA A+ and Network+ Certified", font=font(REG, 34), fill=SOFT)

    # locality
    d.text((84, 462), "Joliet / Will County, Illinois", font=font(REG, 28), fill=MUTED)

    # footer strip
    d.text((84, h - 66), "tylerbergeronit@outlook.com", font=font(BOLD, 26), fill=ACCENT)
    d.text(
        (w - 84, h - 66),
        "Remote IT support  ·  Local in-home IT help",
        font=font(REG, 24),
        fill=MUTED,
        anchor="ra",
    )

    img.save(OUT / "og-card.png", optimize=True)
    print("wrote", OUT / "og-card.png")


def icon(size, path, radius_ratio=0.22):
    scale = 8  # draw large, shrink down: cheap anti-aliasing
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * radius_ratio), fill=ACCENT)

    label = "TB"
    f = font(BOLD, int(s * 0.42))
    while d.textlength(label, font=f) > s * 0.82:
        f = font(BOLD, f.size - 1)
    d.text((s / 2, s * 0.52), label, font=f, fill=PAPER, anchor="mm")

    img = img.resize((size, size), Image.LANCZOS)
    img.save(path, optimize=True)
    print("wrote", path)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    social_card()
    icon(32, OUT / "favicon-32.png")
    icon(180, OUT / "apple-touch-icon.png")
