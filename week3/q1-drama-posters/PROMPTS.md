# 프롬프트 기록

드라마 「삼재(三災), 그리고 돌아오는 그 선배」 포스터를 만들며 쓴 프롬프트예요. (에이전트: Claude Code)

## 1. 내가 에이전트에게 한 말

> 이게 첫번째 과제거든? 혼자서 다만들지말고 하나씩 나랑 해보자고 너가 폴더도 미리 다 만들지는마 이제 뭘해볼까

→ 과제 순서를 나누고 바탕 홈페이지부터 정하기로 함

> 음 그러면 이거 레퍼런스 바꾸고 시작해도될까? 수업에서 가져온 굿파트너랑 너무 비슷한느낌이라서..!

→ 분위기 세 가지를 제안받음

> 내가원하는 레퍼런스는 위에 넣어놨어 곡성이야. 천우희를 주인공으로해주고
> 싫은 선배는 곡성 악마 할아버지. 그리고 무당에게 찾아가서 삼재라고 듣는다.
> 동료는 레퍼런스에 있는 남자배우로 해주고!
> 이걸 토대로 그럼  quest2-2에 있는 넷플릭스 느낌의 홈페이지를 교체해줘!

→ 홈페이지를 산골 오컬트 미스터리로 교체. 실제 배우 얼굴 대신 가상 인물로 만듦

> 좋아 좋았어 이대로할게

→ 메인 포스터와 카피 확정

> 잠시만 나는 프롬프트를 남겨야하거든 그것도 알아놔줘야돼!

→ 이 문서를 남기기로 함

> week2/q4-drama-site/를 week3/q1-drama-posters/로 복사해서 시작할게.
> 포스터 4가지(영화 포스터, 무빙 포스터, 인터랙티브 포스터, 3D 포스터) 중 3가지 이상을 만들어야하니까 내가고를 수있게 6개 정도 만들어줘. (fal써도좋아)
> 모든 포스터에 드라마 제목과 카피(포스터에 들어가는 한 줄 문구)가 있어야해.

→ 포스터 후보 6개 제작 ([고르기 페이지](pick.html))

> 1, 3, 5, 6번으로

→ 네 종류를 하나씩 골라 홈페이지 포스터 갤러리에 걸고, 1번을 첫 화면에 크게 배치

> 돌아오는 선배는 연령대를 40대로 조금만 더젊게 부탁해 지금 사람은좋아
>
> 포스터에 들어간 삼재 글꼴에 핏방울이 튄듯한 이팩트 넣어줘

→ 같은 얼굴을 유지하며 선배를 40대로 바꾸고 무빙 포스터를 다시 생성. 제목에 피가 튀고 흘러내리는 효과를 추가

> 이대로 좋아

→ 디자인 확정

## 2. AI에 넣은 프롬프트

그림은 fal.ai **Nano Banana**(`fal-ai/nano-banana/edit`, 2:3), 영상은 **Kling 2.5 Turbo Pro**(이미지 → 영상, 5초)로 만들었어요. 영어 프롬프트는 에이전트가 썼고, 제목과 카피는 그림에 넣지 않고 HTML 글자로 얹었어요.

### 1번. 영화 포스터 「숲길의 두 사람」
부적이 매달린 어두운 숲길, 논문을 안은 주인공 뒤로 그 선배가 서 있는 장면.

```text
Keep the faces and clothing of the people in the reference images identical. Vertical film poster photograph. In a dark wet mountain forest at dusk, a fictional Korean woman of 35, office worker and graduate student, dark hair in a loose low tie with stray wet strands, oval face, small scar through one eyebrow, wary stubborn eyes, oversized dark olive field jacket over a white shirt stands small but clear in the centre of a muddy path, facing the camera, gripping a thick clipped stack of thesis paper. Behind her, between the black tree trunks, far back, the still silhouette of a stocky old man holding a cardboard office box. Blank plain yellow paper talismans tied with red thread hang from branches above. The bottom third is dark empty mud and mist, left quiet for a title. Photographic production still from a Korean rural occult mystery film. Overcast wet mountain-village atmosphere, damp moss green and ink black, muddy brown, faded cloth; vermilion red is the only strong accent. Natural available light, deep but readable shadows, fine film grain, slow dread, dry deadpan humour underneath. Realistic skin texture, hardly any makeup. All people are original fictional characters, not resembling any real actor or celebrity. No text, letters, numbers, logos or watermark.
```

