# 꿈 미술관: 나만의 미드저니

꿈에서 본 장면을 적으면 AI가 그려서 필름 액자처럼 전시해 주는 앱입니다. (사용 에이전트: Claude Code)

![앱 화면](screenshots/gallery.png)

## 실행

저장소 맨 위 `.env` 파일에 `FAL_KEY=내키`를 넣고 실행합니다.

```
npm install
npm start
```

`http://localhost:3006` 을 엽니다.

## 구조: 화면 → 내 서버 → AI

| 주소 | 하는 일 |
|---|---|
| `POST /api/imagine` | 프롬프트를 fal.ai Nano Banana로 보내 그림 1장을 만들고 `images/`에 저장 |
| `GET /api/gallery` | 지금까지 만든 그림 목록 |
| `GET /api/styles` | 스타일 버튼 목록 |

- `FAL_KEY`는 `server.js`만 읽습니다. (안내문의 Gemini 키 대신 수업에서 쓴 fal 키 사용)
- 그리는 동안 버튼이 잠기고, 서버도 한 번에 한 장만 만듭니다.
- 스타일 8종: 유화, 수채화, 피카소, 스케치, 나전칠기, 민화, 한지 인형, 필름 사진 (예전 버튼이던 픽셀 아트·3D 애니메이션으로 만든 그림도 갤러리에 남아 있음)

마음에 드는 그림 3장은 [prompts.md](prompts.md)에 있습니다.

## 에이전트와 나눈 대화

| | |
|---|---|
| ![이름과 스타일 버튼 변경](screenshots/chat-1.png) | 이름을 정하고 스타일 버튼을 유화·수채화·피카소·스케치로 |
| ![꿈 미술관으로 변경](screenshots/chat-2.png) | 이름을 「꿈 미술관」으로, 마음에 드는 그림 고르기 |
| ![오류 수정](screenshots/chat-3.png) | 그림이 안 만들어지는 오류를 고침 (자동 재시도) |
