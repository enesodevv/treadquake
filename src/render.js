// Son Tank çizimi: hücre verisi + ışık ızgarası + sprite katmanı -> WebGL2 -> parlama -> ekran
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const GC={dirt:'#8a5440',rock:'#6b5878',sand:'#e8b968',water:'#2f9cc4',lava:'#ff7a18',wood:'#b0703c',fire:'#ffb030',smoke:'#5a4d68',grass:'#6cb04a',tnt:'#dc3a2e',bed:'#2c1f3c',snow:'#eef3ff',ice:'#86b4e6',basalt:'#54445a',ash:'#85727c',steam:'#dfe6f4',red:'#c4603a',dune:'#f4c074'};
const PAL=[];for(const k in P)for(let i=0;i<4;i++)PAL[P[k]+i]=hex(GC[k]).map(v=>Math.min(255,v*[.93,1,1.06,.98][i]));
// gök üstü, orta, ufuk, uzak dağ, yakın dağ, güneş
const SKY=[['#2a2566','#b0487c','#ffb070','#96507e','#472a5c','#fff0c0'],['#1d6fa0','#74c4c0','#ffe6a8','#dc8f66','#8f4636','#fffdf0'],['#141d4c','#3d6cb4','#c4e4f6','#86a4d4','#3c5690','#ffffff'],['#140a20','#6a1634','#f05028','#5a2036','#200e1e','#ffc860']
,['#080c2c','#1c2c62','#4a4a92','#2c2a5a','#181a3c','#e8f0ff'],['#0c1230','#3a2c6a','#a8587c','#5c3a60','#34203f','#fff0d8'],['#04121f','#0f4a5c','#4ad0a4','#2c5c84','#163450','#e8fff4'],['#0a0614','#2c1040','#b02c6c','#40163c','#180a1c','#ffb0d0']].map(s=>s.map(hex));
const VS=`#version 300 es
in vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const FS=`#version 300 es
precision highp float;precision highp int;
uniform sampler2D uT,uP,uL,uS;uniform vec2 uR,uCam,uOrg,uLO,uLS,uSun;uniform float uTime,uHor,uStorm,uF;uniform int uB,uB1;uniform vec3 uK[6];uniform float uRage;out vec4 o;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15;}
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}float bay(vec2 p){return b2(p*.5)*.25+b2(p)+.03;}
vec2 tx(ivec2 c){ivec2 q=c-ivec2(uOrg),s=textureSize(uT,0);if(q.y<0)return vec2(0);q=clamp(q,ivec2(0),s-1);return floor(texelFetch(uT,q,0).rg*255.+.5);}
bool sol(float m){return m==1.||m==2.||m==5.||m==8.||m==9.;}
float ridge(float x,float s){float a=1.-abs(2.*ns(vec2(x,s))-1.);float b=1.-abs(2.*ns(vec2(x*2.3,s+5.))-1.);return a*.7+b*.3;}
float mh(float x,float s,int b){ // dağ silueti, alt piksel
 if(b==0)return ridge(x*.009,s)*74.+ns(vec2(x*.05,s))*8.;
 if(b==1){float n=ns(vec2(x*.013,s));return 14.+smoothstep(.42,.5,n)*34.+smoothstep(.62,.68,n)*30.+ns(vec2(x*.12,s))*4.;}
 if(b==2){float r=ridge(x*.014,s);return r*r*112.+ns(vec2(x*.09,s))*7.;}
 float c=fract(x*.0042+s*.37)-.5;return max(0.,82.-abs(c)*330.)+ns(vec2(x*.03,s))*22.;}
float trees(float x,float s,int b){float w=b==2?10.:12.,i=floor(x/w),r=h2(vec2(i,s)),t=abs(fract(x/w)-.5)*2.;if(b==1||b==3)return 0.;float hh=10.+r*20.;return hh*(1.-t)*step(.12,r);}
vec4 sky(vec2 v){
 int b=uF>=1.||v.x/uR.x+(h2(floor(v/2.)+3.)-.5)*.35>1.2-uF*1.4?uB1:uB;float t=clamp(v.y/uHor,0.,1.)+(bay(v)-.5)*.05;t=floor(t*26.)/26.;
 vec3 c=t<.58?mix(uK[0],uK[1],smoothstep(0.,1.,t/.58)):mix(uK[1],uK[2],(t-.58)/.42);float em=0.;
 float n=h2(v);if(n>.9975&&t<.5){float tw=.5+.5*sin(uTime*2.+n*9e3);c+=vec3(.5)*tw*(1.-t*2.)*(b==1?.0:1.);}
 vec2 d=v-uSun;float r=length(d),R=min(uR.x,uR.y)*.095;
 float gl=exp(-max(0.,r-R)/(R*1.5));gl=floor((gl+(bay(v)-.5)*.09)*14.)/14.;c=mix(c,uK[5],clamp(gl,0.,1.)*.55);
 float ray=ns(vec2(atan(d.y,d.x)*7.,uTime*.12));c+=uK[5]*max(0.,ray-.5)*.16*exp(-r/(R*4.));
 if(r<R){c=uK[5];em=.55;if(b==0&&d.y>0.&&mod(floor(d.y),floor(8.-d.y/R*5.))<1.+d.y/R*1.5)c=mix(uK[5],uK[1],.45);}
 // bulutlar: üç tonlu, güneş tarafı aydınlık
 for(int k=0;k<2;k++){float s=float(k),y=v.y/uHor;vec2 q=vec2((v.x+uCam.x*(.03+.04*s)+uTime*(1.2+s*1.6))*(.011-.003*s),v.y*(.034-.01*s)+s*9.);float f=fbm(q),e=fbm(q+vec2(.13,-.16)),cov=(b==1?.64:b==3?.5:.54)+abs(y-(.34+.3*s))*.42;f+=(bay(v)-.5)*.03;
  if(f>cov){float l=clamp((f-e)*5.+.45,0.,1.);l=floor(l*4.)/4.;vec3 cl=mix(mix(uK[1],uK[0],.35),mix(uK[2],uK[5],.45),l);c=mix(c,cl,f>cov+.035?.85:.45);em*=.3;}}
 // dağ katmanları
 for(int k=0;k<3;k++){float s=float(k),x=v.x+floor(uCam.x*(.07+.1*s))+s*300.;float top=uHor-34.+s*31.-mh(x,s*3.7+1.,b)*(1.-.22*s);if(k==2)top-=trees(x,2.,b);if(k==1)top-=trees(x*1.6,5.,b)*.45;
  if(v.y>top){float dp=v.y-top;vec3 m=k==0?mix(uK[3],uK[2],.42):k==1?mix(uK[3],uK[4],.35):uK[4];
   float fc=ns(vec2(x*.045+dp*.035,dp*.02+s*7.));fc+=(bay(v)-.5)*.1;if(k<2){m*=fc>.56?1.13:fc<.4?.88:1.;if(b==2&&dp<16.+ns(vec2(x*.12,s))*22.&&fc>.42)m=mix(m,vec3(.95,.98,1.),.62);if(b==3&&k==1&&dp>5.&&ns(vec2(x*.16+sin(dp*.09)*1.4,s))>.84){m=vec3(1.,.42,.1);em=.5;}}
   if(dp<1.5&&k<2)m=mix(m,uK[5],.35);float mist=smoothstep(4.,90.-s*10.,dp)*(.5-.13*s);mist=floor((mist+(bay(v)-.5)*.08)*12.)/12.;m=mix(m,uK[2],mist);c=m;if(!(b==3&&em==.5))em=0.;}}
 return vec4(c,em);}
