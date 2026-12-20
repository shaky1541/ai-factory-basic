// 카카오맵 검색 응답의 좌표와 도보 길찾기로 역→가게, 가게→2차 거리를 재요. 결과: 거리.json
const fs=require("node:fs"),path=require("node:path");
let pw; try { pw=require("playwright"); } catch { pw=require(path.join(process.env.APPDATA,"npm/node_modules/playwright")); }
const shops=["츄라우미 상암점","피제리아 스너그","연화주점 상암","파스타공작소 상암","전설의우대갈비 상암직영점","갓잇 상암점"];
const pubs=["역전할머니맥주 서울상암점","이이제이 상암동","부엉이산장 상암점","생활맥주 상암점","인생PUB 상암점","소세지하우스 상암점","부어스트갱"];
const names=["디지털미디어시티역 9번출구","디지털미디어시티역 8번출구",...shops,...pubs];
(async()=>{const b=await pw.chromium.launch({headless:true});const xy={};
const pool=async(items,fn)=>{const q=[...items];await Promise.all([0,1,2,3,4].map(async()=>{const p=await b.newPage({locale:"ko-KR",viewport:{width:1280,height:900}});for(let x;(x=q.shift());)await fn(p,x).catch(e=>console.log(x,"실패",e.message.slice(0,100)));}));};
await pool(names,async(p,n)=>{let hit;const on=async r=>{if(!/mapsearch/.test(r.url()))return;try{const t=await r.text();const j=JSON.parse(t.slice(t.indexOf("{"),t.lastIndexOf("}")+1));if(j.place?.length&&!hit)hit=j.place[0];}catch{}};p.on("response",on);
for(let k=0;k<2&&!hit;k++){await p.goto("about:blank");await p.goto("https://map.kakao.com/?q="+encodeURIComponent(n),{waitUntil:"domcontentloaded"});for(let i=0;i<16&&!hit;i++)await p.waitForTimeout(400);}
p.off("response",on);if(!hit)throw new Error("검색 결과 없음");xy[n]={name:hit.name,id:hit.confirmid,x:+hit.x,y:+hit.y,addr:hit.new_address};});
console.log(xy);
const d=(a,b)=>Math.round(Math.hypot(a.x-b.x,a.y-b.y)/2.5);
const st=xy[names[0]]||xy[names[1]],out={};
await pool(shops,async(p,n)=>{const s=xy[n];out[n]={id:s.id,역직선m:d(st,s),pubs:pubs.filter(k=>xy[k]).map(k=>[xy[k].name,d(s,xy[k])]).sort((a,b)=>a[1]-b[1]).slice(0,3)};
await p.goto("about:blank");await p.goto(`https://map.kakao.com/?map_type=TYPE_MAP&target=walk&rt=${st.x},${st.y},${s.x},${s.y}&rt1=${encodeURIComponent(st.name)}&rt2=${encodeURIComponent(s.name)}`,{waitUntil:"domcontentloaded"});await p.waitForTimeout(4000);
const t=await p.evaluate(()=>document.body.innerText);out[n].walk=(t.match(/[^\n]*\d+\s*분[\s\S]{0,80}/g)||[]).slice(0,3).map(s=>s.replace(/\s+/g," "));});
fs.writeFileSync(path.join(__dirname,"거리.json"),JSON.stringify({xy,out},null,1));console.log(JSON.stringify(out,null,1));await b.close();})();
