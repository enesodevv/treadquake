// Kalıcı ilerleme: görevler, rütbe, defter. Hepsi cihazda saklanır.
const RUT=['Er','Onbaşı','Çavuş','Üstçavuş','Başçavuş','Teğmen','Üsteğmen','Yüzbaşı','Binbaşı','Yarbay','Albay','Tuğgeneral','Tümgeneral','Korgeneral','Orgeneral','Mareşal'];
const xpFor=n=>Math.round(120*n**1.55),rankOf=x=>{let n=0;while(x>=xpFor(n+1))n++;return n},rutAd=n=>n<RUT.length?RUT[n]:'Mareşal '+(n-RUT.length+2);
// h: hazır basamaklar, sonrası büyüyerek sürer. tek: bir turda yapılmalı
const GOREV={
 m:{t:n=>`Tek turda ${n} m git`,h:[900,1500,2700,4500,7200,10800],tek:1},
 durak:{t:n=>`${n} durağa ulaş`,h:[1,3,6,10,20]},
 civ:{t:n=>`${n} cıvata topla`,h:[60,150,300,600,1200]},
 combo:{t:n=>`Art arda ${n} düşman yok et`,h:[3,4,5,7,9],tek:1},
 'Zeplin düştü':{t:n=>`${n} zeplin düşür`,h:[1,3,6,12,25]},
 'Gömüldü':{t:n=>`${n} düşmanı göm`,h:[1,3,6,12,25]},
 'Yandı':{t:n=>`${n} düşmanı yak`,h:[2,6,12,25,50]},
 'Boğuldu':{t:n=>`${n} düşmanı boğ`,h:[1,3,6,12,25]},
 'Ezildi':{t:n=>`${n} düşmanı ez`,h:[2,5,10,20,40]},
 'Uçurum':{t:n=>`${n} düşmanı aşağı düşür`,h:[2,5,10,20,40]},
 'Barut fıçısı':{t:n=>`${n} düşmanı fıçıyla patlat`,h:[1,4,8,16,30]},
 'Dost ateşi':{t:n=>`${n} düşmanı kendi mermisiyle vurdur`,h:[1,3,6,12,25]},
 hava:{t:n=>`${n} mermiyi havada vur`,h:[1,3,6,12,25]},
 rage:{t:n=>`${n} kez coşkuya gir`,h:[1,3,7,15,30]},
 zor:{t:n=>`${n} zor yolu bitir`,h:[1,3,6,12,24]},
 fus:{t:n=>`${n} birleşim yap`,h:[1,2,4,8,16]},
};
const hedefN=(k,l)=>{const h=GOREV[k].h;return l<h.length?h[l]:Math.round(h[h.length-1]*1.5**(l-h.length+1)/5)*5};
const DEFT=['İsabet','Gömüldü','Yandı','Boğuldu','Ezildi','Uçurum','Barut fıçısı','Dost ateşi','Dağa çarptı','Zeplin düştü'],BAS=[5,25,100,400,1500],ODUL=[15,40,100,250,600];
function ilerleme(store,duyur){
 const S={gor:store.get('gor',[]),lv:store.get('gorlv',{}),def:store.get('def',{}),fus:store.get('fus',[]),xp:store.get('xp',0),yil:store.get('yil',{})};
 const civ=n=>store.set('civ',store.get('civ',0)+n),kaydet=()=>{store.set('gor',S.gor);store.set('gorlv',S.lv);store.set('def',S.def);store.set('fus',S.fus);store.set('xp',S.xp);store.set('yil',S.yil)};
 const doldur=()=>{S.gor=S.gor.filter(g=>GOREV[g.k]&&!g.ok);const ilk=['Yandı','m','rage'];while(S.gor.length<3){const var_=S.gor.map(g=>g.k),bos=Object.keys(GOREV).filter(k=>!var_.includes(k)&&k!==S.son);let k=ilk.find(q=>!S.lv[q]&&!var_.includes(q)&&S.xp<60);if(!k){const en=Math.min(...bos.map(q=>S.lv[q]||0)),a=bos.filter(q=>(S.lv[q]||0)<=en+1);k=a[Math.random()*a.length|0]}const l=S.lv[k]||0;S.gor.push({k,n:hedefN(k,l),p:0,o:25+Math.min(l,12)*20})}kaydet()};doldur();
 const xpAl=n=>{const a=rankOf(S.xp);S.xp+=n;const b=rankOf(S.xp);if(b>a){civ(30+b*10);duyur('Yeni rütbe: '+rutAd(b),'#8ff0a0')}return b>a};
 return{S,doldur,kaydet,xpAl,get rank(){return rankOf(S.xp)},
  tur(){for(const g of S.gor)if(GOREV[g.k].tek&&!g.ok)g.p=0},
  say(k,n=1,en){for(const g of S.gor)if(g.k===k&&!g.ok){g.p=en?Math.max(g.p,n):g.p+n;if(g.p>=g.n){g.p=g.n;g.ok=1;S.lv[k]=(S.lv[k]||0)+1;S.son=k;civ(g.o);duyur(`Görev tamam: +${g.o} cıvata`,'#ffc23a');xpAl(40);kaydet()}}
   if(DEFT.includes(k)){const e=S.def[k]||0;S.def[k]=e+n;const i=BAS.indexOf(S.def[k]);if(i>=0){civ(ODUL[i]);duyur(`Defter: ${k} ${BAS[i]}. +${ODUL[i]} cıvata`,'#8fe6ff');kaydet()}}},
  birlesim(k){this.say('fus');if(!S.fus.includes(k)){S.fus.push(k);civ(50);duyur('Yeni birleşim: '+FUS[k].ad,'#ffc23a');kaydet()}},
  yildiz(t,m){const e=S.yil[t]||0,n=YIL.filter(q=>m>=q).length;if(n>e){S.yil[t]=n;civ((n-e)*40);duyur(`${n}. yıldız! +${(n-e)*40} cıvata`,'#ffc23a');kaydet()}}};
}
const YIL=[900,2700,5400,9000,18000];
