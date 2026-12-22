/* main.js : ferme de dragons en 3D isométrique (lot 1) : élevage, transport, vente, hors ligne, sauvegarde. */
(function(){'use strict';
const FB=window.FB,C=FB.CFG,Au=FB.Au,P=C.pal,$=id=>document.getElementById(id);
const cv=$('gl'),fx=$('fx'),f2=fx.getContext('2d');let R=null;
try{R=FB.Renderer(cv,8000)}catch(e){console.error(e)}
if(!R){$('err').hidden=false;return}
let S=FB.Save.load(),cur=null,T=0,stock=0,stockCap=50,shipAcc=0,rateShown=0,shk=0,paused=false,mode=1,tapC=0,tapT=-9,batT=40,penR=5,lastVP=null,rowT=0,eggAnim=0,shownM=S.money,mk=0,warnS='';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),NAMES=['K','M','B','T','Qa','Qi','Sx','Sp','Oc','No','Dc'];
/* Nombres : 1,2K / 3,4M / Qa / Qi … puis notation scientifique (doubles : jusqu'à 1e308) */
function fmt(n){if(!isFinite(n))return'∞';if(n<1000)return n<10?(+n.toFixed(2)).toString().replace('.',','):Math.floor(n)+'';
 const e=Math.floor(Math.log10(n)/3);if(e>NAMES.length)return n.toExponential(2).replace('.',',').replace('e+','e');return(+(n/Math.pow(1000,e)).toFixed(2)+NAMES[e-1]).toString().replace('.',',')}
const dur=s=>s>=3600?Math.floor(s/3600)+' h '+String(Math.floor(s%3600/60)).padStart(2,'0'):Math.max(1,Math.floor(s/60))+' min';
/* ---------- Formules de jeu ---------- */
function stats(lv,pm){const cap=C.nestCap*Math.pow(2,lv.nest),cc=C.cart.cap*Math.pow(C.cart.capG,lv.cap),trip=Math.max(1.2,C.cart.trip*Math.pow(C.cart.tripG,lv.spd)),carts=1+lv.carts;
 return{cap,cc,trip,carts,val:Math.pow(C.valG,lv.val),ship:carts*cc/trip,layOne:C.lay*Math.pow(C.layG,lv.lay)*(1+C.plumeBonus*pm)}}
function income(lv,n,boost){const s=stats(lv,S.plumes);return Math.min(Math.min(n,s.cap)*s.layOne*(boost?2:1),s.ship)*s.val}   // œufs vendus/s × valeur
cur=stats(S.lv,S.plumes);
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const r0=rng(11),trees=[],clouds=[];
for(let i=0;i<46;i++){const a=r0()*6.283,d=36+r0()*50,x=Math.cos(a)*d,z=Math.sin(a)*d;if(x>0&&Math.abs(z)<8)continue;trees.push({x,z,h:2+r0()*2})}
for(let i=0;i<8;i++)clouds.push({x:(r0()*2-1)*90,y:30+r0()*10,z:(r0()*2-1)*90,s:6+r0()*5});
const mkp=n=>Array.from({length:n},()=>({a:0})),parts=mkp(150),fl=mkp(24),get=p=>{for(const o of p)if(!o.a)return o;return null};
const cam={x:0,z:0,d:40,yaw:.785,pit:-.62,auto:true};
/* ---------- Effets ---------- */
function floater(txt,col,x,y,z){const o=get(fl);if(!o)return;o.a=1;o.txt=txt;o.col=col;o.l=1.2;o.sc=z===undefined;o.x=x;o.y=y;o.z=z}
function burst(x,y,z,col,n){if(S.opts.calm)n=Math.ceil(n/2);for(let i=0;i<n;i++){const o=get(parts);if(!o)return;const a=Math.random()*6.28,s=3+Math.random()*3;o.a=1;o.x=x;o.y=y;o.z=z;o.vx=Math.cos(a)*s;o.vz=Math.sin(a)*s;o.vy=4+Math.random()*4;o.l=.8+Math.random()*.5;o.col=col}}
function banner(t){const e=$('banner');e.textContent=t;e.className='';void e.offsetWidth;e.className='show'}
function save(){FB.Save.save(S)}
/* ---------- Achats : ×1 / ×10 / ×100 / max, suggestion du meilleur achat ---------- */
const lvl=r=>r.id==='dragon'?S.dragons-1:S.lv[r.id];
const lim=r=>r.id==='dragon'?Math.floor(cur.cap)-S.dragons:r.max-S.lv[r.id];
const costK=(r,k)=>r.base*Math.pow(r.g,lvl(r))*(Math.pow(r.g,k)-1)/(r.g-1);
function kFor(r){const L=lim(r);if(L<=0)return 0;if(mode>0)return Math.min(mode,L);const c0=r.base*Math.pow(r.g,lvl(r));return clamp(Math.floor(Math.log(1+S.money*(r.g-1)/c0)/Math.log(r.g)),1,L)}
function bestRow(){const s=cur,n=Math.max(1,Math.min(S.dragons,s.cap)),nest=C.rows[1];if(S.dragons>=Math.floor(s.cap)&&lim(nest)>0)return nest;
 const prod=n*s.layOne*(S.boostT>0?2:1)<=s.ship;let b=null,br=Infinity;   // côté qui limite : ponte ou transport ?
 C.rows.forEach(r=>{if(lim(r)<=0||r.id==='nest')return;let f=1;
  if(r.id==='dragon')f=prod?1+1/n:1;else if(r.id==='lay')f=prod?C.layG:1;else if(r.id==='val')f=C.valG;else if(r.id==='cap')f=prod?1:C.cart.capG;else if(r.id==='spd')f=prod?1:1/C.cart.tripG;else if(r.id==='carts')f=prod?1:(s.carts+1)/s.carts;
  const g=Math.log(f);if(g<=0)return;const ratio=costK(r,1)/g;if(ratio<br){br=ratio;b=r}});return b}
function rowsRefresh(){const best=bestRow();C.rows.forEach(r=>{const b=$('r_'+r.id),k=kFor(r),c=k?costK(r,k):0,ok=k&&S.money>=c,
  lv=r.id==='dragon'?fmt(S.dragons)+'/'+fmt(cur.cap):'niv '+S.lv[r.id]+'/'+r.max;
  b.className=(ok?'ok ':'')+(best===r?'best':'');
  b.innerHTML='<span class="ic">'+r.icon+'</span><span class="tx"><b>'+r.name+'</b> · '+lv+(best===r?' ⭐':'')+'<br><small>'+r.desc+'</small></span><span class="pr">'+
   (k?(ok?'▶ ':'🔒 ')+'×'+fmt(k)+'<br>'+fmt(c)+' 🪙':(r.id==='dragon'?'Nids pleins':'MAX'))+'</span>'});
 const bt=$('boost');bt.textContent=S.boostT>0?'🔥 Souffle actif : '+Math.ceil(S.boostT)+' s':'🔥 Souffle de braise : ponte ×2 pendant 60 s (1 ✨)';bt.disabled=S.sparks<1&&S.boostT<=0}
function buy(r){const k=kFor(r);if(!k)return;const c=costK(r,k);if(S.money<c){Au.tone(150,.12,'square',.08);return}
 S.money-=c;if(r.id==='dragon')S.dragons+=k;else S.lv[r.id]+=k;cur=stats(S.lv,S.plumes);
 Au.buy();Au.buzz(15);if(!S.opts.calm)shk=.12;burst(0,1,0,P.gold,14);banner(r.icon+' '+r.name+(r.id==='dragon'?' ×'+k:' niveau '+S.lv[r.id]+' !'));
 while(S.ms<C.ms.length&&S.dragons>=C.ms[S.ms].n){S.sparks+=C.ms[S.ms].s;setTimeout(()=>{banner('✨ +'+C.ms[S.ms-1].s+' étincelle(s) ! '+C.ms[S.ms-1].n+' dragons');Au.fan()},900);S.ms++}
 rowsRefresh();save()}
C.rows.forEach(r=>{const b=document.createElement('button');b.id='r_'+r.id;b.onclick=()=>buy(r);$('rows').appendChild(b)});
document.querySelectorAll('#modes button').forEach(b=>b.onclick=()=>{mode=+b.dataset.m;document.querySelectorAll('#modes button').forEach(x=>x.classList.toggle('on',x===b));rowsRefresh()});
document.querySelector('#modes button').classList.add('on');
$('boost').onclick=()=>{if(S.sparks<1)return;S.sparks--;S.boostT=Math.min(600,S.boostT+60);Au.fan();banner('🔥 Souffle de braise !');rowsRefresh();save()};
/* ---------- Tap : produire plus vite ---------- */
$('egg').addEventListener('pointerdown',e=>{e.preventDefault();Au.unlock();const n=T-tapT<1.2?tapC+1:1;tapC=n;tapT=T;
 const eggs=C.tapEggs+Math.min(S.dragons,cur.cap)*cur.layOne*C.tapPct;stock=Math.min(stockCap,stock+eggs);
 Au.tone(330*Math.pow(2,([0,2,4,7,9][n%5]+12*(Math.floor(n/5)%3))/12),.08,'triangle',.18);Au.buzz(8);eggAnim=1;if(!S.opts.calm)shk=Math.max(shk,.04);
 floater('+'+fmt(eggs)+' 🥚','#fff1d6',e.clientX,e.clientY-40);burst(penCenter().x,1,penCenter().z,P.stem,4)});
const penCenter=()=>({x:0,z:0});
/* ---------- Caméra : glisser = déplacer, pincer = zoom ---------- */
const ptr=new Map();let pd=0;const pdist=()=>{const a=[...ptr.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)};
cv.addEventListener('pointerdown',e=>{Au.unlock();ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});try{cv.setPointerCapture(e.pointerId)}catch(_){}if(ptr.size===2)pd=pdist()});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 if(ptr.size===1){const k=cam.d*.0022,fx_=-Math.sin(cam.yaw),fz_=-Math.cos(cam.yaw),rx=Math.cos(cam.yaw),rz=-Math.sin(cam.yaw),L=penR+45;
  cam.x=clamp(cam.x+fx_*dy*k-rx*dx*k,-L,L);cam.z=clamp(cam.z+fz_*dy*k-rz*dx*k,-L,L);cam.auto=false}
 else if(ptr.size===2){const d=pdist();if(pd>0)cam.d=clamp(cam.d*pd/d,20,170);pd=d;cam.auto=false}});
