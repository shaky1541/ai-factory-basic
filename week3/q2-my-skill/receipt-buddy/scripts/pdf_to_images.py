"""PDF를 페이지별 그림으로 바꾼다. 사용법: python pdf_to_images.py 저장폴더 파일.pdf [...]"""
import sys
from pathlib import Path

try:
    import pymupdf
except ImportError:
    sys.exit("pymupdf가 필요합니다: pip install pymupdf")

sys.stdout.reconfigure(encoding="utf-8")
if len(sys.argv) < 3:
    sys.exit(__doc__)
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
for n, name in enumerate(sys.argv[2:], 1):
    with pymupdf.open(name) as doc:
        for i, page in enumerate(doc, 1):
            target = out / f"pdf{n}_p{i}.png"
            page.get_pixmap(dpi=150).save(target)
            print(target)
