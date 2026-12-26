# 프롬프트 기록

「우리 집 CCTV에 찍힌 산타」를 하며 에이전트(Claude Code)에게 한 말을 모아요.

## 1. 첫 요청

> w5-1퀘스트 cctv에 찍힌 산타 폴더만들어줄것
> (퀘스트 안내문 붙여넣음)

→ `week5/q2-santa-cctv/` 폴더를 만듦

## 2. 산타 캐릭터 정하기

> ai그림인데 회색고양이 산타를 만들어줘 눈은 호박색이좋아~ (코랏, 러시안블루) 사람처럼걷지는말고 네발로 걷게해줘. 일단 산타부터 만들자

> fal ai

→ fal.ai의 Nano Banana로 `santa-cat.png` 1장을 만듦. 실제로 쓴 프롬프트는 [gen-santa.mjs](gen-santa.mjs)에 그대로 있음

## 3. 눈 색 고치기

> 눈색깔을 좀더 노랑 호박색

→ 고양이는 그대로 두고 눈 색만 노란 호박색으로 수정함. 실제로 쓴 프롬프트는 [edit-eyes.mjs](edit-eyes.mjs)에 그대로 있음

## 4. 거실 청소하기

> 거실인데 좀더 청소는해주고써줘 ㅋ
> (거실 사진 첨부)

→ 사람과 짐을 지운 거실을 두 번에 걸쳐 만듦: [clean-room.mjs](clean-room.mjs), [clean-room2.mjs](clean-room2.mjs)
→ 밤 CCTV 첫 장면 시안도 만들었지만([gen-first-frame-night.mjs](gen-first-frame-night.mjs)) 아래 요청으로 바꿈

## 5. 낮 장면, 내려다보는 각도, 새 이야기

> 우리집거실사진인데, 지금 시간대로 cctv처럼 위에서 아래로 내려다보는 각도로 만들어주고.
> 고양이가 어슬렁어슬렁 걸어가서 사진속 남자 옆에서 엉덩이를 들이밀며 궁디팡팡을 시켜서 남자가 마지못해 궁디팡팡해주다가
> 고양이가 만족했는지 이번엔 소파에 여성 배위에엇 꾺꾹이를 하다가
> 갈길가는식이좋겠어

→ 사진 속 가족 대신 가상의 남녀를 넣음
→ 1차([gen-first-frame.mjs](gen-first-frame.mjs))는 각도가 안 바뀌어서, 2차([gen-high-angle.mjs](gen-high-angle.mjs))로 천장에서 내려다보게 고침
→ CCTV 글자는 [add-cctv-text.py](add-cctv-text.py)로 넣어 `first-frame.png` 완성

## 6. 5초 영상 만들기

> ㅋㅋㅋ개웃기네 가봐

→ 첫 장면으로 궁디팡팡 영상 1개를 만듦 (fal.ai minimax/h3-max-turbo, 768P 5초, 약 280원). 실제로 쓴 프롬프트는 [gen-video.mjs](gen-video.mjs)에 그대로 있음
→ CCTV 글자는 [finish-video.mjs](finish-video.mjs)로 넣음

## 7. 귤 도둑 버전

> 귤버전도?

> 귤도듁 ㄱㄱ

→ 같은 첫 장면으로 귤 도둑 영상 `santa-cctv-tangerine.mp4`를 하나 더 만듦 (5초, 약 280원). 실제로 쓴 프롬프트는 [gen-video-tangerine.mjs](gen-video-tangerine.mjs)에 그대로 있음

## 8. 단톡방용 확대 버전

> 이건 집이라서 보내기가좀..단톡방은 좀부끄럽당

> 아니 그건 뭐 푸시하는거는상관없어

> 귤도득영상이랑 탁자만 확대해서 보여주라그럼

→ 귤 도둑 영상에서 고양이와 탁자만 확대한 `santa-cctv-zoom.mp4`를 만듦 (0원, [zoom-video.mjs](zoom-video.mjs))

## 9. 제출

> 올렸다 이제 커밋후 제출합시다

→ 대화 스크린샷과 단톡방 캡처를 `screenshots/`에 넣고 제출함