const pe=e=>{ptr.delete(e.pointerId);pd=0};cv.addEventListener('pointerup',pe);cv.addEventListener('pointercancel',pe);
/* ---------- Hors ligne ---------- */
function offline(){const now=Date.now(),el=Math.min((now-S.t)/1000,C.offMax);if(el<30)return;
 const s=stats(S.lv,S.plumes),g=Math.min(Math.min(S.dragons,s.cap)*s.layOne,s.ship)*s.val*el*C.offRate;S.money+=g;S.total+=g;S.all+=g;S.t=now;
 if(g>0)setTimeout(()=>banner('☀️ Bon retour ! +'+fmt(g)+' 🪙 en '+dur(el)),600)}
/* ---------- Événement aléatoire : chauve-souris cadeau ---------- */
function bat(){const b=$('bat');b.hidden=false;b.style.top=(18+Math.random()*25)+'vh';b.style.animation='none';void b.offsetWidth;b.style.animation='';}
$('bat').onclick=()=>{$('bat').hidden=true;const g=Math.max(50,income(S.lv,S.dragons,S.boostT>0)*60);S.money+=g;S.total+=g;S.all+=g;Au.fan();Au.buzz(30);banner('🦇 Cadeau : +'+fmt(g)+' 🪙');shk=.2};
$('bat').addEventListener('animationend',()=>{$('bat').hidden=true});
/* ---------- Mise à jour ---------- */
const prev=[0,0,0,0,0,0];
function update(dt){T+=dt;cur=stats(S.lv,S.plumes);
 const boost=S.boostT>0,lay=Math.min(S.dragons,cur.cap)*cur.layOne*(boost?2:1);if(boost)S.boostT=Math.max(0,S.boostT-dt);
 stockCap=Math.max(50,cur.ship*20);stock=Math.min(stockCap,stock+lay*dt);
 const sh=Math.min(stock,cur.ship*dt);stock-=sh;const g=sh*cur.val;S.money+=g;S.total+=g;S.all+=g;shipAcc+=g;rateShown+=(g/dt-rateShown)*Math.min(1,dt*2);
 for(let j=0;j<cur.carts;j++){const ph=(T/cur.trip+j/cur.carts)%1;if(prev[j]<.5&&ph>=.5){floater('+'+fmt(shipAcc)+' 🪙','#ffd23f',penR+31,3,0);burst(penR+31,2,0,P.gold,8);Au.tone(700+j*60,.07,'sine',.07);mk=1;shipAcc=0}prev[j]=ph}
 batT-=dt;if(batT<=0){batT=45+Math.random()*45;bat()}
 for(const o of parts){if(!o.a)continue;o.vy-=14*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.l-=dt;if(o.y<0){o.y=0;o.vy*=-.3}if(o.l<=0)o.a=0}
 for(const o of fl){if(!o.a)continue;o.l-=dt;if(o.sc)o.y-=40*dt;else o.y+=2*dt;if(o.l<=0)o.a=0}
 shk=Math.max(0,shk-dt*.6);mk=Math.max(0,mk-dt*4);shownM+=(S.money-shownM)*Math.min(1,dt*8);
 if(eggAnim>0){eggAnim=Math.max(0,eggAnim-dt*6);$('egg').style.transform='scale('+(1+.16*eggAnim)+','+(1-.16*eggAnim)+')'}
 const w=S.dragons>=Math.floor(cur.cap)?'⚠ Nids pleins : agrandis-les':(stock>=stockCap*.9&&lay>cur.ship?'⚠ Transport saturé : améliore les charrettes':'');if(w!==warnS){warnS=w;$('warn').textContent=w}
 $('money').textContent='🪙 '+fmt(shownM);$('rate').textContent='⚡ '+fmt(rateShown)+' 🪙/s';$('drag').textContent='🐉 '+fmt(S.dragons)+' / '+fmt(cur.cap);$('spark').textContent='✨ '+S.sparks;
 $('chips').innerHTML=boost?'<div>🔥 ×2 ponte · '+Math.ceil(S.boostT)+' s</div>':'';
 rowT-=dt;if(rowT<=0){rowT=.5;rowsRefresh()}}
