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
