"""짝 메모가 없는 PDF를 찾고, 서지가 든 메모 txt를 만든다.
사용법:
  python memo.py list 폴더
  python memo.py create 원문.pdf 독후감|이론정리 서지.txt"""
import os
import sys
import unicodedata
from datetime import datetime
from pathlib import Path

KINDS = ("독후감", "이론정리")
sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")


def nfc(s):
    return unicodedata.normalize("NFC", s)


def find_memo(pdf):
    names = {nfc(f"{pdf.stem} {k}.txt").lower() for k in KINDS}
    return next((p for p in pdf.parent.iterdir() if nfc(p.name).lower() in names), None)


def list_pdfs(root):
    if not root.is_dir():
        sys.exit(f"폴더가 없습니다: {root}")
    pdfs = [p for p in root.rglob("*") if p.suffix.lower() == ".pdf" and not find_memo(p)]
    pdfs.sort(key=lambda p: p.stat().st_mtime, reverse=True)
    print(f"짝 메모가 없는 PDF {len(pdfs)}개 (최근 순)")
    for p in pdfs:
        print(f"- {datetime.fromtimestamp(p.stat().st_mtime):%Y-%m-%d %H:%M}  {p.relative_to(root)}")


def create(pdf, kind, bib_file):
    if not pdf.is_file() or pdf.suffix.lower() != ".pdf":
        sys.exit(f"PDF가 없습니다: {pdf}")
    if kind not in KINDS:
        sys.exit(f"종류는 {' / '.join(KINDS)} 중 하나여야 합니다.")
    bib = "\n".join(bib_file.read_text(encoding="utf-8-sig").split("\n")).strip()
    if not bib:
        sys.exit("서지가 비어 있습니다.")

    memo = find_memo(pdf)
    if memo is None:
        memo = pdf.with_name(f"{pdf.stem} {kind}.txt")
        with open(memo, "x", encoding="utf-8", newline="\r\n") as f:
            f.write(bib + "\n\n")
        print(f"만들었습니다: {memo.name}")
        return

    # 기존 메모: 본문은 1바이트도 바꾸지 않고 앞에만 붙인다
    old = memo.read_bytes()
    bom = b"\xef\xbb\xbf" if old.startswith(b"\xef\xbb\xbf") else b""
    try:
        text = old.decode("utf-8-sig")
    except UnicodeDecodeError:
        sys.exit(f"UTF-8 메모가 아니라서 바꾸지 않았습니다: {memo.name}")
    if nfc(bib.split("\n")[0]) in nfc(text):
        print(f"서지가 이미 있어 그대로 두었습니다: {memo.name}")
        return
    nl = "\n" if "\n" in text and "\r\n" not in text else "\r\n"
    head = (bib + "\n\n").replace("\n", nl).encode("utf-8")
    tmp = memo.with_name(memo.name + ".tmp")
    tmp.write_bytes(bom + head + old[len(bom):])
    os.replace(tmp, memo)
    print(f"기존 메모 맨 위에 서지를 넣었습니다: {memo.name}")


a = sys.argv[1:]
if len(a) == 2 and a[0] == "list":
    list_pdfs(Path(a[1]))
elif len(a) == 4 and a[0] == "create":
    create(Path(a[1]), a[2], Path(a[3]))
else:
    sys.exit(__doc__)
