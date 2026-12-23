"""클립 6개에 제목·자막·마감 시계를 넣어 wifi-gut.mp4 한 편으로 잇는다. 사용법: python build.py (ffmpeg 필요)"""
import subprocess, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
T = 3.0  # 제목 화면 길이
CLIPS = ["01-ritual", "02-one-more", "03-together", "04-shout", "05-culprit", "06-router"]
SUBS = {  # 클립 안에서의 초
 "01-ritual": [(0.0,2.9,"눈을 감고 마음을 비우거라."),(3.6,6.4,"비웠어요. 용량도 비웠고요.")],
 "02-one-more": [(0.0,1.4,"떴다!"),(3.6,6.4,"선생님, 방금 그거 한 번만 더요!")],
 "03-together": [(0.9,2.2,"조금만 더 높이요!"),(2.4,4.4,"신령님도 쉬었다 하신다…"),(6.0,8.8,"하나, 둘, 셋!")],
 "04-shout": [(0.0,2.5,"액운아 물러가라!"),(2.7,4.9,"파일아 올라가라!")],
 "05-culprit": [(0.0,3.8,"제 짐인 줄 알고… 같이 싸 갔더라고요."),(4.8,8.2,"저것이 네 삼재다."),(8.8,10.3,"공유기가요?"),(10.6,12.9,"들고 있는 놈이.")],
 "06-router": [(0.5,2.2,"제출 완료!"),(8.9,11.4,"“파일이 안 열리네요. 다시 보내주세요.”"),(11.7,14.2,"…마당으로 나오거라.")],
}
CLOCK = {"01-ritual":"마감 8분 전","03-together":"마감 1분 전","05-culprit":"마감 30초 전","06-router":"마감 1초 전"}
dur = lambda f: float(subprocess.check_output(["ffprobe","-v","error","-select_streams","v","-show_entries","stream=duration","-of","csv=p=0",f]).decode().strip().strip(","))
def ts(s): return f"{int(s//3600)}:{int(s%3600//60):02}:{s%60:05.2f}"
ev, t = [f"Dialogue: 0,{ts(0.3)},{ts(T)},Title,,0,0,0,,{{\\fad(500,300)}}와이파이 굿"], T
D = [dur(f"clips/{c}.mp4") for c in CLIPS]
for c, d in zip(CLIPS, D):
    if c in CLOCK: ev.append(f"Dialogue: 0,{ts(t+.2)},{ts(t+2.8)},Clock,,0,0,0,,{{\\fad(200,300)}}{CLOCK[c]}")
    ev += [f"Dialogue: 0,{ts(t+a)},{ts(t+min(b,d))},Sub,,0,0,0,,{x}" for a, b, x in SUBS[c]]
    t += d
open("subs.ass","w",encoding="utf-8").write("""[Script Info]
ScriptType: v4.00+
PlayResX: 1344
PlayResY: 768

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Malgun Gothic,40,&H00FFFFFF,&H00FFFFFF,&H00101010,&H80000000,1,0,0,0,100,100,0,0,1,2.5,1,2,60,60,44,1
Style: Clock,Malgun Gothic,30,&H00FFFFFF,&H00FFFFFF,&H002020B0,&H00000000,1,0,0,0,100,100,1,0,3,8,0,9,40,40,40,1
Style: Title,Batang,120,&H00F0F4FF,&H00FFFFFF,&H002020B0,&H00000000,1,0,0,0,100,100,14,0,1,2,0,5,40,40,40,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + "\n".join(ev) + "\n")
cmd = ["ffmpeg","-v","error","-y","-loop","1","-framerate","24","-t",str(T),"-i","../images/still-0-opening.png"]
for c in CLIPS: cmd += ["-i", f"clips/{c}.mp4"]
cmd += ["-i","clips/_drafts/02-one-more_old3.mp4"]
N = "aresample=48000,aformat=channel_layouts=stereo"
f = [f"[0:v]scale=1344:768,eq=brightness=-0.22:saturation=0.6,setsar=1,fps=24,format=yuv420p,fade=in:0:12[v0]",
     # 제목 뒤에 깔리는 모닥불 소리: 1번 클립의 대사 없는 구간
     f"[1:a]atrim=6.6:8.4,asetpts=PTS-STARTPTS,{N},aloop=-1:size=86400,atrim=0:{T},afade=in:0:d=0.8[a0]"]
for i, (c, d) in enumerate(zip(CLIPS, D), 1):
    fade = f",fade=out:st={d-0.9}:d=0.9" if i == len(CLIPS) else ""
    f.append(f"[{i}:v]scale=1344:768,setsar=1,fps=24,format=yuv420p{fade}[v{i}]")
    if c == "02-one-more":  # 첫 대사 "떴다!"는 다른 테이크의 소리를 사용
        f += [f"[7:a]{N},atrim=0:2.2[x]", f"[{i}:a]{N},atrim=2.0,asetpts=PTS-STARTPTS[y]", f"[x][y]acrossfade=d=0.2,apad,atrim=0:{d}[a{i}]"]
    else:
        af = f",afade=out:st={d-0.9}:d=0.9" if i == len(CLIPS) else ""
        f.append(f"[{i}:a]{N},apad,atrim=0:{d}{af}[a{i}]")
n = len(CLIPS)+1
f.append("".join(f"[v{i}][a{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=1[v][a]")
f.append("[v]ass=subs.ass[vo];[a]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[ao]")
cmd += ["-filter_complex",";".join(f),"-map","[vo]","-map","[ao]","-c:v","libx264","-crf","19","-preset","medium","-pix_fmt","yuv420p","-c:a","aac","-b:a","192k","-movflags","+faststart","wifi-gut.mp4"]
subprocess.check_call(cmd); print("완료", round(t,1), "초")
