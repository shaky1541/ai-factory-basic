# 프롬프트 기록

## 내가 에이전트(클로드 코드)에게 한 말

1. (2026-12-09) My ChatGPT 만들기 (내 서버 + AI API)(week3 폴더내 퀘스트 폴더 안에)
2. (2026-12-11) 퀘스트 ④ "My ChatGPT 만들기" 안내문 전체를 붙여넣음
3. (2026-12-11) OpenAI 키나 Gemini 키를 써도 된다는 수업 안내를 붙여넣음
   → 첫 버전: 무당 할매 챗봇 "옥분신당" (에이전트가 제안한 캐릭터)
4. (2026-12-12) 서버연결이안되는데 api키발급받아오면돼?
5. (2026-12-12) 오류 화면 캡처를 보냄 ("서버에 연결할 수 없어요")
   → 서버가 꺼져 있었고, localhost가 IPv6로 열리는 경우도 연결되게 고침
6. (2026-12-12) 컨셉을 바꿈:

```
1. /single-react-dev  나는 지금부터 오늘의 별자리 운세를 통해 오늘 뭘하면 좋을지 대답해주는 ai를만들거야 디자인도그렇게해줘
2. 이걸바탕으로

/single-server-specialist 내서버도 구축할예정이야. 화면에서 메시지를 보내면 서버가 AI API에 물어보고 답을 받아 오는 POST /api/chat이 있어야해.

3. 🔑 키는 서버만 알게. Gemini API 키(GEMINI_API_KEY)를 server.js에서만 읽게 해줘
4. 성격은 마치 점령술사같으면 좋겠어. 일본애니풍으로 엘프면 좋아! 말투도 그렇게반영해줘
```

   → 엘프 점성술사 리리엘의 "별빛 점성관"
7. (2026-12-12) AI를 OpenAI로 바꿈:

```
OpenAI API 키를 발급받았어.
기존 .env 파일에 OPENAI_API_KEY를 추가할 수 있도록 입력 방법을 안내해 줘.

* 기존 환경변수는 그대로 유지할 것.
* Gemini 대신 OpenAI API를 사용하도록 설정할 것.
* API 키는 서버에서만 불러올 것.
* .env 파일은 .gitignore에 등록할 것.
* API 키가 화면이나 로그에 노출되지 않도록 할 것.
```

   → OpenAI `gpt-6-luna` 모델 사용, 키 입력 스크립트(`.claude/set-openai-key.ps1`) 추가, 오류 로그에서 키 가리기

## 캐릭터 그림 프롬프트 (fal.ai nano-banana, 1장 생성)

`gen-elf.mjs`에 있는 그대로입니다. 결과: `images/liriel.png` (화면용 축소본 `images/liriel.jpg`)

```
Original anime-style character illustration, Japanese anime key visual look, clean cel shading with soft glow. A gentle young elf astrologer girl with long silver-lavender hair, long pointed elf ears, violet eyes with tiny star highlights, warm mysterious smile. She wears a deep navy hooded robe embroidered with gold constellation lines and small crescent moon earrings, holding a glowing crystal star orb. Upper-body portrait, centered, facing the viewer. Background: deep midnight indigo night sky full of tiny stars and faint golden zodiac circle. Square composition, high detail, no text, no letters, no watermark.
```

## AI에게 준 성격 설명서 (시스템 프롬프트)

`server.js`의 `persona()`에 전문이 있습니다. 오늘 날짜와 별자리로 정해지는 운세 점수(총운·사랑·일·공부·금전·건강), 행운의 색·숫자·물건이 함께 들어갑니다. 같은 날 같은 별자리는 몇 번을 물어도 같은 운세가 나옵니다.
