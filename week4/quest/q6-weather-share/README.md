# 오늘 뭐 입지? 우리 동네 날씨

> 햄스터, 토끼, 고양이가 지금 날씨에 맞는 옷을 내 옷장에서 골라 주는 날씨앱

- 주차: week4
- 만든 날: 2026-12-20
- 사용한 도구: Claude Code, Vercel, OpenWeather, Open-Meteo, fal.ai nano-banana (캐릭터 그림)
- **배포 주소: https://hamtonyang-weather.vercel.app**

<img src="images/sunny.jpg" width="220"> <img src="images/rain.jpg" width="220"> <img src="images/snow.jpg" width="220">

## 주요 기능

- **햄스터**: [내옷장.md](내옷장.md)를 읽고 지금 기온에 맞는 내 옷을 추천. 두 옷 사이의 기온이면 겹쳐 입으라고 말해요
- **토끼**: 12시간 안에 비나 눈 소식이 있으면 우산을 챙기라고 알려 줘요
- **고양이**: 내일 아침 9시 출근길 기온과 옷을 미리 알려 줘요
- 날씨에 따라 그림이 바뀌고, 비나 눈이 오면 화면에도 내려요
- 동네 13곳과 내 위치, 「단톡방에 돌리기」 버튼 (보고 있던 동네로 바로 열리는 링크)
- 다른 날씨 구경하기: 주소 뒤에 `?preview=rain` 또는 `?preview=snow`

## API 키 숨기기

날씨 키는 서버(`server.js`)만 환경변수 `OPENWEATHER_API_KEY`로 읽고, 화면은 `/api/weather`에 결과만 부탁해요. 공개되는 것은 `index.html`과 `images/`뿐이에요.

## 실행 방법

1. 저장소 맨 위 `.env`에 `OPENWEATHER_API_KEY=…` 넣기
2. `npm install` 후 `node server.js` → http://localhost:3009
3. 배포: `node deploy.mjs` (Vercel 로그인 필요)

## 휴대폰으로 연 화면

<img src="screenshots/스크린샷 2026-12-20 161934.png" width="280" alt="휴대폰으로 연 날씨앱 화면">

## 에이전트와의 대화

동네, 옷장, 캐릭터를 정하고 그림 3장과 앱을 만드는 대화예요.

![동네와 옷장, 캐릭터를 정하는 대화](<screenshots/스크린샷 2026-12-20 161804.png>)

에이전트에게 한 말은 [PROMPTS.md](PROMPTS.md)에 있어요.
