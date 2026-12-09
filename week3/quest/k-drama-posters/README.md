# Week 3 퀘스트. 내 K-Drama 포스터 3종 공식 홈페이지에 걸기 🎬

week2 [quest2-2](../../../week2/quest2-2/) 홈페이지(「삼재(三災), 그리고 돌아오는 그 선배」)를 가져와서, 기획 의도 바로 아래에 **공식 포스터 3종** 섹션을 새로 걸었어요. (사용 에이전트: Claude Code)

## 포스터 3종

| 종류 | 파일 | 카피 |
|---|---|---|
| 티저 | [`images/poster-teaser.png`](images/poster-teaser.png) | 떠난 줄 알았던 그 선배가 **돌아온다.** |
| 메인 | [`images/poster.png`](images/poster.png) | 풀리지 않던 수수께끼 같은 함정들, **사실은 이것 때문이었다고?** |
| 캐릭터 | [`images/poster-character.png`](images/poster-character.png) | “그거 들었어?” · “그래도.” · “…” **그리고, 보이지 않는 삼재.** |

- 이미지에는 글자를 넣지 않고(AI가 한글을 잘 못 써서), 제목·카피는 홈페이지에서 글자로 얹었어요.
- 포스터를 누르면 크게 볼 수 있어요. 휴대폰에서는 한 줄에 하나씩 보여요.

## 만든 과정

1. 메인 포스터는 week2에서 만든 것을 그대로 사용
2. 티저·캐릭터 포스터는 [`gen-posters.mjs`](gen-posters.mjs)로 생성 — 메인 포스터를 **참고 이미지**로 넘겨 같은 사무실·같은 인물·같은 톤 유지 (fal.ai Nano Banana, 톤은 [`tone.mjs`](tone.mjs))
3. 종류별로 2장씩 뽑아 비교해서 고름 (탈락작은 `images/_drafts/`에 보관, 저장소에는 안 올림)
4. 브라우저로 확인 → 세 카드 높이가 어긋나 있어서 수정 ([before](screenshots/posters-desktop-before-fix.jpg) → [after](screenshots/posters-desktop.jpg)), [모바일](screenshots/posters-mobile.jpg)도 확인
