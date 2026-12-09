# 퀘스트 제출 도우미 (quest-submit) — 나만의 Claude 스킬

> 퀘스트를 GitHub에 올리기 전에 "올리면 안 되는 파일"을 자동으로 걸러내고, README 작성 → 커밋 → 푸시까지 한 번에 해주는 Claude Code 스킬

- 주차: week3
- 만든 날: 2026-12-09
- 사용한 도구: Claude Code, Node.js (추가 설치 없음)

## 왜 만들었나

매주 퀘스트를 공개 저장소에 올리는데, 수업 메모(`…git올리지말것….txt`)나 `.env`의 fal.ai 키가 섞여 올라갈 뻔한 적이 있었다.
"푸시 전에 확인"을 사람이 기억하는 대신 스킬로 만들어 Claude가 매번 지키게 했다.

## 사용법

### 1) 스킬 설치

이 폴더를 프로젝트의 `.claude/skills/quest-submit/`에 복사한다.

```bash
cp -r week3/quest/quest-submit .claude/skills/quest-submit
```

### 2) Claude에게 말하기

- "week3 퀘스트 제출해줘"
- "k-drama-posters 폴더 깃허브에 올려줘"
- "푸시 전에 검사만 해줘"

### 3) 검사 스크립트만 직접 쓰기

```bash
node week3/quest/quest-submit/check-submit.mjs week3/quest/k-drama-posters
```

## 실행 예시

```
📦 검사 대상: week3 (46개 파일)

❌ 올리면 안 되는 항목
   week3/1209 afm week3(git올리지말것).txt — '올리지말것' 메모 파일

🚫 금지 항목 1개 — 정리하기 전에는 올리지 마세요.
```

## 파일 구성

| 파일 | 설명 |
| --- | --- |
| `SKILL.md` | 스킬 본체: 언제 쓰는지(description)와 검사 → README → 커밋 → 푸시 절차 |
| `check-submit.mjs` | git에 올라갈 파일만 골라 금지 파일·API 키·큰 파일을 검사 (금지 항목 있으면 종료 코드 1) |
| `readme-template.md` | 퀘스트 폴더에 넣을 README 틀 |

## 배운 점

- 스킬은 `SKILL.md`의 `description`이 "언제 이 스킬을 쓸지"를 정한다 — 실제로 내가 할 법한 말을 넣어야 잘 불린다.
- 반복 작업 중 "판단"은 SKILL.md에, "정확해야 하는 검사"는 스크립트로 나누면 결과가 매번 같다.
- `git ls-files --others --exclude-standard`로 `.gitignore`를 반영한 "실제로 올라갈 파일"만 뽑을 수 있다.
