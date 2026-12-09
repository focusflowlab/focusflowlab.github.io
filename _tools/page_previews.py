"""Render real inner pages of each planner PDF to assets/products/planners/pages/<slug>-<n>.webp (what buyers get).

Run when a planner PDF changes:  python _tools/page_previews.py
Exam planners: page 3 (exam map), 6 (daily focus page), 8 (error log). Sprint: 3, 4, 5 (exam map, priority grid, calendar).
"""
import pathlib, io, re, warnings
warnings.filterwarnings("ignore")
import fitz
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path("F:/Personal Projects/focusflowlab-products")
OUT = ROOT / "assets/products/planners/pages"
OUT.mkdir(parents=True, exist_ok=True)
for pdf in sorted(p for p in SRC.glob("*-Study-Planner.pdf") if not p.name.startswith("FocusFlow")) + [SRC / "letter/Exam-Sprint-Planner-Letter.pdf"]:
    slug = re.sub(r"-study-planner$", "-planner", pdf.stem.lower().replace("-letter", ""))
    pages = (2, 3, 4) if "sprint" in slug else (2, 5, 7)
    doc = fitz.open(pdf)
    for n in pages:
        pix = doc[n].get_pixmap(dpi=100)
        im = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
        im.thumbnail((520, 720))
        im.save(OUT / f"{slug}-{n + 1}.webp", quality=82, method=6)
    print(slug, pages)
