const o=require('./카카오원본.json');const ids=process.argv.slice(2);
for(const id of ids.length?ids:Object.keys(o)){const r=o[id];if(!r)continue;const L=r.home.split('\n').map(s=>s.trim()).filter(Boolean);
const g=k=>L[L.indexOf(k)+1];
const inf=(r.info||'').split('상세 정보')[1]?.split(/kanana|기본 정보/)[0].replace(/\s*\n\s*/g,' ')||'없음';
const m=(r.menu||'').split('메뉴 목록')[1]?.split('메뉴 수정 제안')[0].split('\n').map(s=>s.trim()).filter(s=>s&&s!=='AI 추천');const menu=[];m?.forEach((s,i)=>{if(/원$/.test(s)&&/\d/.test(s))menu.push(m[i-1]+' '+s)});
const rv=(r.review||'').split('후기 목록')[1]||'';const rs=[...rv.matchAll(/\n별점\n([\d.]+)\n(\d{4}\.\d\d\.\d\d)\.\n([\s\S]*?)(?=좋아요 개수)/g)].map(x=>x[1]+' '+x[2]+' '+x[3].replace(/\s+/g,' ').replace(/사진 목록.*|결제인증.*/,'').trim().slice(0,130));
console.log('\n## '+id,g('장소명'),'|',g('장소 카테고리'),'| 별점',g('별점'),'후기',g('후기'),'|',(r.home.match(/[^\n]*(까지|영업 전|휴무|브레이크)[^\n]*/)||[''])[0],'|',(r.home.match(/[^\n]*주차[^\n]*/)||[''])[0]);
console.log('정보:',inf,'\n메뉴:',menu.slice(0,9).join(' / '),'\n요약:',(r.home.split('리뷰요약')[1]||'').slice(0,130).replace(/\n/g,' '));rs.slice(0,9).forEach(x=>console.log(' -',x));}
