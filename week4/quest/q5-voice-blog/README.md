# 말로 쓰는 블로그: 이 날씨에 꽃이라고?

휴대폰에 2분 29초 동안 말한 이야기를 AI로 받아쓰고, 블로그 글로 다듬어 네이버 블로그에 올렸습니다.

**발행한 글: https://blog.naver.com/pastayeye/224523949895**

은행나무 아래에서 꽃인 줄 알고 다가갔다가 붉은 이파리를 만난 이야기입니다.

![대표 그림](cover.png)

## 제출물
1. 블로그 글: [blog.md](blog.md)
2. 대표 그림: [cover.png](cover.png)
3. 네이버 임시저장 화면: [screenshots/naver-draft-saved.png](screenshots/naver-draft-saved.png)
4. 에이전트와의 대화 화면: [screenshots/agent-chat.png](screenshots/agent-chat.png)
5. 에이전트에게 한 말: [PROMPTS.md](PROMPTS.md)

## 만든 순서
1. **받아쓰기**: `node transcribe.mjs voice.m4a` (OpenAI `gpt-transcribe`)
2. **글 다듬기**: 말투와 표현은 살리고 소제목 3개, 사진 자리 2곳, 한 줄 정리를 넣음
3. **에피소드 더하기**: 에이전트와 대화하며 기말고사 만점 이야기를 추가함
4. **대표 그림**: Nano Banana로 1장 생성 (프롬프트는 `cover.json`)
5. **네이버 입력**: Playwright로 입력하고 임시저장까지만 함 (로그인과 발행은 직접)

녹음 파일, 받아쓴 원문, 원본 사진은 개인 이야기가 들어 있어 올리지 않았습니다.
