"""영수증 총합을 낸다. 사용법: python total.py YYYY-MM receipts.json"""
import json
import re
import sys
from datetime import date

BUSINESS_LIMIT = 350_000
PERSONAL_LIMIT = 50_000
PERSONAL_REGION = "서울"
PERSONAL_FROM = "17:00"

sys.stdout.reconfigure(encoding="utf-8")


def check(r, month, seen):
    """(상태, 이유)를 돌려준다. 상태: 인정 / 제외 / 확인"""
    try:
        day = date.fromisoformat(r.get("date") or "")
    except (TypeError, ValueError):
        return "확인", "날짜를 알 수 없음"
    if day.strftime("%Y-%m") != month:
        return "제외", f"다른 달 영수증 ({r['date']})"
    if r.get("type") not in ("식사", "주유", "개인실비"):
        return "확인", "식사·주유·개인실비 중 무엇인지 알 수 없음"
    if r["type"] == "개인실비":
        t = r.get("time") or ""
        if r.get("region") and not r["region"].startswith(PERSONAL_REGION):
            return "제외", "서울이 아님"
        known_time = re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", t)
        if known_time and t < PERSONAL_FROM:
            return "제외", f"오후 5시 이전 결제 ({t})"
        if not r.get("region"):
            return "확인", "지역을 알 수 없음"
        if not known_time:
            return "확인", "시간을 알 수 없음"
    if type(r.get("amount")) is not int or r["amount"] <= 0:
        return "확인", "금액을 알 수 없음"
    if r.get("approval"):
        key = (str(r["approval"]), r["date"], r["amount"])
        if key in seen:
            return "제외", f"{seen[key]}번과 같은 영수증"
        seen[key] = r["id"]
    return "인정", ""


def compare(total, limit):
    gap = total - limit
    return f"{gap:,}원 초과" if gap > 0 else f"{-gap:,}원 남음"


def main():
    if len(sys.argv) != 3 or not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])", sys.argv[1]):
        sys.exit(__doc__)
    month = sys.argv[1]
    with open(sys.argv[2], encoding="utf-8-sig") as f:
        rows = json.load(f)

    sums = {"식사": 0, "주유": 0, "개인실비": 0}
    counts = dict.fromkeys(sums, 0)
    notes, seen = {"제외": [], "확인": []}, {}
    for r in rows:
        state, why = check(r, month, seen)
        if state == "인정":
            sums[r["type"]] += r["amount"]
            counts[r["type"]] += 1
        else:
            amount = f"{r['amount']:,}원" if type(r.get("amount")) is int else "금액 모름"
            notes[state].append(f"- {r['id']}번 ({amount}): {why}")

    business = sums["식사"] + sums["주유"]
    y, m = month.split("-")
    print(f"## {y}년 {int(m)}월 영수증 총합\n")
    print("| 항목 | 총합 | 한도 | 결과 |\n|---|---:|---:|---|")
    print(f"| 식사 ({counts['식사']}건) | **{sums['식사']:,}원** | | |")
    print(f"| 주유 ({counts['주유']}건) | **{sums['주유']:,}원** | | |")
    print(f"| 업무진행비 (식사+주유) | {business:,}원 | {BUSINESS_LIMIT:,}원 | {compare(business, BUSINESS_LIMIT)} |")
    print(f"| 개인실비 ({counts['개인실비']}건) | **{sums['개인실비']:,}원** | {PERSONAL_LIMIT:,}원 | {compare(sums['개인실비'], PERSONAL_LIMIT)} |")
    if notes["제외"]:
        print("\n**제외한 영수증**\n" + "\n".join(notes["제외"]))
    if notes["확인"]:
        print("\n**확인 필요 (아직 총합에 안 들어감)**\n" + "\n".join(notes["확인"]))


main()
