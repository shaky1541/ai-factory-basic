// 막장드라마 스틸 컷을 fal.ai로 만들어 images/ 폴더에 저장해요.
// 참고 사진(references/)은 실제 배우가 나오는 방송 스틸이라 모델에 넘기지 않고, 톤만 글로 옮겼어요.
// Seedream 4 / Nano Banana / FLUX Pro Ultra를 비교한 뒤, 사용자가 고른 Nano Banana 톤(tone.mjs)으로 통일했어요.
//
// 사용법:
//   node week2/quest2-2/gen-still.mjs                    (모든 장면을 한꺼번에 생성)
//   node week2/quest2-2/gen-still.mjs still-wedding      (고른 장면만 다시 생성)
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { generate, MODEL } from "./tone.mjs";

const here = dirname(fileURLToPath(import.meta.url));

const SCENES = {
  // 1. 회의실 물벼락
  "still-makjang":
    "Soft warm natural afternoon daylight through large windows, modern Seoul office meeting room with glass partitions, plants and a long wooden table covered in documents and coffee mugs. " +
    "A sharp woman in her thirties with a sleek black bob and a tailored black blazer has just thrown a full glass of water; " +
    "a clear realistic sheet of water is splashing directly into the face of a seated man in his forties in an expensive navy suit, who flinches with eyes squeezed shut, hair and face dripping wet. " +
    "On the right, a young office worker in her late twenties with a short boyish haircut, white shirt and black suit jacket, stands frozen holding papers to her chest, mouth open in shock. " +
    "A coffee cup tipping over, papers flying.",

  // 2. 재벌가 식탁의 출생의 비밀
  "still-dna":
    "Warm golden evening light from a crystal chandelier in the grand dining room of a wealthy chaebol family's mansion, long dark wood table set with elegant Korean dishes and silver chopsticks. " +
    "A stern grandmother chairwoman in her seventies in a dark hanbok-inspired silk jacket and pearl necklace slams a white envelope and a DNA test report onto the table. " +
    "Across from her, a handsome man in his thirties in a white shirt and vest has gone pale, his silver chopsticks frozen mid-air; " +
    "beside him an elegant woman in her fifties in a cream tweed suit covers her mouth with a trembling hand, a wine glass tipping over and spilling red wine across the white tablecloth.",

  // 3. 결혼식장 "이 결혼 반대합니다!"
  "still-wedding":
    "Bright soft daylight in a luxurious white wedding hall full of white flowers and a long aisle, guests in formal clothes seated on both sides. " +
    "The tall double doors at the back have just burst open; a young woman in her late twenties with long wavy hair in a simple black dress and trench coat stands in the doorway, " +
    "breathless, one hand still on the door, holding up a baby's tiny knit shoe. " +
    "In the foreground at the altar, the bride in a white gown and the groom in a black tuxedo have turned around in shock, the bride's bouquet slipping from her hands, " +
    "guests turning around with gasps.",

  // 4. 카페의 돈봉투
  "still-envelope":
    "Soft diffused daylight in an upscale quiet hotel lounge cafe with warm wood, beige armchairs and large windows. " +
    "An elegant cold mother-in-law in her sixties in a camel cashmere coat and pearl earrings slides a thick white money envelope across the marble table with two fingers, chin raised, cold smile. " +
    "Across from her, a young woman in her late twenties in a light blue shirt stares at the envelope with teary eyes, hands clenched on her knees, untouched coffee cups between them. " +
    "Classic 'take this money and leave my son' moment.",

  // 5. 빗속의 무릎 꿇기
  "still-rain":
    "Night, heavy rain, cold blue streetlights and warm golden light from the glass lobby of a tall corporate headquarters behind. " +
    "A man in his thirties in a soaked white dress shirt and loosened tie kneels on the wet pavement in the pouring rain, head bowed, rain streaming down his face. " +
    "In front of him a woman in her thirties in a black coat stands under a large black umbrella, looking down at him coolly, her face half lit by the lobby light. " +
    "Puddles reflecting the lights, raindrops frozen in the air.",

  // 6. 그 선배의 귀환 (우리 드라마 2화 예고 장면)
  "still-return":
    "Soft cool morning daylight in a modern open-plan Seoul office with rows of desks and monitors, plants and glass partitions. " +
    "The glass entrance door has just swung open; a tall confident person in their forties in a long charcoal coat and sunglasses steps in holding a coffee and a cardboard box, " +
    "a faint smug smile, silhouetted slightly by the bright corridor light behind. " +
    "In the foreground, seen from behind over the shoulder so the face is NOT visible (gender ambiguous, short dark hair, dark cardigan), an office worker in their mid-thirties at a desk with a laptop and a thick thesis draft has frozen mid-typing, a pen dropping from the hand; " +
    "behind them a coworker in a cardigan peeks over a partition with a hand over her mouth. A wall calendar shows March circled in red.",
};

const only = process.argv.slice(2);
const outDir = join(here, "images");
mkdirSync(outDir, { recursive: true });

const todo = Object.entries(SCENES).filter(([n]) => !only.length || only.includes(n));
console.log(`${todo.length}장 생성 중 (${MODEL})...`);
await Promise.all(
  todo.map(([name, scene]) =>
    generate({ prompt: scene, aspectRatio: "16:9", outPath: join(outDir, `${name}.png`) })
      .then(() => console.log(`${name} 완료 → images/${name}.png`))
      .catch((e) => console.error(`${name} ${e.message}`))
  )
);