/* ---------- Rendu : monde isométrique, foule instanciée ---------- */
const COLS=[[.9,.32,.3],[.35,.62,.92],[.42,.8,.42],[.96,.72,.22]];
function visible(n,calm){const m=calm?500:1500;return n<=300?n:Math.min(m,300+Math.floor(Math.pow(n-300,.62)))}   // nombre affiché plafonné, croissant avec le vrai nombre
function render(){const k=(Math.sin(T/C.dayLen*6.283)+1)/2*.6,sky=P.sky.map((v,i)=>v+(P.dusk[i]-v)*k),lum=1-k*.4,calm=S.opts.calm,s=cur;
 const n=Math.min(S.dragons,s.cap),vis=visible(Math.max(1,n),calm),pr=4+Math.sqrt(vis)*.62,fe=pr+2.4;penR=pr;
 if(cam.auto){const want=Math.max(34,fe*3.4);cam.d+=(want-cam.d)*.04;cam.x+=(fe*.45-cam.x)*.04;cam.z+=(0-cam.z)*.04}
 R.begin();R.box(0,-.5,0,400,1,400,P.grass);R.box(0,.0,0,fe*2,.06,fe*2,P.pen);
 const nf=Math.ceil(fe*2/1.5),st=fe*2/nf;for(let i=0;i<=nf;i++){const t=-fe+i*st;R.box(t,.35,-fe,.18,.7,.18,P.wood);R.box(t,.35,fe,.18,.7,.18,P.wood);R.box(-fe,.35,t,.18,.7,.18,P.wood);if(Math.abs(t)>2.2)R.box(fe,.35,t,.18,.7,.18,P.wood)}
 R.box(0,.55,-fe,fe*2,.08,.08,P.wood);R.box(0,.55,fe,fe*2,.08,.08,P.wood);R.box(-fe,.55,0,.08,.08,fe*2,P.wood);
 const m=Math.min(8,1+S.lv.nest);for(let i=0;i<m;i++){const x=(i-(m-1)/2)*7,z=-fe-3.4;R.box(x,1.3,z,5.6,2.6,3.8,P.stem);R.box(x,2.85,z,6.2,.5,4.4,P.roof);R.box(x,.9,z+1.95,1.6,1.8,.12,P.dark);R.box(x+2.2,1.7,z+1.95,.9,.9,.12,P.gold)}
 R.box(fe+14,.03,0,28,.06,2.8,P.road);
 const mx=fe+30,sq=1+mk*.15;R.box(mx,.7,0,3.4,1.4,2.4,P.wood);R.box(mx-1.5,2,-1,.2,3,.2,P.wood);R.box(mx-1.5,2,1,.2,3,.2,P.wood);R.box(mx,3.6*sq-.3,0,4,.35,3.2,P.cap);R.box(mx,1.5,1.3,3,.8,.1,P.gold);
 for(let j=0;j<s.carts;j++){const ph=(T/s.trip+j/s.carts)%1,tt=ph<.5?ph*2:2-ph*2,x=fe+1.5+tt*(mx-fe-4),z=-.9+(j%3)*.9,ti=Math.min(4,Math.floor(S.lv.cap/4)),sc=1+.18*ti;
  R.box(x,.5*sc,z,1.5*sc,.5*sc,.9*sc,P.wood);R.box(x-.5,.2,z+.5*sc,.4,.4,.15,P.dark);R.box(x+.5,.2,z+.5*sc,.4,.4,.15,P.dark);R.box(x-.5,.2,z-.5*sc,.4,.4,.15,P.dark);R.box(x+.5,.2,z-.5*sc,.4,.4,.15,P.dark);
  if(ph<.5&&stock>1)for(let q=0;q<3;q++)R.box(x-.4+q*.4,.9*sc,z,.32,.38,.32,P.stem)}
 for(const t of trees){R.box(t.x,t.h*.3,t.z,.6,t.h*.6,.6,P.wood);R.box(t.x,t.h*.6+.8,t.z,2.6,1.8,2.6,P.leaf,0,calm?0:.05);R.box(t.x,t.h*.6+2,t.z,1.6,1.4,1.6,P.leaf,0,calm?0:.08)}
 for(const c of clouds){c.x+=.01;if(c.x>100)c.x=-100;R.box(c.x,c.y,c.z,c.s*1.6,c.s*.5,c.s,[1,1,1])}
 for(let i=0;i<vis;i++){const r=Math.sqrt(i+.5)*.62,a=i*2.399,p1=T*.7+i*1.3,p2=T*.6+i*2.1,x=Math.cos(a)*r+Math.sin(p1)*.4,z=Math.sin(a)*r+Math.cos(p2)*.4,h=Math.atan2(Math.cos(p1)*.28,-Math.sin(p2)*.24),c=COLS[(i*7)%4],y=.32+Math.abs(Math.sin(T*3+i))*.04;
  R.box(x,y,z,.5,.4,.8,c,h);R.box(x+Math.sin(h)*.5,y+.28,z+Math.cos(h)*.5,.32,.32,.34,c,h);R.box(x,y+.3,z,1,.05,.3,[c[0]*.8,c[1]*.8,c[2]*.8],h)}
 for(const o of parts)if(o.a)R.box(o.x,o.y,o.z,.2,.2,.2,o.col);
 const fw=[-Math.sin(cam.yaw)*Math.cos(cam.pit),Math.sin(cam.pit),-Math.cos(cam.yaw)*Math.cos(cam.pit)],sh=calm?0:shk,
  e=[cam.x-fw[0]*cam.d+(Math.random()-.5)*sh*cam.d*.1,-fw[1]*cam.d+(Math.random()-.5)*sh*cam.d*.1,cam.z-fw[2]*cam.d];
 lastVP=FB.M.mul(FB.M.persp(.6,cv.width/cv.height,2,700),FB.M.view(e[0],e[1],e[2],cam.yaw,cam.pit));
 R.draw(lastVP,T,e,sky,lum,cam.d*1.5,cam.d*3);overlay()}
