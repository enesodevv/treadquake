// Durak geçişi: yalnızca komşu bölge, zeminde kopukluk yok, eski parça aynen duruyor, renk geçişi kademeli
const E=require('../src/engine.js'),K={0:[1,2],1:[0,3],3:[1,2],2:[3,0]};let n=0,kopuk=0,fark=0,komsu=0,mxAd=0,gorus=1e9;const t0=Date.now(),ist=[0,0,0,0];
for(let g=0;g<60&&Date.now()-t0<30000;g++){let W=new E.World(300+g,E.TANKS[g%8],{});for(let k=0;k<4;k++){let i=0;while(!W.arrived&&i++<8000){W.dead=null;W.p.hp=W.p.max;W.storm=W.X0-200;if(W.p.load<=0&&i%90===0)W.fire(70,-20);W.step(1/60);if(W.offer)W.take(W.offer[0])}if(!W.arrived)break;
const r=W.routes();for(const o of r)if(!K[W.bio].includes(o.bio))komsu++;if(r[0].bio===r[1].bio)komsu++;const N=new E.World(W.seed,W.tank,{...W.next2(r[(g+k)%2]),eski:W}),yz=(w,x)=>{let y=40;while(!w.solid(x,y))y++;return y};n++;ist[N.bio]++;
for(let x=N.X0-60;x<N.g0;x++)for(let y=0;y<E.H;y++)if(N.get(x,y)!==W.get(x,y))fark++;const d=Math.abs(yz(N,N.g0-1)-yz(N,N.g0));mxAd=Math.max(mxAd,d);if(d>3)kopuk++;gorus=Math.min(gorus,N.g0-N.p.x);if(N.p.y!==W.p.y||N.p.x!==W.p.x)fark++;
const t=[0,.25,.5,.75,1].map(q=>{let a=0;const x=N.g0+q*190|0;for(let y=140;y<200;y++)a+=N.biome(x,y)===N.bio;return a/60});if(g===0)console.log('geçiş oranı',t.map(v=>v.toFixed(2)).join(' '));W=N}}
console.log({gecis:n,kopuk,enBuyukBasamak:mxAd,fark,ileriAyni:gorus,komsuHatasi:komsu,bolge:ist,sn:(Date.now()-t0)/1000|0});
