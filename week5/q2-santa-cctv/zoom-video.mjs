// 단톡방용: 귤 도둑 영상에서 고양이와 탁자만 확대하기 (무료, ffmpeg 필요). 사용: node zoom-video.mjs
import { execFileSync } from "node:child_process";
const style = "fontfile='C\\:/Windows/Fonts/consola.ttf':fontsize=26:fontcolor=white:borderw=2:bordercolor=black:y=26";
const vf = [
  "crop=504:284:426:300", "scale=1280:720:flags=lanczos", "unsharp=5:5:0.6",
  `drawtext=${style}:x=28:text='CAM 01 ZOOM'`,
  `drawtext=${style}:x=w-tw-28:text='2026.12.25 13\\:14'`,
].join(",");
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", "_drafts/tangerine_notext_v1.mp4", "-vf", vf, "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart", "santa-cctv-zoom.mp4"], { stdio: "inherit" });
console.log("완료 santa-cctv-zoom.mp4");
