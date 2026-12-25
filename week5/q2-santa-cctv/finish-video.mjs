// 영상에 CCTV 글자 넣기 (무료, ffmpeg 필요)
// 사용: node finish-video.mjs            → 궁디팡팡 santa-cctv.mp4
//       node finish-video.mjs tangerine  → 귤 도둑 santa-cctv-tangerine.mp4
import { execFileSync } from "node:child_process";
const [src, out] = process.argv[2] === "tangerine" ? ["_drafts/tangerine_notext_v1.mp4", "santa-cctv-tangerine.mp4"] : ["_drafts/cut1_notext_v1.mp4", "santa-cctv.mp4"];
const style = "fontfile='C\\:/Windows/Fonts/consola.ttf':fontsize=26:fontcolor=white:borderw=2:bordercolor=black:y=26";
const vf = [
  "scale=1280:-2", "crop=1280:720",
  `drawtext=${style}:x=28:text='CAM 01'`,
  `drawtext=${style}:x=w-tw-28:text='2026.12.25 13\\:14'`,
].join(",");
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", src, "-vf", vf, "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart", out], { stdio: "inherit" });
console.log("완료", out);
