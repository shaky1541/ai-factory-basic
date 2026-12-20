// 거리.json 의 좌표로 카카오맵 도보 길찾기(최단거리)를 읽어 도보.json 에 저장해요.
const fs=require("node:fs"),path=require("node:path");
let pw; try { pw=require("playwright"); } catch { pw=require(path.join(process.env.APPDATA,"npm/node_modules/playwright")); }
const {xy}=JSON.parse(fs.readFileSync(path.join(__dirname,"거리.json"),"utf8"));const S="디지털미디어시티역 9번출구";
const jobs=[[S,"츄라우미 상암점"],[S,"피제리아 스너그"],[S,"연화주점 상암"],[S,"전설의우대갈비 상암직영점"],[S,"갓잇 상암점"],["츄라우미 상암점","소세지하우스 상암점"],["츄라우미 상암점","생활맥주 상암점"],["피제리아 스너그","부어스트갱"],["연화주점 상암","역전할머니맥주 서울상암점"],["연화주점 상암","부엉이산장 상암점"],["전설의우대갈비 상암직영점","생활맥주 상암점"],["갓잇 상암점","생활맥주 상암점"]];
(async()=>{const b=await pw.chromium.launch({headless:true});const out=[],q=[...jobs];
await Promise.all([0,1,2,3].map(async()=>{for(let j;(j=q.shift());){const [a,c]=j.map(k=>xy[k]);let m;
for(let k=0;k<2&&!m;k++){const p=await b.newPage({locale:"ko-KR",viewport:{width:1280,height:900}});
await p.goto(`https://map.kakao.com/?map_type=TYPE_MAP&target=walk&rt=${a.x},${a.y},${c.x},${c.y}&rt1=${encodeURIComponent(a.name)}&rt2=${encodeURIComponent(c.name)}`,{waitUntil:"domcontentloaded"}).catch(()=>{});
for(let i=0;i<14&&!m;i++){await p.waitForTimeout(500);m=(await p.evaluate(()=>document.body.innerText)).replace(/\s+/g," ").match(/최단거리 ((?:\d+시간 ?)?\d+분) ?([\d.]+k?m)/);}await p.close();}
out.push({from:a.name,to:c.name,time:m?.[1]||null,dist:m?.[2]||null});console.log(a.name,"→",c.name,m?.[1],m?.[2]);}}));
fs.writeFileSync(path.join(__dirname,"도보.json"),JSON.stringify(out,null,1));await b.close();})();
