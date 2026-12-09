---
name: recipe-maker
description: 한식 등 요리 레시피를 "차돌박이 된장찌개" 형식(완성 사진 + 단계별 사진이 들어간 마크다운)으로 만든다. 사용자가 "OO 레시피 만들어줘", "오늘 저녁 OO 레시피", "이미지 포함 레시피" 등을 요청하면 사용한다.
---

# 레시피 메이커

`week1/class/오늘저녁_차돌박이_된장찌개_레시피.md`와 같은 형식의 레시피를 만들고, 완성 사진과 단계별 사진을 Nano Banana(fal.ai)로 생성한다.

## 결과물 위치

`week3/recipes/<요리이름>/` 폴더 하나에 모은다.

```
week3/recipes/<요리이름>/
├── 오늘저녁_<요리이름>_레시피.md
├── prompts.json
└── images/
    ├── main.png      # 완성 사진
    ├── step1.png … stepN.png
```

## 절차

1. **요리 정하기** – 사용자가 요리 이름만 주면 2인분 기준, 계절감 한 줄 소개를 곁들여 바로 진행한다. 분량·매운 정도 등 특별 요청이 있으면 반영.
2. **레시피 작성** – [template.md](template.md)의 구조를 그대로 따른다.
   - 제목 이모지 + `오늘 저녁: <요리이름>`
   - 완성 사진, `<sub>이미지: AI 생성 (Nano Banana)</sub>`
   - 한 줄 소개 인용문, 분량/조리 시간/난이도(★5칸)
   - 재료: `주재료`, `양념` 두 표 (재료 | 양)
   - 만드는 법: 5~7단계, 각 단계 **굵은 제목** + 설명 + 단계 사진. 꿀팁은 *(괄호 기울임)*
   - 맛있게 먹는 팁, 곁들이면 좋은 반찬, 마지막 인사
3. **이미지 프롬프트 작성** – `prompts.json`에 영어로 적는다. 형식:
   ```json
   {
     "main": "A bowl of ... on a wooden table, top-down 45 degree view",
     "steps": ["Cutting potato and zucchini into cubes on a cutting board", "..."]
   }
   ```
   - 단계 수와 `steps` 개수를 반드시 맞춘다.
   - 각 프롬프트는 그 단계에서 냄비/도마에 실제로 보이는 상태를 구체적으로 묘사 (재료, 익은 정도, 도구).
   - 사진 톤은 스크립트가 공통으로 붙인다(따뜻한 가정집 주방, 자연광, 실사 음식 사진, 글자 없음).
4. **이미지 생성** – 저장소 루트에서:
   ```bash
   node .claude/skills/recipe-maker/gen-recipe-images.mjs week3/recipes/<요리이름>
   ```
   - `.env`의 `FAL_KEY`를 쓴다. 키 값은 절대 출력하지 않는다.
   - 이미 있는 이미지는 건너뛴다. 다시 뽑고 싶으면 `--force` 또는 `--only main,step3`.
   - 기존 이미지를 지우지 말 것(새로 뽑을 땐 이전 파일을 `_old` 접미사로 남김 — 스크립트가 자동 처리).
5. **확인** – 생성된 이미지를 Read로 몇 장 열어 단계와 맞는지 확인하고, 어색한 단계만 `--only`로 다시 뽑는다.
6. **마무리** – md의 이미지 경로가 `images/main.png`, `images/stepN.png`와 일치하는지 확인 후 사용자에게 파일 링크를 준다.
