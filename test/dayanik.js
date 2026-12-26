// Uzun motor testi: değişmezler, takılma, boş sandık, dizi büyümesi, tank ve yol istatistiği
const E=require('../src/engine.js');const[,,s0,sn,rank]=process.argv.map(Number);const t0=Date.now(),B={},note=(k,o)=>{(B[k]??={n:0,ex:[]}).n++;if(B[k].ex.length<3)B[k].ex.push(o)};
const ist={},yol={};let runs=0,sim=0,mxE=0,mxS=0,mxD=0,mxC=0,slow=0,steps=0;
for(let g=0;Date.now()-t0<sn*1000;g++){const seed=s0+g,r=E.rng(seed^4242),tank=E.TANKS[g%E.TANKS.length];let W=new E.World(seed,tank,{rank}),wait=0,ox=W.p.x,ot=0,rl=0,T=0,kh=W.p.hp;runs++;
 while(!W.dead&&T<600&&Date.now()-t0<sn*1000){
  if(W.arrived){const o=W.routes()[r()*2|0];(yol[W.modk||'ilk']??={g:0,o:0}).g++;const n=W.next2(o);W=new E.World(W.seed,W.tank,{...JSON.parse(JSON.stringify(n)),rank});ox=W.p.x;ot=0}
  const a=process.hrtime.bigint();W.step(1/60);const ms=Number(process.hrtime.bigint()-a)/1e6;if(ms>30)slow++;steps++;T+=1/60;sim+=1/60;const p=W.p,id=`tohum ${seed} ${tank.id} k${W.k} ${W.modk} x${p.x|0} t${T|0}`;
  if(![p.x,p.y,p.vy,p.a,p.hp,W.storm,W.got,W.rage].every(Number.isFinite)){note('NaN',id);break}
  if(W.arrived)continue;
  if(p.y<-5)note('gökte',id);if(p.y>205)note('dipte',id);
  mxE=Math.max(mxE,W.ents.length);mxS=Math.max(mxS,W.shots.length);mxD=Math.max(mxD,W.deb.length);mxC=Math.max(mxC,W.coins.length);
  if(W.offer){if(!W.offer.length){note('BOŞ SANDIK',id);W.offer=null}else{if(new Set(W.offer).size<W.offer.length)note('aynı kart',id+W.offer);if(W.offer.length<3)note('3ten az kart',id+' '+W.offer);W.take(W.offer[r()*W.offer.length|0])}}
  if((ot+=1/60)>12){if(p.x-ox<40)note('takılma',id+` ilerleme ${(p.x-ox).toFixed(1)} blok ${p.block} y ${p.y|0} taban ${W.base[(p.x|0)&1023]}`);ox=p.x;ot=0}
  if(T>8&&p.x-W.storm<2)note('fırtına dibinde',id);
  for(const e of W.ents)if(e.type!=='ucak'&&e.type!=='boss'&&!e.gor&&e.x-p.x<150){e.gor=1;let s=0;for(let k=2;k<8;k++)if(W.solid(e.x,e.y-k))s++;if(s>4)note('kayaya gömülü doğan '+e.type,id+` e.x ${e.x|0}`);if(e.y>200)note('dibe düşen '+e.type,id)}
  if(p.air===0&&p.left>0){const th=W.shots.some(s=>!s.me&&s.x-p.x<26&&s.x>p.x-4&&s.y>p.y-34&&s.vy>0)||W.ents.some(e=>e.type==='bomba'&&e.x-p.x<24&&e.x>p.x)||[9,12,15].some(q=>[1,3,5].some(k=>W.get(p.x+q|0,p.y+k|0)===4));if(th&&r()<.12)W.jump()}
  if(p.load<=0&&(wait-=1/60)<=0){let tx,ty;for(let q=9;q<46;q+=3)if(W.get(p.x+q|0,p.y-6|0)===1){tx=p.x+q+3;ty=p.y-7;break}const e=W.ents.filter(e=>e.x>p.x+14&&e.x<p.x+120&&e.type!=='ucak').sort((a,b)=>a.x-b.x)[0];if(e&&!(tx&&(p.block||e.x-p.x>70))){tx=e.x;ty=e.y-4}if(tx){const dx=tx-p.x,TT=dx<30?.35:.6+dx/120;W.fire((dx+(r()-.5)*14)/TT,(ty-(p.y-7)+(r()-.5)*7)/TT-35*TT);wait=.35+r()*.8}}
 }
 const I=ist[tank.id]??=[];I.push(W.p.x|0);if(W.dead){(yol[W.modk||'ilk']??={g:0,o:0}).o++;(yol['ölüm: '+W.dead]??={g:0,o:0}).o++}}
for(const k in ist)ist[k].sort((a,b)=>a-b);console.log(JSON.stringify({s0,runs,simDk:+(sim/60).toFixed(1),mxE,mxS,mxD,mxC,'30ms üstü':slow+'/'+steps}));console.log('HATALAR',JSON.stringify(B,null,1));console.log('tank',JSON.stringify(ist));console.log('yol',JSON.stringify(yol));
