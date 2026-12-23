# 바나나맛우유 가로 광고 프롬프트 기록

완성본: [banana-milk-ad.mp4](banana-milk-ad.mp4) (12초, 1344×768, 소리 포함)

## 내가 한 말

> week-5 product 폴더 참고하고
>
> banana-milk.jpg 로 가로 광고 영상 만들어 줘. 모델이 맛있게 마시는 장면이 들어가게, 3컷으로.
>
> (H3 Max Turbo 모델 사용해줘)

## 3컷 구성

1. 제품 클로즈업: 햇살 드는 테이블 위 바나나맛우유에 빨대를 꽂음
2. 모델이 빨대로 마시며 눈을 감고 맛을 즐김
3. 제품을 얼굴 옆에 들고 웃으며 "음, 맛있다!"

## 영상 프롬프트

- 모델: fal.ai `minimax/h3-max-turbo/reference-to-video` (768P, 16:9, 프롬프트 자동 확장 끔)
- 참고 이미지: `banana-milk.jpg`(제품), `model.jpg`(모델). 3컷을 한 번에 생성함
- [ad.json](ad.json): 최종 프롬프트
- [ad-v1.json](ad-v1.json): 첫 버전. 마시는 컷에서 눈을 너무 크게 떠서 표정을 고쳐 다시 뽑음
- [gen-ad.mjs](gen-ad.mjs): 생성 스크립트 (`node gen-ad.mjs`)

## 로고 엔딩 추가

완성본: [banana-milk-ad-logo.mp4](banana-milk-ad-logo.mp4) (15초)

> 마지막에 빙그레 로고+제품명이 나오면서 그래픽 오버레이 영상에 추가해줘

- 로고와 제품명은 새로 그리지 않고 `banana-milk.jpg`의 병 글자를 평평하게 펴서 따냄: [endcard/make-logo.py](endcard/make-logo.py)
- 로고가 보일 시간을 만들려고 마지막 프레임에서 미소 장면을 이어 생성함: `minimax/h3-max-turbo/image-to-video`, 프롬프트는 [endcard/tail.json](endcard/tail.json). 첫 시안은 소리 없이 입이 움직여서 시작과 끝 프레임을 같게 고정하고 다시 뽑음
- [endcard/build.py](endcard/build.py)로 영상을 잇고 로고, 제품명, 음악을 합성함 (ffmpeg)