vec3 vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;float id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),q=i+g;vec2 r=g+vec2(h2(q),h2(q+17.))*.8+.1-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h2(q+41.);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b)-sqrt(a),id);}
void main(){
 vec2 v=vec2(floor(gl_FragCoord.x),floor(uR.y-gl_FragCoord.y));vec2 w=v+uCam;ivec2 iw=ivec2(floor(w));ivec2 c=ivec2(floor(w/2.));vec2 f=w-vec2(c)*2.;ivec2 dx=ivec2(f.x>.5?1:-1,0),dy=ivec2(0,f.y>.5?1:-1);
 vec2 t=tx(c);float m=t.x;
 // köşe yumuşatma
 if(sol(m)){if(!sol(tx(c+dx).x)&&!sol(tx(c+dy).x)&&(sol(tx(c-dx).x)||sol(tx(c-dy).x))){vec2 a=tx(c+dy);t=a;m=a.x;}}
 else if(m==0.){vec2 a=tx(c+dy),b=tx(c+dx);if(sol(a.x)&&sol(b.x)){t=a;m=a.x;}}
 vec2 lu=(w/2.-uLO)/4./uLS;vec4 L=texture(uL,lu);float open=L.g,hot=L.r*2.2;
 vec4 r=vec4(0);float em=0.;vec3 col;
 if(m==0.||m==7.||m==3.||m==6.){r=sky(v);col=r.rgb;em=r.a;
  // yer altı boşlukları: gök yerine loş oyuk
 }
 float grp=floor(t.y/4.);vec3 base=texelFetch(uP,ivec2(int(t.y),0),0).rgb;
 if(m==0.){for(int k=1;k<=5;k++){vec2 a=tx(ivec2(floor((w+vec2(0,k))/2.)));if(sol(a.x)){float g=floor(a.y/4.);if(a.x==1.&&g==8.){float bl=floor(h2(vec2(w.x,3.))*5.2+sin(uTime*2.2+w.x*.13)*.9);if(float(k)<=bl){col=mix(vec3(.30,.55,.24),vec3(.78,.86,.38),float(k)/5.);em=0.;if(h2(vec2(w.x,9.))>.965&&float(k)>=bl)col=h2(vec2(w.x,5.))>.5?vec3(1.,.85,.4):vec3(1.,.55,.65);}}break;}}}
 if(sol(m)){
  col=base;vec2 q=w;
  bool up=!sol(tx(ivec2(floor((w-vec2(0,1))/2.))).x),dn=!sol(tx(ivec2(floor((w+vec2(0,1))/2.))).x),rt=!sol(tx(ivec2(floor((w+vec2(1,0))/2.))).x),lf=!sol(tx(ivec2(floor((w-vec2(1,0))/2.))).x);
  if(m==2.){float g=h2(floor(q/vec2(1.)));col*=.86+g*.26;if(g>.95)col*=1.18;}
  else if(m==5.){float pl=mod(w.y,5.);col*=pl<1.?.62:.9+h2(vec2(floor(w.x/7.)+floor(w.y/5.)*3.,floor(w.y/5.)))*.24;if(h2(vec2(floor(w.x*.5),w.y))>.86)col*=.86;}
  else if(m==8.){float a=mod(w.x,10.),y=mod(w.y,10.);col*=a<1.?.45:a<3.?1.25:a>7.?.72:1.;if(y<2.)col=vec3(.98,.86,.6)*(a<1.?.5:1.);if(y>4.&&y<8.&&a>3.&&a<7.)col=vec3(.16,.08,.16);}
  else if(m==9.)col*=.8+.3*h2(floor(w/2.));
  else if(grp==8.){float g=h2(floor(w));col*=.88+.22*ns(w*.16);if(g>.9)col*=1.14;if(g<.07)col*=.8;}
  else if(grp==0.){float g=ns(w*.13);col*=.84+g*.3;vec3 z=vor(w*.13);if(z.z>.72&&z.x<.3)col=mix(col,vec3(.78,.62,.55),.45)*(z.x<.17?1.1:.86);}
  else if(grp==11.||grp==14.||grp==17.){col*=.93+.12*ns(w*.12);if(h2(w)>.985)col=mix(col,vec3(1),.7);}
  else{vec3 z=vor(w*vec2(.075,.1)+ns(w*.03)*.7);float e=z.y;col*=.84+z.z*.3;if(e<.07)col*=.66;else{vec3 z2=vor((w+vec2(1.3,-1.3))*vec2(.075,.1)+ns(w*.03)*.7);if(z2.y<.07)col*=1.2;}if(h2(floor(w))>.95)col*=.9;float ly=sin(w.y*.085+ns(vec2(w.x*.02,1.))*5.);col*=.95+.07*step(0.,ly);
   if(z.z>.982&&e>.1){vec3 gm=uB==0?vec3(.55,.95,.75):uB==1?vec3(1.,.8,.35):uB==2?vec3(.55,.9,1.):vec3(1.,.45,.25);float s=.6+.4*sin(uTime*1.5+z.z*900.);col=gm*(z.x<.2?1.1:.7);em=.28*s;}}
  float amb=smoothstep(.0,.42,open+(bay(v)-.5)*.035);amb=floor(amb*9.+.5)/9.;vec3 sh=mix(vec3(.30,.25,.48),vec3(.42,.36,.62),.4);
  col=col*mix(sh,mix(vec3(1),uK[2]*1.12+.12,.28),amb)*(em>0.?1.4:1.);
  if(m!=5.&&m!=8.){if(up)col=mix(col*1.28,uK[5],.16);else if(rt)col=mix(col*1.16,uK[2],.16);else if(lf||dn)col*=.62;}else if(up||rt)col*=1.18;else if(lf)col*=.7;
 }
 else if(m==3.){float d=0.;for(int k=1;k<=12;k++){if(tx(c-ivec2(0,k)).x!=3.)break;d+=1.;}float wv=sin(w.x*.16+uTime*2.6)+sin(w.x*.07-uTime*1.7);vec3 deep=mix(vec3(.05,.20,.42),uK[0],.3);vec3 wc=mix(mix(base,uK[2],.28),deep,clamp(d/12.+.12*sin(w.y*.3+w.x*.05+uTime),0.,1.));float ca=ns(vec2(w.x*.11+uTime*.5,w.y*.2-uTime*.35));if(abs(ca-.5)<.035)wc+=.13;
  if(d==0.){wc=f.y<.5+step(1.2,wv)?vec3(.92,1.,1.):mix(wc,uK[5],.35);em=.12;}else if(d<4.&&sin(w.x*.35+w.y*1.7+uTime*3.)>.93){wc=uK[5];em=.35;}col=mix(col,wc,.86);col*=.72+.28*smoothstep(0.,.35,open);}
 else if(m==4.){float n=fbm(w*.07+vec2(uTime*.12,-uTime*.2));n=floor((n+(bay(v)-.5)*.06)*8.)/8.;col=n>.62?vec3(1.,.95,.55):n>.5?vec3(1.,.72,.2):n>.38?vec3(1.,.42,.08):vec3(.72,.16,.07);bool top=tx(c-ivec2(0,1)).x!=4.;if(top)col=vec3(1.,.93,.6);em=n>.38?.75:.3;}
 else if(m==6.){float n=h2(floor(w)+floor(uTime*14.));vec3 fc=n>.62?vec3(1.,.95,.6):n>.3?vec3(1.,.65,.15):vec3(.95,.3,.08);col=mix(col,fc,.92);em=.9;}
 else if(m==7.){float n=ns(w*.22-vec2(0,uTime*2.));float a=.32+.4*step(.45,n);col=mix(col,base*mix(.75,1.15,n)+hot*vec3(.5,.2,.05),a);em*=.4;}
 // sprite katmanı
 vec4 s=texelFetch(uS,ivec2(v),0);if(s.a>.45){vec3 sc=s.rgb/s.a;bool hotc=sc.r>.97&&sc.g>.55;vec3 k=sc;if(!hotc)k*=mix(vec3(.62,.56,.8),vec3(1.04,1.,.97),smoothstep(.1,.6,open));if(m==3.)k=mix(k,vec3(.12,.38,.58),.5);col=k;em=hotc?.85:0.;}
 // sıcak ışık
 hot=floor((hot+(bay(v)-.5)*.05)*20.)/20.;col+=col*vec3(1.1,.55,.18)*hot+vec3(.26,.10,.02)*hot*(sol(m)||s.a>.4?1.:.5);
 // fırtına
 float sd=uStorm-w.x+(fbm(vec2(w.y*.022,uTime*.9))-.5)*64.+(ns(vec2(w.y*.12,uTime*3.))-.5)*14.;
 if(sd>-46.){float n=fbm(vec2((w.x-uStorm)*.02-uTime*1.3,w.y*.03+sin(w.x*.02+uTime)*.6));
  if(sd<0.){float k=(1.+sd/46.);if(h2(floor(w/2.)+floor(uTime*18.))<k*k*.42){col=mix(vec3(1.,.45,.6),vec3(.42,.2,.55),h2(w));em=.35;}else col=mix(col,vec3(.55,.2,.5),k*k*.5);}
  else{float q=floor((n+(bay(v)-.5)*.09)*7.)/7.;col=mix(vec3(.09,.04,.17),vec3(.36,.15,.47),smoothstep(.25,.75,q));if(sd<5.){col=vec3(1.,.62,.72);em=.8;}else if(sd<14.){col=mix(vec3(.95,.3,.52),col,.35);em=.45;}
   float bx=abs(sd-60.-ns(vec2(w.y*.05,floor(uTime*3.)))*70.);if(bx<1.3&&fract(uTime*3.)<.35&&h2(vec2(floor(uTime*3.),1.))>.45){col=vec3(1.,.9,1.);em=1.;}}}
 if(uRage>0.){float eg=max(abs(v.x/uR.x-.5),abs(v.y/uR.y-.5))*2.;float k=smoothstep(.78,1.02,eg+(ns(vec2(v.x*.04+uTime*2.,v.y*.04-uTime*3.))-.5)*.25)*uRage;k=floor((k+(bay(v)-.5)*.2)*5.)/5.;col=mix(col,vec3(1.,.62,.15),clamp(k,0.,1.)*.8);em=max(em,k*.4);}
 o=vec4(col,em);}`;
const FB=`#version 300 es
precision highp float;uniform sampler2D uT;uniform vec2 uD;uniform float uM;in vec2 uv;out vec4 o;void main(){vec3 s=vec3(0);float W=0.;for(int i=-5;i<=5;i++){float w=exp(-float(i*i)/11.);vec4 t=texture(uT,uv+uD*float(i));s+=(uM>.5?t.rgb*t.a:t.rgb)*w;W+=w;}o=vec4(s/W,1);}`;
const FE=`#version 300 es
precision highp float;uniform sampler2D uT,uB1,uB2;uniform vec2 uR;uniform vec4 uW[4];uniform vec3 uFl;in vec2 uv;out vec4 o;void main(){vec2 p=vec2(uv.x,uv.y)*uR;vec2 q=p;for(int i=0;i<4;i++){vec4 w=uW[i];if(w.w<=0.)continue;vec2 d=p-w.xy;float l=length(d),a=abs(l-w.z);if(a<9.&&l>1.)q-=d/l*(9.-a)*w.w*.8;}
 vec4 s=texelFetch(uT,ivec2(clamp(floor(q),vec2(0),uR-1.)),0);vec3 c=s.rgb+texture(uB1,uv).rgb*.75+texture(uB2,uv).rgb*.85;vec2 e=uv-.5;c*=1.-dot(e,e)*.5;c=mix(c,c*c*(3.-2.*c),.22);c+=uFl;o=vec4(c,1);}`;
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
const prog=f=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())console.error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace('[0]','')]=gl.getUniformLocation(p,a)}return{p,u}};
let zoom=1,G=null,VW,VH,S,cw,ch,vw,vh,TW,TH,cells,lw,lh,lm,op,lbuf,camX=0,camY=0,gok=0,ox=0,oy=0,flash=0,pops=[],spin=0,motes=[];
const spr=document.createElement('canvas'),c2=spr.getContext('2d',{willReadFrequently:true});const ui=$('ui'),g=ui.getContext('2d');
function tex(w,h,int,fmt,filter,data=null){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,int,w,h,0,fmt,gl.UNSIGNED_BYTE,data);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,filter);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t}
const fbo=(w,h,f)=>{const t=tex(w,h,gl.RGBA8,gl.RGBA,f),b=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,b,w,h}};
function initGL(){gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);G={main:prog(FS),blur:prog(FB),end:prog(FE)};const d=new Uint8Array(128*4);PAL.forEach((c,i)=>d.set([c[0],c[1],c[2],255],i*4));G.pal=tex(128,1,gl.RGBA8,gl.RGBA,gl.NEAREST,d)}
function fit(){const d=Math.min(3,devicePixelRatio||1);VW=innerWidth;VH=innerHeight;cv.width=ui.width=VW*d;cv.height=ui.height=VH*d;g.setTransform(d,0,0,d,0,0);S=Math.max(1.6,Math.min(Math.sqrt(VW*VH/33000),VW/138,VH/140))*zoom;vw=Math.ceil(VW/S*2);vh=Math.ceil(VH/S*2);cw=vw/2;ch=vh/2;spr.width=vw;spr.height=vh;TW=Math.ceil(cw)+6;TH=Math.ceil(ch)+6;cells=new Uint8Array(TW*TH*2);lw=(TW>>2)+3;lh=(TH>>2)+3;lm=new Float32Array(lw*lh);op=new Float32Array(lw*lh);lbuf=new Uint8Array(lw*lh*2);motes=[];
 if(!gl)return;if(!G)initGL();for(const k of['tT','tL','tS'])if(G[k])gl.deleteTexture(G[k]);for(const k of['a','b','c','d','e'])if(G[k]){gl.deleteTexture(G[k].t);gl.deleteFramebuffer(G[k].b)}
 G.tT=tex(TW,TH,gl.RG8,gl.RG,gl.NEAREST);G.tL=tex(lw,lh,gl.RG8,gl.RG,gl.LINEAR);G.tS=tex(vw,vh,gl.RGBA8,gl.RGBA,gl.NEAREST);G.a=fbo(vw,vh,gl.LINEAR);const w=vw>>1,h=vh>>1;G.b=fbo(w,h,gl.LINEAR);G.c=fbo(w,h,gl.LINEAR);G.d=fbo(w>>2,h>>2,gl.LINEAR);G.e=fbo(w>>2,h>>2,gl.LINEAR)}
addEventListener('resize',fit);addEventListener('orientationchange',()=>setTimeout(fit,300));fit();cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',()=>{G=null;fit()});
// --- sprite çizimleri ---
const art=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),R=(col,a,b,d,e)=>{x.fillStyle=col;x.fillRect(a,b,d,e)};R.x=x;f(R,x);return c};
const track=(R,w,y,ph,n)=>{R('#150f26',2,y,w-4,7);R('#150f26',1,y+1,w-2,5);for(let i=0;i<w-4;i++)if((i+ph)%4<2){R('#5b5174',2+i,y,1,1);R('#40375a',2+i,y+6,1,1)}for(let i=0;i<n;i++){const X=3+i*((w-10)/(n-1))|0;R('#332a4a',X,y+1,5,5);R('#8a80a6',X+1,y+1,3,4);R('#c9c0dc',X+2,y+2,1,1);R('#332a4a',X+1+(ph>>1&1),y+3,1,1)}};
const SKIN={sari:['#7a2a1e','#d9912a','#c67a22','#ffc23a','#e89c2c','#fff0b0','#a85c1c'],kurbaga:['#1c4a3c','#5aa04a','#3f8a4c','#a6dc5a','#6cbc50','#e8ffb0','#2f6a44'],kirpi:['#3a2450','#b04a7c','#8a3a70','#ff8ab0','#d45c90','#ffd8e4','#6c2c5c'],balina:['#16305c','#3a78b8','#2c5c98','#6cc4ec','#4a98d0','#e0f8ff','#24487c'],ejder:['#3c0c1c','#b02c2c','#8a1c28','#ff5a3a','#d8402c','#ffd070','#641424'],cekirge:['#3c3a14','#a0a02c','#7c7c20','#e4e04a','#c0bc34','#ffffd0','#5c5a1a'],hayalet:['#303a58','#a4b0d0','#7c88b0','#e8f0ff','#c4d0ec','#ffffff','#5c688c'],
kostebek:['#2c2438','#7c6c8c','#5c4e70','#b8a8c8','#8f7fa4','#f0e4f8','#443858']};
const TKS=Object.fromEntries(Object.entries(SKIN).map(([id,Q])=>[id,[0,1,2,3].map(ph=>art(34,22,R0=>{const O=SKIN.sari,R=(c,a,b,d,e)=>{const n=O.indexOf(c);R0(n<0?c:Q[n],a,b,d,e)}; // oyuncu
 track(R,34,14,ph,5);R('#7a2a1e',2,12,30,2);R('#d9912a',2,11,30,1);R('#c67a22',3,9,28,2);R('#ffc23a',4,8,26,1);R('#e89c2c',4,9,24,2);R('#fff0b0',26,8,5,1);R('#a85c1c',12,9,1,3);R('#a85c1c',22,9,1,3);R('#fff6d8',31,9,2,2);R('#ffe28a',32,9,1,2);
 R('#a85c1c',9,3,14,5);R('#e89c2c',10,2,12,6);R('#ffc23a',11,2,11,2);R('#fff0b0',15,2,6,1);R('#e2402f',10,5,13,2);R('#ff7a5c',18,5,5,1);R('#fff1d6',13,4,3,3);R('#1c1030',19,4,3,1);R('#7a4a1a',11,1,5,1);R('#c67a22',12,0,3,1);R('#40375a',4,6,4,2);R('#6a5f86',4,6,4,1);if(id==='kostebek'){R0('#c9c0dc',32,11,2,5);R0('#8a80a6',31,12,1,3)}if(id==='kurbaga'){R0('#e8ffb0',19,0,4,3);R0('#1c1030',21,1,1,1)}if(id==='kirpi')for(let i=0;i<4;i++)R0('#ffd8e4',4+i*3,5-(i&1),1,3);if(id==='balina'){R0('#e0f8ff',4,4,1,3);R0('#6cc4ec',2,2,5,1);R0('#6cc4ec',1,3,1,1);R0('#6cc4ec',7,3,1,1)}if(id==='ejder')for(let i=0;i<5;i++)R0(i&1?'#ff9a2a':'#ffd070',5+i*4,i&1?1:0,2,2);if(id==='cekirge'){R0('#5c5a1a',21,0,1,2);R0('#5c5a1a',22,0,3,1);R0('#5c5a1a',5,5,2,3);R0('#5c5a1a',3,3,2,3)}if(id==='hayalet'){R0('#1c1030',18,3,2,3);R0('#1c1030',22,3,1,3);R0('#8fe6ff',2,10,30,1)}}))]));
const TF=[0,1,2,3].map(ph=>art(34,22,R=>{ // düşman tankı
 track(R,34,14,ph,5);R('#2a1746',2,12,30,2);R('#8b5bc8',2,11,30,1);R('#4c2c7c',4,8,27,3);R('#7446b0',3,8,24,1);R('#5f3a96',3,9,24,2);R('#38205e',14,8,1,4);R('#ff5a4a',2,9,2,2);R('#4c2c7c',11,3,14,5);R('#6b41a4',12,2,12,5);R('#9a6cd8',12,2,9,1);R('#1c1030',12,4,7,2);R('#ff8f3a',13,4,2,2);R('#38205e',20,5,4,2);R('#c9c0dc',22,0,1,2);for(let i=0;i<3;i++)R('#c9c0dc',27+i,7-i,1,2)}));
const BK=art(26,18,R=>{R('#241540',2,13,22,5);R('#4c2c7c',3,12,20,4);R('#7446b0',3,12,20,1);for(let i=0;i<4;i++){R('#b99a6a',2+i*6,15,5,3);R('#e0c48c',2+i*6,15,5,1);R('#7c6242',2+i*6,17,5,1)}R('#4c2c7c',6,5,14,8);R('#6b41a4',7,4,12,8);R('#9a6cd8',8,4,8,1);R('#1c1030',7,7,8,2);R('#ff8f3a',8,7,2,2);R('#ff5a4a',11,2,2,2)});
const UC=art(40,18,R=>{R('#38205e',4,7,30,5);R('#6b41a4',2,8,32,3);R('#9a6cd8',5,7,24,1);R('#ff5a4a',1,9,2,2);R('#8fe6ff',8,5,6,2);R('#d8f6ff',9,5,3,1);R('#4c2c7c',32,2,5,7);R('#7446b0',33,1,4,3);R('#e2402f',34,4,3,2);R('#4c2c7c',12,11,16,2);R('#9a6cd8',12,11,16,1);R('#241540',15,13,3,3);R('#241540',22,13,3,3);R('#c9c0dc',0,6,1,8)});
const TS=art(12,24,R=>{R('#1c1030',3,1,6,22);R('#8fa8c8',4,2,4,20);R('#d8e8ff',4,2,1,20);R('#5a7090',7,2,1,20);R('#1c1030',4,9,4,1);R('#1c1030',4,15,4,1);R('#ffc23a',5,11,2,2)});
const BM=art(20,20,R=>{for(let y=0;y<20;y++)for(let x=0;x<20;x++){const d=Math.hypot(x-9.5,y-9.5);if(d<8)R(d>6.8?'#1c1030':x+y<15?'#7a6a94':x+y<22?'#4c3f66':'#33284a',x,y,1,1)}for(const[a,b]of[[8,0],[8,17],[0,8],[17,8]])R('#ff5a4a',a,b,4,3);R('#fff1d6',6,7,3,4);R('#fff1d6',11,7,3,4);R('#e2402f',7,9,2,2);R('#e2402f',11,9,2,2);R('#1c1030',6,13,8,1)});
const CV=[8,5,2,5].map(w=>art(8,8,R=>{const x=4-w/2|0;R('#1c1030',x,0,w,8);if(w>2){R('#ffc23a',x+1,1,w-2,6);R('#fff0b0',x+1,1,w-2,1);if(w>6)R('#a85c1c',3,3,2,2)}else R('#ffc23a',x,1,w,6)}));
const ZP=art(92,50,R=>{for(let y=0;y<34;y++)for(let x=0;x<92;x++){const d=Math.hypot((x-45)/45,(y-16)/16);if(d<1){const l=(y-16)/16;R(d>.95?'#1c1030':l<-.55?'#b48ae8':l<-.1?'#7e52ba':l<.45?'#5c3894':'#3a2166',x,y,1,1);if((x-45)%15===0&&d<.95)R('#38205e',x,y,1,1)}}R('#1c1030',80,3,12,10);R('#e2402f',82,4,9,8);R('#1c1030',80,20,12,10);R('#e2402f',82,21,9,8);R('#1c1030',26,32,38,15);R('#5a5070',28,33,34,11);R('#a89cc0',28,33,34,2);for(let i=0;i<4;i++){R('#1c1030',31+i*8,37,5,5);R('#ffb84a',32+i*8,38,3,3)}for(const x of[30,43,56]){R('#1c1030',x,45,6,5);R('#8a80a6',x+1,45,3,4)}R('#fff1d6',14,11,9,8);R('#1c1030',15,13,3,3);R('#1c1030',19,13,3,3);R('#1c1030',16,18,5,2)});
const ZPS=[ZP,'#ff9a50','#ff5a7a'].map(c=>typeof c!=='string'?c:(()=>{const a=document.createElement('canvas');a.width=92;a.height=50;const x=a.getContext('2d');x.drawImage(ZP,0,0);x.globalCompositeOperation='multiply';x.fillStyle=c;x.fillRect(0,0,92,50);x.globalCompositeOperation='destination-in';x.drawImage(ZP,0,0);return a})());
// durak: çadır, bayrak, kasalar
const DUR=art(110,64,R=>{for(let i=0;i<30;i++){R(i%10<5?'#e2402f':'#fff1d6',34-i*.75|0,30+i,2+i*1.5|0,1);R('#1c1030',33-i*.75|0,30+i,1,1);R('#1c1030',36+i*.75|0,30+i,1,1)}R('#1c1030',29,44,11,16);R('#ffc23a',31,48,7,12);R('#fff0b0',32,51,5,9);
 R('#1c1030',68,2,4,58);R('#c9b48a',69,3,2,56);for(let i=0;i<22;i++)R(i<3?'#fff0b0':'#ffc23a',72+i,6+(i>>3),1,14-(i>>3)*2);R('#7a2a1e',77,9,8,5);R('#7a2a1e',79,8,4,7);R('#ffc23a',79,10,4,3);
 for(const[x,y]of[[82,48],[95,48],[88,36]]){R('#1c1030',x,y,12,12);R('#b0703c',x+1,y+1,10,10);R('#e0a060',x+1,y+1,10,2);R('#6a4a2a',x+5,y+1,2,10)}R('#1c1030',50,52,8,8);R('#ff8f2a',51,50,6,6);R('#fff0b0',53,52,2,4)});
const hs=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5;return s-Math.floor(s)};
const pine=(sd,sn)=>art(30,48,R=>{const h=30+hs(sd,1)*14|0,b=46;R('#4a2c2a',14,b-7,3,9);R('#7a4c3a',16,b-7,1,9);for(let y=0;y<h;y++){const Y=b-6-y,lv=y%9,w=Math.max(1,(h-y)/h*12-lv*.45+hs(y,sd)*1.6)|0;for(let x=-w;x<=w;x++){const l=x/(w+1)+hs(x,y+sd)*.5+(lv<2?-.5:0);R(l>.55?'#8fc25a':l>.05?'#4f9a4c':l>-.5?'#2f7048':'#1f4c42',15+x,Y,1,1);if(sn&&lv>5&&x>-w+1&&hs(x,y)>.25)R(x>0?'#ffffff':'#c4d8f4',15+x,Y,1,1)}}});
const oak=sd=>art(38,42,R=>{R('#4a2c2a',17,24,5,18);R('#7a4c3a',20,24,2,18);R('#4a2c2a',12,24,6,2);const B=[[19,13,11],[10,18,8],[28,18,8],[19,20,9]];for(let y=0;y<32;y++)for(let x=0;x<38;x++){let d=9;for(const[a,b,r]of B)d=Math.min(d,Math.hypot(x-a,y-b)/r);if(d+hs(x>>1,(y>>1)+sd)*.22<1.05){const l=(x-19)/20-(y-14)/14+hs(x>>1,y>>1)*.7;R(l>.75?'#f2b04a':l>.25?'#d9763a':l>-.35?'#a8483c':'#6c2f44',x,y,1,1)}}});
const bush=(a,b,c)=>art(18,12,R=>{for(let y=0;y<12;y++)for(let x=0;x<18;x++)if(Math.hypot((x-9)/9,(y-10)/9)+hs(x>>1,y>>1)*.25<1)R((x-9)/9-(y-6)/8+hs(x,y)*.4>.5?a:x>8?b:c,x,y,1,1)});
const cact=sd=>art(20,34,R=>{const C=(x,y,w,h)=>{R('#2f6a4a',x,y,w,h);R('#4f9a5c',x+1,y,w-2,h);R('#a6d06a',x+w-2,y+1,1,h-1)};C(8,2+(sd%3)*2,5,34);C(1,12,4,9);C(1,19,8,4);C(15,8,4,10);C(12,16,7,4);R('#ff7a9c',9,1+(sd%3)*2,3,2)});
const cry=sd=>art(22,28,R=>{for(const[X,h,w,t]of[[11,26,4,0],[5,15,3,-.25],[17,18,3,.25]])for(let y=0;y<h;y++){const q=y>h-5?(h-y)/5:1,W=w*q|0,cx=X+t*y|0;for(let x=-W;x<=W;x++)R(x>W*.3?'#eafcff':x>-W*.4?'#8fd4f6':'#4c84c8',cx+x,27-y,1,1)}});
const dead=sd=>art(26,34,R=>{const T=(x,y,dx,n,w)=>{for(let i=0;i<n;i++){R('#2a1a2c',x|0,y,w,1);R('#5c3c4c',(x|0)+w-1,y,1,1);y--;x+=dx}};T(12,33,.03,26,3);T(13,20,.7,10,2);T(12,15,-.7,9,2);T(13,10,.4,8,1)});
const stone=(a,b,c)=>art(20,12,R=>{for(let y=0;y<12;y++)for(let x=0;x<20;x++)if(Math.hypot((x-10)/10,(y-12)/11)+hs(x>>2,y>>2)*.2<1)R(x-10>y-2?a:x>5?b:c,x,y,1,1)});
const DECO=[[pine(1),pine(2),pine(3),oak(1),oak(2),bush('#a8d060','#5f9c4c','#336b48'),stone('#a593b4','#75637f','#4c3f5c')],[cact(0),cact(1),cact(2),stone('#f0a070','#c4603a','#8a3c34'),bush('#e8c070','#b8864a','#7c5236')],[pine(4,1),pine(5,1),pine(6,1),cry(1),cry(2),stone('#ffffff','#b4d0f0','#7096cc')],[dead(1),dead(2),stone('#86707a','#54445a','#33283c'),cry(3)]];
// --- kare ---
const put=(im,x,y,a,ax,ay)=>{c2.save();c2.translate(Math.round(x),Math.round(y));if(a)c2.rotate(a);c2.drawImage(im,-ax,-ay);c2.restore()};
const gun=(x,y,a,l,A,B,C)=>{c2.save();c2.translate(x,y);c2.rotate(a);c2.fillStyle='#1c1030';c2.fillRect(2,-3,l,6);c2.fillStyle=A;c2.fillRect(2,-2,l-1,4);c2.fillStyle=B;c2.fillRect(2,-2,l-1,1.5);c2.fillStyle=C;c2.fillRect(l-4,-3,5,6);c2.restore()};
// düşman mermisinin düşeceği yer
const inis=s=>{let x=s.x,y=s.y,v=s.vy;for(let i=0;i<150;i++){v+=70*.03;x+=s.vx*.03;y+=v*.03;if(y>H)return null;if(y>0&&W.solid(x,y))return[x,y]}return null};
// ekran dışındaki tehdit: kenarda resmi ve oku
function uyari(){const ust=UI.t+112,X0=UI.l+24,X1=VW-UI.r-24,L=[];for(const e of W.ents){const d=e.x-W.p.x;if(e.type==='boss'&&d<150||e.type==='ucak'&&e.go&&d>-30)L.push([e.x,e.y,e.type==='boss'?ZPS[e.v||0]:UC])}for(const s of W.shots)if(!s.me&&s.x>W.p.x-30)L.push([s.x,s.y,null]);let n=0;
 for(const[wx,wy,im]of L){const x=(wx-camX)*S,y=(wy-camY)*S,pay=im?14:0;if(x>-pay&&x<VW+pay&&y>-pay&&y<VH)continue;if(++n>4)break;const X=Math.max(X0,Math.min(X1,x)),Y=Math.max(ust,Math.min(VH-90,y)),a=Math.atan2(y-Y,x-X);g.save();g.translate(X,Y);g.fillStyle='#1c1030';g.fillRect(-20,-20,40,40);g.fillStyle=an*4%1<.6?'#e2402f':'#ff8f70';g.fillRect(-17,-17,34,34);g.fillStyle='#fff1d6';g.fillRect(-14,-14,28,28);g.imageSmoothingEnabled=false;if(im){const w=26,h=w*im.height/im.width;g.drawImage(im,-13,-h/2,w,h)}else{g.fillStyle='#1c1030';g.fillRect(-7,-7,14,14);g.fillStyle='#ff6a5a';g.fillRect(-4,-4,8,8)}g.rotate(a);g.fillStyle='#e2402f';g.beginPath();g.moveTo(32,0);g.lineTo(22,-9);g.lineTo(22,9);g.fill();g.restore()}}
const sub=(x,y)=>[(x-camX)*2,(y-camY)*2];
function kamera(){const p=W.p;W.vr=cw*.76;gok+=((W.ents.some(e=>e.type==='boss'||e.type==='ucak'&&e.go&&e.x>p.x-50)||W.shots.some(s=>!s.me&&s.y<p.y-60)?1:0)-gok)*.06;const tx=p.x-cw*.24,ty=Math.min(H-ch+34,p.y-ch*(ch>cw?.68:.6+gok*.15));camX+=(tx-camX)*.12;camY+=(ty-camY)*.07;if(Math.abs(tx-camX)>60){camX=tx;camY=ty}}
function render(dt){
 const p=W.p;kamera();const kx=camX,ky=camY;if(!calm&&W.trauma>0){const q=W.trauma*W.trauma*4;camX+=(Math.random()-.5)*q;camY+=(Math.random()-.5)*q}camX=Math.floor(camX*2)/2;camY=Math.floor(camY*2)/2;
 ox=Math.floor(camX)-2;oy=Math.floor(camY)-2;const M=W.M,C=W.C,lx=Math.floor(ox/4)*4,ly=Math.floor(oy/4)*4;lm.fill(0);op.fill(0);
 let k=0;for(let y=0;y<TH;y++){const wy=y+oy,L=((wy-ly)>>2)*lw;for(let x=0;x<TW;x++,k+=2){let m=0,c=0;if(wy>=H){m=BED;c=P.bed}else if(wy>=0){const i=wy*RW+(x+ox&MSK);m=M[i];c=C[i]}cells[k]=m;cells[k+1]=c;const q=L+((x+ox-lx)>>2);if(!SOLID[m])op[q]+=.0625;if(m===LAVA)lm[q]+=.045;else if(m===FIRE)lm[q]+=.08}}
 const lit=(x,y,v)=>{const q=((y-ly)>>2)*lw+((x-lx)>>2);if(x>=lx&&y>=ly&&((x-lx)>>2)<lw&&q>=0&&q<lm.length)lm[q]+=v};
 for(const d of W.deb){if(d.l){if(d.c>=P.fire&&d.c<P.fire+4)lit(d.x,d.y,.12);continue}const x=(d.x|0)-ox,y=(d.y|0)-oy;if(x>=0&&y>=0&&x<TW&&y<TH){const i=(y*TW+x)*2;if(!cells[i]){cells[i]=d.m;cells[i+1]=d.c}}}
 for(const s of W.shots)lit(s.x,s.y,.6);for(const o of pops)if(o.b)lit(o.x,o.y,o.r*Math.max(0,o.l)*.8);if(p.kick>.5)lit(p.x+12,p.y-8,2.5);
 for(const q of[lm,op])for(let n=0;n<3;n++){let c=0;for(let y=0;y<lh;y++){c=q[y*lw];for(let x=0;x<lw;x++){const i=y*lw+x;c=q[i]=q[i]*.5+c*.5}c=q[y*lw+lw-1];for(let x=lw-1;x>=0;x--){const i=y*lw+x;c=q[i]=q[i]*.5+c*.5}}for(let x=0;x<lw;x++){c=q[x];for(let i=x;i<q.length;i+=lw)c=q[i]=q[i]*.5+c*.5;c=q[(lh-1)*lw+x];for(let i=(lh-1)*lw+x;i>=0;i-=lw)c=q[i]=q[i]*.5+c*.5}}
 for(let i=0;i<lm.length;i++){lbuf[i*2]=Math.min(255,lm[i]*255);lbuf[i*2+1]=Math.min(255,op[i]*255)}
 // sprite katmanı
 c2.clearRect(0,0,vw,vh);c2.imageSmoothingEnabled=false;
 for(const d of W.deco){const[x,y]=sub(d.x,d.y);if(x<-40||x>vw+40)continue;const im=DECO[d.b][d.k%DECO[d.b].length];put(im,x,y+3,d.a||(calm?0:Math.sin(an*1.3+d.x)*.015),im.width/2|0,im.height)}
 for(const[wx,wy]of[[W.X0+60,W.y0],[W.ST,W.dy]])if(wy){const[x,y]=sub(wx,wy);if(x>-80&&x<vw+80&&(wx>W.X0+60||W.k))put(DUR,x+34,y+3,0,55,60)}
 for(const c of W.coins){const[x,y]=sub(c.x,c.y);if(x>-9&&x<vw+9)put(CV[(an*8+c.x*.15|0)&3],x,y+(c.fly||calm?0:Math.sin(an*3+c.x*.2)*1.5),0,4,4)}
 for(const e of W.ents){const[x,y]=sub(e.x,e.y);if(x<-60||x>vw+60)continue;if(e.type==='boss'){put(ZPS[e.v||0],x+(e.inv>0?2:0),y+8,Math.sin(an)*.04,46,44);if(e.inv>0){c2.globalCompositeOperation='source-atop';c2.fillStyle='#ffffffb0';c2.fillRect(x-48,y-40,96,54);c2.globalCompositeOperation='source-over'}continue}if(e.type==='bomba'){put(BM,x,y-9,e.spin||0,10,10);continue}const a=Math.atan2(p.y-e.y-30,p.x-e.x);if(e.type==='ucak'){put(UC,x,y+(calm?0:Math.sin(an*4)*2),0,20,14);continue}const tk=e.type!=='top';gun(x-(tk?1:0),y-(tk?16:11),a,tk?22:18,'#5a5070','#a89cc0','#2c2240');tk?put(TF[0],x,y+1,e.a,17,21):put(BK,x,y+1,e.a,13,17);if(e.type==='kalkan')put(TS,x-19,y+1,e.a,6,23);for(let q=0;q<(e.zr||0);q++){const X=x-(e.zr*8)/2+q*8|0,Y=y-34|0;c2.fillStyle='#1c1030';c2.fillRect(X-1,Y-1,8,8);c2.fillStyle='#8fa8c8';c2.fillRect(X,Y,6,6);c2.fillStyle='#d8e8ff';c2.fillRect(X,Y,6,2)}}
 const pa=aim&&aim.v?Math.atan2(aim.v[1],aim.v[0]):p.la??-.35;if(aim&&aim.v)p.la=pa;const kk=(p.kick||0)*5;let[X,Y]=sub(p.x,p.y);spin+=dt*(p.v||0)*2*slow;
 if(!W.dead||demo){const bx=X-Math.cos(pa)*kk*.4,ca=Math.cos(p.a),sa=Math.sin(p.a);if(!(p.inv>0&&p.inv<.9&&(an*14&1))){const ax=X-9*ca+18*sa,ay=Y-9*sa-18*ca;c2.fillStyle='#e8def4';for(let i=0;i<11;i++)c2.fillRect(ax-i*.25|0,ay-i|0,1,1);c2.fillStyle='#e2402f';for(let i=0;i<8;i++){const w=Math.sin(an*9-i*.8)*1.2;c2.fillRect(ax-3.5-i|0,ay-11+w|0,1,i>5?2:4)}
  gun(bx,Y-15,pa,25-kk,'#c9b48a','#fff1d6','#6a4a2a');if(W.rageT>0||p.air>.1)for(let i=0;i<9;i++){const q=hs(i,an*20|0),r=(9-i)*.75*(W.rageT>0?1.25:.7);c2.fillStyle=i<3?'#fff3b0':i<6?'#ffb030':'#ff6a2a';c2.fillRect(X-16-i*(W.rageT>0?4:2.5)-r/2|0,Y-6+(q-.5)*8+(p.air>.1?i*1.5:0)-r/2|0,Math.ceil(r),Math.ceil(r))}put((TKS[W.tank.id]||TKS.sari)[(spin|0)&3],bx,Y+1,p.a,17,21);if(p.inv>.95){c2.globalCompositeOperation='source-atop';c2.fillStyle='#fff';c2.fillRect(X-22,Y-26,44,30);c2.globalCompositeOperation='source-over'}}
  if(p.kick>.55){const fx=X+Math.cos(pa)*28,fy=Y-15+Math.sin(pa)*28;for(const[r,c]of[[8,'#ff9a2a'],[5,'#fff3b0']]){c2.fillStyle=c;c2.beginPath();c2.arc(fx,fy,r*p.kick,0,7);c2.fill()}}}
 if(!demo)for(const s of W.shots)if(!s.me){const q=inis(s);if(q){const[x,y]=sub(q[0],q[1]),w=6+(an*5%1)*5|0;c2.fillStyle='#1c1030';c2.fillRect(x-w-1|0,y-4|0,5,6);c2.fillRect(x+w-3|0,y-4|0,5,6);c2.fillStyle='#ff5a4a';c2.fillRect(x-w|0,y-3|0,3,4);c2.fillRect(x+w-2|0,y-3|0,3,4)}}
 for(const s of W.shots){if(s.met){const[x,y]=sub(s.x,s.y);for(let q=9;q>0;q--){const r=11-q;c2.fillStyle=q<3?'#fff0a0':q<6?'#ff9a2a':'#c43a4a';c2.fillRect(x+q*2.2+hs(q,an*20|0)*3-r/2|0,y-q*4.5-r/2|0,r,r)}c2.fillStyle='#1c1030';c2.fillRect(x-5|0,y-6|0,11,12);c2.fillRect(x-6|0,y-5|0,13,10);c2.fillStyle='#7c4a3c';c2.fillRect(x-4|0,y-5|0,9,10);c2.fillStyle='#ff9a50';c2.fillRect(x-4|0,y+2|0,8,3);continue}const[x,y]=sub(s.x,s.y),v=Math.hypot(s.vx,s.vy)||1;for(let q=1;q<9;q++){c2.fillStyle=s.me?(q<4?'#ffe9a0':'#ff9a3a'):(q<4?'#ff7a5c':'#a83a6a');const r=q<4?3:2;c2.fillRect(x-s.vx/v*q*2.4-1|0,y-s.vy/v*q*2.4-1|0,r,r)}c2.fillStyle='#1c1030';c2.fillRect(x-3|0,y-3|0,6,6);c2.fillStyle=s.me?'#fff6c8':'#ff6a5a';c2.fillRect(x-2|0,y-2|0,4,4)}
 for(const d of W.deb)if(d.l){const[x,y]=sub(d.x,d.y),c=PAL[d.c];c2.fillStyle=d.c>=P.fire&&d.c<P.fire+4?(d.l>.5?'#fff0a0':'#ff9a2a'):`rgb(${c})`;c2.fillRect(x|0,y|0,3,3)}
 for(const o of pops)if(o.b&&o.l>0){const q=1-o.l,[x,y]=sub(o.x,o.y);for(let i=0;i<11;i++){const a=i*2.4+o.x,R=o.r*2*(.25+q*.85)*(i?hs(i,o.x|0)*.5+.5:0),r=o.r*(i?.62:1.05)*(1-q*q)*(.6+hs(i,3)*.5);if(r<1)continue;const Z=q+hs(i,o.y|0)*.25;c2.fillStyle=Z<.22?'#fffbe0':Z<.42?'#ffd860':Z<.62?'#ff8f2a':Z<.8?'#a8382c':'#4a3450';c2.beginPath();c2.arc(x+Math.cos(a)*R,y+Math.sin(a)*R-q*8,r,0,7);c2.fill()}}
 // havadaki zerreler
 const b0=W.gok(p.x)<.5?W.on:W.bio;if(!calm){while(motes.length<46)motes.push({x:Math.random()*vw,y:Math.random()*vh,s:Math.random()});const mc=[['#ffe07a','#d9763a'],['#ffe0a0','#e8b070'],['#ffffff','#dcecff'],['#ff8f2a','#ffc860']][b0];for(const m of motes){const vx=[-9,-60,-16,-6][b0],vy=[10,3,26,-22][b0];m.x+=(vx*(.5+m.s)+Math.sin(an*1.5+m.s*40)*9)*dt*slow-(kx-(m.k??kx))*2*(.6+m.s*.6);m.k=kx;m.y+=vy*(.5+m.s)*dt*slow;m.x=(m.x%vw+vw)%vw;m.y=(m.y%vh+vh)%vh;c2.fillStyle=mc[m.s>.5?0:1];const z=m.s>.75?2:1;c2.fillRect(m.x|0,m.y|0,z,z)}}
 if(aim&&aim.v&&!W.dead){let[x,y]=W.muzzle(pa),[vx,vy]=aim.v;const R=(9+2.2*(W.up.buyuk||0))*2;for(let q=0;q<130;q++){x+=vx/60;y+=vy/60;vy+=70/60;const[a,b]=sub(x,y);if(W.solid(x,y)){c2.fillStyle='#ffffff';for(let i=0;i<24;i++)if((i+(an*8|0))%3){const t=i/24*6.283;c2.fillRect(a+Math.cos(t)*R-1|0,b+Math.sin(t)*R-1|0,2,2)}c2.fillStyle='#ff6a4a';c2.fillRect(a-2|0,b-2|0,5,5);break}if((q+(an*20|0))%4===0){c2.fillStyle='#ffffff';const z=q<40?3:2;c2.fillRect(a|0,b|0,z,z)}}}
 // GPU
 const T=(u,t,n)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t);if(u)gl.uniform1i(u,n)};let u=G.main.u;gl.useProgram(G.main.p);gl.bindFramebuffer(gl.FRAMEBUFFER,G.a.b);gl.viewport(0,0,vw,vh);
 T(u.uT,G.tT,0);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,TW,TH,gl.RG,gl.UNSIGNED_BYTE,cells);T(u.uL,G.tL,1);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,lw,lh,gl.RG,gl.UNSIGNED_BYTE,lbuf);T(u.uS,G.tS,2);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,spr);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);T(u.uP,G.pal,3);
 const f=W.gok(p.x),K1=SKY[W.bio+(W.k%2?4:0)],K0=f<1?SKY[W.on+(W.k%2?0:4)]:K1,K=f<1?K1.map((c,i)=>c.map((v,j)=>K0[i][j]+(v-K0[i][j])*f)):K1,hor=(148-camY)*2;
 gl.uniform2f(u.uR,vw,vh);gl.uniform2f(u.uCam,camX*2,camY*2);gl.uniform2f(u.uOrg,ox,oy);gl.uniform2f(u.uLO,lx,ly);gl.uniform2f(u.uLS,lw,lh);gl.uniform2f(u.uSun,Math.floor(vw*.7),Math.floor(Math.max(vh*.14,hor*.56)));gl.uniform1f(u.uTime,an%1000);gl.uniform1f(u.uHor,hor);gl.uniform1f(u.uStorm,W.storm*2);gl.uniform1f(u.uF,f);gl.uniform1f(u.uRage,W.rageT>0?Math.min(1,W.rageT*2):0);gl.uniform1i(u.uB,f<1?W.on:W.bio);gl.uniform1i(u.uB1,W.bio);gl.uniform3fv(u.uK,new Float32Array(K.flat().map(v=>v/255)));gl.drawArrays(gl.TRIANGLES,0,3);
 u=G.blur.u;gl.useProgram(G.blur.p);const B=(s,d,x,y,m)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,d.b);gl.viewport(0,0,d.w,d.h);T(u.uT,s.t,0);gl.uniform2f(u.uD,x/s.w,y/s.h);gl.uniform1f(u.uM,m);gl.drawArrays(gl.TRIANGLES,0,3)};B(G.a,G.c,1.5,0,1);B(G.c,G.b,0,1,0);B(G.b,G.d,2,0,0);B(G.d,G.e,0,1,0);B(G.e,G.d,1.6,0,0);B(G.d,G.e,0,1.6,0);
 u=G.end.u;gl.useProgram(G.end.p);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);T(u.uT,G.a.t,0);T(u.uB1,G.b.t,1);T(u.uB2,G.e.t,2);gl.uniform2f(u.uR,vw,vh);const wv=new Float32Array(16);if(!calm)pops.filter(o=>o.b).slice(-4).forEach((o,i)=>{const[x,y]=sub(o.x,o.y);wv.set([x,vh-y,o.r*2*(.6+(1-o.l)*2.4),Math.max(0,o.l)*Math.min(1,o.r/12)],i*4)});gl.uniform4fv(u.uW,wv);gl.uniform3f(u.uFl,flash*.55,flash*.08,flash*.1);gl.drawArrays(gl.TRIANGLES,0,3);
 // yazılar
 g.clearRect(0,0,VW,VH);if(!demo){g.textAlign='center';for(const o of pops)if(o.t){g.font=`400 ${o.s*1.15}px "Jersey 15","Courier New",monospace`;const hw=g.measureText(o.t).width/2+12,x=Math.max(hw,Math.min(VW-hw,(o.x-camX)*S)),y=(o.y-camY-16)*S-(1-o.l)*34;g.globalAlpha=Math.min(1,Math.max(0,o.l*3));g.font=`400 ${o.s*1.15}px "Jersey 15","Courier New",monospace`;g.lineWidth=7;g.lineJoin='round';g.strokeStyle='#1c1030';g.fillStyle=o.c||'#fff1d6';g.strokeText(o.t,x,y);g.fillText(o.t,x,y);g.globalAlpha=1}
  if(!W.dead)uyari();if(p.load>0&&!W.dead){const x=(p.x-camX-8)*S,y=(p.y-camY+5)*S;g.fillStyle='#1c1030';g.fillRect(x-3,y-3,16*S+6,11);g.fillStyle='#ffc23a';g.fillRect(x,y,16*S*Math.max(0,1-p.load/.95),5)}
  if(aim){const n=9;for(let i=1;i<n;i++){const t=i/n;g.fillStyle='#fff1d6';const z=3+t*4;g.fillRect(aim.x+(aim.cx-aim.x)*t-z/2,aim.y+(aim.cy-aim.y)*t-z/2,z,z)}g.fillStyle='#1c1030';g.fillRect(aim.cx-19,aim.cy-19,38,38);g.fillStyle='#e2402f';g.fillRect(aim.cx-15,aim.cy-15,30,30);g.fillStyle='#ff8f70';g.fillRect(aim.cx-15,aim.cy-15,30,5)}}
 camX=kx;camY=ky;
}
