import sys
from pathlib import Path

path = Path("index.html")
doc = path.read_text(encoding="utf-8")

if "og-card.png" in doc:
    print("already patched")
    sys.exit(0)

card = "https://tylerbergeron.github.io/assets/img/og-card.png"
alt = "Tyler Bergeron — Lead Infrastructure Engineer, Microsoft 365, Azure, Networking"

reps = [
    (
        '<meta property="og:image" content="https://tylerbergeron.github.io/assets/img/tyler-bergeron.jpg">',
        '<meta property="og:image" content="%s">\n<meta property="og:image:type" content="image/png">' % card,
    ),
    ('<meta property="og:image:width" content="200">', '<meta property="og:image:width" content="1200">'),
    ('<meta property="og:image:height" content="200">', '<meta property="og:image:height" content="630">'),
    ('<meta property="og:image:alt" content="Portrait of Tyler Bergeron">', '<meta property="og:image:alt" content="%s">' % alt),
    ('<meta name="twitter:card" content="summary">', '<meta name="twitter:card" content="summary_large_image">'),
    (
        '<meta name="twitter:image" content="https://tylerbergeron.github.io/assets/img/tyler-bergeron.jpg">',
        '<meta name="twitter:image" content="%s">\n<meta name="twitter:image:alt" content="%s">' % (card, alt),
    ),
]

for old, new in reps:
    if doc.count(old) != 1:
        print("expected exactly one match for: %s" % old)
        sys.exit(1)
    doc = doc.replace(old, new, 1)

path.write_text(doc, encoding="utf-8")
print("patched index.html")
