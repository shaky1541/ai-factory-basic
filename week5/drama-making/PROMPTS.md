# 프롬프트 기록

에이전트: Claude Code + `/drama-still` 스킬 (fal.ai Nano Banana, 16:9)

## 내가 한 말

> 안녕 week5에 drama-making 폴더 만들어주고
> week3\q1-drama-posters 에 사진들중 역동적인거 하나 픽하고
> 재밌는 스토리 하나 만들고
> /drama-still 이용해서 스틸 3장 뽑아줘

> md에 시퀀스 원고 도 작성해줘

> 이 드라마 영상으로 만들어줘
> H3 max turbo 사용해줘(fal ai)

## 이미지 프롬프트

- [prompts.json](prompts.json): 최종 스틸 3장과 영상 첫 화면용 2장(still-0-opening, still-4-router)에 쓴 프롬프트와 참고 이미지
- [prompts-drafts.json](prompts-drafts.json): 3번 스틸에서 쓰지 않은 시안들의 프롬프트. v1·v2는 선배 얼굴이 원본과 달랐고, v3b는 배경이 낮처럼 보여서 제외함
- 모든 프롬프트 끝에는 스킬의 톤 문장(`TONE`)이 자동으로 붙음

## 영상 프롬프트

완성본: [video/wifi-gut.mp4](video/wifi-gut.mp4) (68초, 1344×768)

- 모델: fal.ai `minimax/h3-max-turbo/image-to-video` (768P, 소리 포함, 프롬프트 자동 확장 끔). 스틸을 첫 화면이나 끝 화면으로 넣음
- [video/clips.json](video/clips.json): 최종 프롬프트
- [video/clips-v1.json](video/clips-v1.json): 처음 버전. 2번은 AI가 자막을 화면에 새겨서, 4번은 발음을 더 또렷하게 하려고 다시 뽑음
- [video/gen-video.mjs](video/gen-video.mjs)로 클립을 만들고 [video/build.py](video/build.py)로 제목, 자막, 마감 시계를 넣어 이어 붙임 (ffmpeg)
- 2번 클립의 첫 대사 "떴다!"는 같은 프롬프트로 뽑은 다른 테이크의 소리를 사용함
- 클립 원본(`video/clips/`)은 용량이 커서 깃에는 올리지 않음
