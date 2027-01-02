# 월급 0원 신입사원 3명 입사 (서브에이전트)

> 논문 쓰는 대학원생을 돕는 동물 직원 3명을 뽑고, 첫 출근시킨 뒤 사원증을 만들었어요.

- 주차: week5
- 만든 날: 2027-01-02
- 사용한 도구: Claude Code + 서브에이전트 3명

## 미리보기

![사원증 3장](badges.png)

## 직원 소개

| 직원 | 맡은 일 | 첫날 한 일 |
| --- | --- | --- |
| 🐰 우삭 대리 | 논문 속 원어 정리, 번역어 통일 | 원어 7개를 용어표로 정리하고 번역이 엇갈린 단어 2개 발견 |
| 🐱 하치 주임 | 독후감 초안 정리, 번호 매기기 | 메모 2개를 초안으로 정리하고 03번, 04번을 이어 붙임 |
| 🐹 치이 인턴 | 국내 논문 최신순으로 찾기 | 2024~2026년 논문 3편을 링크와 함께 정리 |

원어와 독후감은 지어낸 연습 자료로 했고, 논문 찾기만 실제로 검색했어요.

## 실행 방법

- 사원증: `badges.html`을 브라우저로 열기
- 직원 쓰기: 직원 파일 3개를 작업 폴더의 `.claude/agents/`에, `AGENTS.md`를 작업 폴더에 넣고 그 폴더를 클로드 코드로 열기

## 파일 구성

| 파일 | 설명 |
| --- | --- |
| `rabbit.md`, `cat.md`, `hamster.md` | 직원 파일. 맡은 일, 성격, 절대 하지 않을 일 |
| `AGENTS.md` | 어떤 일이 오면 누구에게 맡길지 정한 규칙 |
| `badges.html`, `badges.png` | 사원증과 캡처 |
| `PROMPTS.md` | 에이전트에게 한 말 |
| `screenshots/` | 대화와 작업 화면 캡처 |

## 스크린샷

| 순서 | 화면 |
| --- | --- |
| [01](screenshots/01-team-chat.png) | 논문 쓰는 대학원생에게 맞는 팀을 만들어 달라고 한 대화 |
| [02](screenshots/02-first-day-chat.png) | 첫 출근. 직원 셋에게 동시에 맡기는 중 |
| [03](screenshots/03-first-day-report.png) | 첫 출근 보고. 내가 결정할 것만 정리해 줌 |
| [04](screenshots/04-badge-chat.png) | 사원증을 만들어 달라고 한 대화 |
| [05](screenshots/05-badge-before.png) | 고치기 전 사원증 (토끼 대리, 냥이 주임, 햄 인턴) |
| [06](screenshots/06-persona-chat.png) | 성격과 말투를 고친 대화 |
| [07](screenshots/07-three-working.png) | **직원 3명이 동시에 일하는 화면** |
| [08](screenshots/08-chatroom-share.png) | 단톡방에 올린 화면 |

![직원 3명이 동시에 일하는 화면](screenshots/07-three-working.png)
