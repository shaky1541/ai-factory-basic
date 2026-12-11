"""마스터 정리 기록에 새 기록을 붙이거나 끝낸 할 일을 체크한다.
사용법:
  python record.py append 마스터.txt 새기록.txt
  python record.py check 마스터.txt "할 일 문장" """
import os
import re
import shutil
import sys
import tempfile
from datetime import datetime
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")


def save(path, data):
    backup = Path(tempfile.gettempdir()) / "paper_plan_백업"
    backup.mkdir(exist_ok=True)
    copy = backup / f"{path.stem}_{datetime.now():%Y%m%d%H%M%S%f}.txt"
    shutil.copy2(path, copy)
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_bytes(data)
    os.replace(tmp, path)
    print(f"저장했습니다. 백업: {copy}")


if len(sys.argv) != 4 or sys.argv[1] not in ("append", "check"):
    sys.exit(__doc__)
path = Path(sys.argv[2])
old = path.read_bytes()
try:
    text = old.decode("utf-8")
except UnicodeDecodeError:
    sys.exit("UTF-8 파일이 아니라서 바꾸지 않았습니다.")
nl = "\n" if "\n" in text and "\r\n" not in text else "\r\n"

if sys.argv[1] == "append":
    new = Path(sys.argv[3]).read_text(encoding="utf-8-sig").strip()
    if not new:
        sys.exit("새 기록이 비어 있습니다.")
    if new in text.replace("\r\n", "\n"):
        sys.exit("같은 기록이 이미 있어 바꾸지 않았습니다.")
    gap = "\n\n\n" if text.endswith("\n") else "\n\n\n\n"
    save(path, old + (gap + new + "\n").replace("\n", nl).encode("utf-8"))
else:
    item = sys.argv[3].strip()
    hits = [m for m in re.finditer(r"^([ \t]*)\[ \]([ \t]*)([^\r\n]*)", text, re.M) if m.group(3).strip() == item]
    if len(hits) != 1:
        sys.exit(f"똑같은 할 일이 {len(hits)}개라서 바꾸지 않았습니다.")
    i = hits[0].start(2) - 2
    save(path, (text[:i] + "x" + text[i + 1:]).encode("utf-8"))