### 2번. 영화 포스터 「손가락 셋」
붉은 실을 감은 손가락 세 개를 내미는 무당.

```text
Vertical film poster. Extreme close, the shaman from the reference image thrusts his hand toward the camera holding up exactly three fingers (index, middle, ring), each finger tied with a thin vermilion red thread whose loose ends trail down out of frame. The hand is sharp and large in the upper centre; his solemn face is softly out of focus behind it, lit by candles from below, rainbow saekdong sleeve. The bottom third falls into near black, empty for a title. Photographic production still from a Korean rural occult mystery film. Damp moss green and ink black, muddy brown; vermilion red is the only strong accent. Deep but readable shadows, fine film grain, slow dread, dry deadpan humour underneath. Realistic skin texture. All people are original fictional characters, not resembling any real actor. The picture fills the whole vertical frame, no borders or black bars. No text, letters, numbers, logos or watermark.
```

### 3번. 무빙 포스터 「다가온다」
1번 그림을 첫 장면으로 넣어, 비가 내리고 그 선배가 다가오는 영상으로 만듦.

```text
Static locked camera. Rain falls through the dark forest, mist drifts, the yellow paper talismans swing on their red threads. The woman stands still, breathing, then her eyes shift sideways as she senses something. Far behind her, the old man carrying the box slowly walks toward her. Quiet dread, no cuts, no camera movement, no text.
```

### 4번. 인터랙티브 포스터 「촛불」
배경 그림. 촛불 효과는 에이전트가 HTML로 만듦.

```text
Vertical picture of a dense Korean mountain forest on a misty night, black crooked tree trunks from edge to edge, ferns and wet leaves on the ground. The old man from the reference image, holding his cardboard office box, stands half hidden behind a trunk in the middle distance on the right side at mid-height, staring straight at the camera. He is the only person. Moonlit and evenly readable everywhere so every part of the picture has detail. The bottom quarter is dark wet leaves. Photographic production still from a Korean rural occult mystery film. Damp moss green and ink black, muddy brown; vermilion red is the only strong accent. Deep but readable shadows, fine film grain, slow dread, dry deadpan humour underneath. Realistic skin texture. All people are original fictional characters, not resembling any real actor. The picture fills the whole vertical frame, no borders or black bars. No text, letters, numbers, logos or watermark.
```

### 5번. 인터랙티브 포스터 「거절해도」
액정이 깨진 뒤 나타나는 그림. 전화 화면과 깨지는 효과는 에이전트가 HTML로 만듦.

```text
Vertical picture. The old man from the reference image sits very upright in somebody else's office chair at a messy desk in a dark modern Korean office at night, lit only by the monitor glow from below, hands folded on the desk beside his cardboard box, dripping rain water, looking straight at the camera with an unnervingly polite little smile. Frontal symmetrical framing. The bottom third is the dark desk front, empty. Photographic production still from a Korean rural occult mystery film. Damp moss green and ink black, muddy brown; vermilion red is the only strong accent. Deep but readable shadows, fine film grain, slow dread, dry deadpan humour underneath. Realistic skin texture. All people are original fictional characters, not resembling any real actor. The picture fills the whole vertical frame, no borders or black bars. No text, letters, numbers, logos or watermark.
```

### 6번. 3D 포스터 「부적」
그림 생성 없이 에이전트가 Three.js 코드로 만듦.

## 3. 고치면서 넣은 프롬프트

### 그 선배를 40대로
원본에서 선배 부분만 잘라 고친 뒤 얼굴만 다시 붙임 (Nano Banana).

```text
Edit this photo: make the older man look about 20 years younger while clearly staying the same person, a man of about 45: same square jaw, bushy eyebrows, calm unnerving stare and build, but short black hair with only a little grey at the temples and much smoother skin with light lines. Same clothes, pose, head size and position. Keep everything else in the picture exactly identical. Photographic, no text.
```

### 무빙 포스터 다시 만들기
젊어진 선배가 있는 1번 그림으로 영상을 다시 생성 (Kling 2.5 Turbo Pro).

```text
Static locked camera. Rain falls through the dark forest, mist drifts, the yellow paper talismans swing on their red threads. The woman stands still, breathing, then her eyes shift sideways as she senses something. Far behind her, the black-haired man in his forties carrying the box slowly walks toward her. Quiet dread, no cuts, no camera movement, no text.
```

### 제목의 핏방울
그림 생성 없이 에이전트가 코드([gen-blood.py](gen-blood.py))로 그림.