function overlay(){const w=innerWidth,h=innerHeight;f2.clearRect(0,0,w,h);f2.textAlign='center';f2.font='800 22px ui-rounded,system-ui';f2.lineWidth=6;f2.lineJoin='round';f2.strokeStyle='#2b3a4a';
 for(const o of fl)if(o.a){let x=o.x,y=o.y;if(!o.sc){const p=FB.M.proj(lastVP,o.x,o.y,o.z,w,h);if(!p)continue;x=p[0];y=p[1]}
  f2.globalAlpha=Math.min(1,o.l*2);f2.strokeText(o.txt,x,y);f2.fillStyle=o.col;f2.fillText(o.txt,x,y)}f2.globalAlpha=1}
/* ---------- Navigation et réglages ---------- */
function ov(id,show){$(id).hidden=!show;paused=!$('set').hidden}
$('nFarm').onclick=()=>{cam.auto=true;Au.tone(400,.06,'triangle',.1)};
$('nRes').onclick=()=>banner('🔬 Recherche : lot 2');$('nMis').onclick=()=>banner('📜 Missions : lot 2');
$('nSet').onclick=()=>{Au.unlock();$('msg').textContent='';ov('set',true)};$('setX').onclick=()=>ov('set',false);
function opts(){const o=S.opts;Au.set(o.vol,o.mute);$('rVol').value=o.vol;$('tMute').textContent='Son : '+(o.mute?'coupé':'activé');$('tCalm').textContent='Économie d’énergie + animations réduites : '+(o.calm?'OUI':'NON');resize()}
$('rVol').oninput=e=>{S.opts.vol=+e.target.value;opts()};$('tMute').onclick=()=>{S.opts.mute=!S.opts.mute;opts();save()};$('tCalm').onclick=()=>{S.opts.calm=!S.opts.calm;opts();save()};
$('ex').onclick=()=>{save();const c=$('code');c.value=FB.Save.exp(S);c.focus();c.select();$('msg').textContent='Copie ce code et garde-le.'};
$('im').onclick=()=>{try{FB.Save.save(FB.Save.imp($('code').value));location.reload()}catch(e){$('msg').textContent='Code invalide.'}};
function resize(){const calm=S.opts.calm,d=Math.min(devicePixelRatio||1,calm?1:2),sc=calm?.75:1;R.size(innerWidth*d*sc|0,innerHeight*d*sc|0);fx.width=innerWidth*d|0;fx.height=innerHeight*d|0;f2.setTransform(d,0,0,d,0,0)}
addEventListener('resize',resize);
/* ---------- Boucle, pause, démarrage ---------- */
let last=0,run=true;
function frame(ts){if(!run)return;window.FBready=true;requestAnimationFrame(frame);if(S.opts.calm&&ts-last<32)return;
 const dt=Math.min((ts-last)/1000,.05);last=ts;if(!paused)update(dt);render()}
document.addEventListener('visibilitychange',()=>{if(document.hidden){run=false;save()}else if(!run){run=true;offline();last=performance.now();requestAnimationFrame(frame)}});
addEventListener('pagehide',save);setInterval(save,C.saveEvery*1000);
(function(){const c=document.createElement('canvas');c.width=c.height=180;const x=c.getContext('2d');x.fillStyle='#9be0ff';x.fillRect(0,0,180,180);x.fillStyle='#fff1d6';x.strokeStyle='#2b3a4a';x.lineWidth=8;x.beginPath();x.ellipse(90,96,42,56,0,0,6.283);x.fill();x.stroke();x.fillStyle='#ff5a5f';x.beginPath();x.arc(90,100,16,0,6.283);x.fill();$('ti').href=c.toDataURL('image/png')})();
offline();opts();rowsRefresh();
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
requestAnimationFrame(t=>{last=t;requestAnimationFrame(frame)});
})();
