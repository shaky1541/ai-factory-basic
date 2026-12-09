---
name: drama-still
description: 한국 드라마 실사 스틸컷 톤(평일 저녁 방송 K-드라마 느낌)으로 이미지를 Nano Banana(fal.ai)로 만든다. 사용자가 "드라마 실사로", "드라마 스틸처럼", "드라마 톤으로 사진/장면 만들어줘", 포스터·등장인물·장면 컷 등을 요청하면 사용한다.
---

# 드라마 스틸 메이커

week2 quest2-2에서 Seedream 4 / Nano Banana / FLUX를 비교한 뒤 사용자가 고른 **Nano Banana 방송 드라마 톤**으로 사진을 만든다.
톤 문장은 [gen-drama-still.mjs](gen-drama-still.mjs)의 `TONE`에 고정돼 있고(원본: `week2/quest2-2/tone.mjs`), 모든 프롬프트 끝에 자동으로 붙는다.

- 톤 요약: 부드럽고 고른 조명, 살짝 채도 낮은 자연색, 실제 피부결의 자연스러운 한국인 얼굴, 눈높이 미디엄-와이드 구도. 영화 포스터식 틸-오렌지·네온·강한 보케는 쓰지 않는다.
- 모델: `fal-ai/nano-banana` (참고 이미지가 있으면 `/edit`)
- 키: 저장소 루트 `.env`의 `FAL_KEY`. 키 값은 절대 출력하지 않는다.

## 절차

1. **장면 정리** – 사용자 요청을 장면별로 나누고 결과 폴더를 정한다(사용자가 안 정하면 현재 작업 주차 폴더 아래 `<주제>/`).
2. **프롬프트 작성** – `<폴더>/prompts.json`에 영어로 적는다. 톤 문장은 스크립트가 붙이니 **장면 내용만** 쓴다.
   ```json
   {
     "still-cafe": "Bright soft daylight in a quiet Seoul cafe. A woman in her fifties in a cream tweed suit slides a thick white envelope across the table to a young man in a grey hoodie, who stares at it in shock...",
     "poster": { "prompt": "...", "aspect": "3:4" }
   }
   ```
   - 장소·시간대 빛, 인물(나이·헤어·옷), 동작, 표정, 소품을 구체적으로. 결정적 순간(물벼락, 봉투, 문 벌컥)을 한 장면으로.
   - 비율 기본 16:9. 포스터·인물 컷은 `3:4` 또는 `2:3`.
   - 실존 배우·실제 방송 캡처를 참고 이미지(`refs`)로 넘기지 않는다. 등장인물은 모두 가상의 인물로.
3. **생성** – 저장소 루트에서:
   ```bash
   node .claude/skills/drama-still/gen-drama-still.mjs <폴더>
   node .claude/skills/drama-still/gen-drama-still.mjs <폴더> --only still-cafe     # 고른 장면만 다시
   node .claude/skills/drama-still/gen-drama-still.mjs --prompt "장면 묘사" --out <경로.png> --aspect 3:4   # 한 장만
   ```
   - 이미 있는 이미지는 건너뛴다. `--only`/`--force`로 다시 뽑으면 이전 파일은 `images/_drafts/<이름>_oldN.png`로 옮겨진다.
   - **생성된 이미지를 절대 지우지 말 것.** 마음에 안 드는 시안도 `_drafts/`에 남긴다(사용자가 나중에 고를 수 있음). `_drafts/`는 커밋하지 않도록 `.gitignore`에 추가한다.
4. **확인** – Read로 열어 인물 수·동작·표정이 장면과 맞는지, 글자가 들어가지 않았는지 본다. 어색한 장면만 프롬프트를 고쳐 `--only`로 다시 뽑는다.
5. **마무리** – 결과 이미지 경로를 링크로 주고, 다시 뽑은 장면이 있으면 이전 시안이 `_drafts/`에 있다고 알린다.

## 다른 스크립트에서 쓰기

```js
import { generate } from "../../.claude/skills/drama-still/gen-drama-still.mjs";
await generate({ prompt: "...", outPath: "images/hero.png", aspectRatio: "16:9" });
```
