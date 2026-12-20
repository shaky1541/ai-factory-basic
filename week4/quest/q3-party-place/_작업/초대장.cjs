// 배경 위에 글자를 코드로 얹어요. 사용: node 초대장.cjs "첫째 줄" "둘째 줄" "날짜 줄" "장소 줄" 저장파일
const fs=require("node:fs"),path=require("node:path");
let pw; try { pw=require("playwright"); } catch { pw=require(path.join(process.env.APPDATA,"npm/node_modules/playwright")); }
const [a,b,d,w,out]=process.argv.slice(2),dir=path.join(__dirname,"..");
const img="data:image/png;base64,"+fs.readFileSync(path.join(dir,"초대장_배경.png")).toString("base64");
(async()=>{const br=await pw.chromium.launch();const p=await br.newPage({viewport:{width:864,height:1574}});
await p.setContent(`<style>*{box-sizing:border-box;margin:0}body{width:864px;height:1574px;position:relative;font-family:"Malgun Gothic",sans-serif;color:#fff;text-align:center;word-break:keep-all}
#b{position:absolute;left:0;top:390px;width:864px}header{position:absolute;inset:0 0 auto;height:390px;display:flex;flex-direction:column;justify-content:center;gap:20px}
h1{font-size:76px;line-height:1.18;letter-spacing:-.04em;font-weight:800;white-space:nowrap}p{font-size:34px;line-height:1.4;font-weight:700;color:#ffe3a6}
i{position:absolute;border-radius:50%;background:#fff;opacity:.75}</style><img id="b" src="${img}"><div id="s"></div><header><h1></h1><p></p></header>`);
const info=await p.evaluate(async([a,b,d,w])=>{const im=document.querySelector("#b");await im.decode();const c=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext("2d");x.drawImage(im,0,0);const q=x.getImageData(4,4,1,1).data;document.body.style.background=`rgb(${q[0]},${q[1]},${q[2]})`;
const set=(e,l)=>l.forEach((t,i)=>{if(i)e.append(document.createElement("br"));e.append(t)});set(document.querySelector("h1"),[a,b]);set(document.querySelector("p"),[d,w]);
[[60,70,9],[790,60,10],[800,352,6],[40,220,6],[825,210,8],[250,28,6],[600,24,7]].forEach(([l,t,s])=>{const i=document.createElement("i");i.style.cssText=`left:${l}px;top:${t}px;width:${s}px;height:${s}px`;document.querySelector("#s").append(i)});
return [im.naturalWidth,im.naturalHeight,document.querySelector("h1").scrollWidth]},[a,b,d,w]);
await p.screenshot({path:path.join(dir,out)});console.log(out,info);await br.close();})();
