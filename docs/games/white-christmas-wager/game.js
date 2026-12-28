(() => {
'use strict';
const H=600, GROUND=530, CAP=396, CAP_W=50, DURATION=75, POT=1000;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const money=n=>'£'+Math.round(n).toLocaleString('en-GB');
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
class Game{
 constructor(w=960,random=Math.random){this.random=random;this.reset(w)}
 reset(w=this.w){this.w=w;this.x=w/2;this.target=this.x;this.time=DURATION;this.cash=POT;this.caught=0;this.missed=0;this.combo=0;this.maxCombo=0;this.flakes=[];this.snow=[];this.fx=[];this.spawn=.35;this.wind=0;this.elapsed=0;this.status='playing';this.finished=false;this.catchFlash=0;this.missFlash=0;this.speed=0;}
 resize(w){const s=w/this.w;this.x=clamp(this.x*s,55,w-55);this.target=clamp(this.target*s,55,w-55);for(const a of [...this.flakes,...this.snow,...this.fx])a.x*=s;this.w=w}
 addFlake(){const r=this.random;const phase=1-this.time/DURATION;this.flakes.push({x:45+r()*(this.w-90),y:-15,vy:104+r()*58+phase*91,r:5+r()*4,phase:r()*6.28,drift:(r()-.5)*24,heavy:r()<.10+phase*.12});}
 tick(dt,dir=0){
  if(this.status!=='playing')return;
  this.elapsed+=dt;this.time=Math.max(0,DURATION-this.elapsed);let t=1-this.time/DURATION;
  this.wind=t>.24?Math.sin(this.elapsed*.36)*Math.min(100,24+t*85):0;
  if(dir)this.target=clamp(this.target+dir*660*dt,55,this.w-55);
  const prev=this.x;this.x+=clamp(this.target-this.x,-720*dt,720*dt);this.speed=(this.x-prev)/dt;
  this.catchFlash=Math.max(0,this.catchFlash-dt);this.missFlash=Math.max(0,this.missFlash-dt);
  if(this.time>0){this.spawn-=dt;while(this.spawn<=0){this.addFlake();this.spawn+=Math.max(.27,.95-t*.68)*(.76+this.random()*.48)}}
  for(let i=this.flakes.length-1;i>=0;i--){const f=this.flakes[i],old=f.y;f.x+=dt*(this.wind+f.drift+Math.sin(this.elapsed*2+f.phase)*17);if(f.x<14){f.x=14;f.drift=Math.abs(f.drift)+12}if(f.x>this.w-14){f.x=this.w-14;f.drift=-Math.abs(f.drift)-12}f.y+=f.vy*dt;
   if(old<CAP+6&&f.y>=CAP-3&&Math.abs(f.x-this.x)<CAP_W+f.r){this.caught++;this.combo++;this.maxCombo=Math.max(this.maxCombo,this.combo);this.catchFlash=.24;this.fx.push({x:f.x,y:CAP-10,t:.75,text:this.combo%5===0?this.combo+' STREAK!':'✦',good:true});this.flakes.splice(i,1);continue}
   if(f.y>GROUND-5){const loss=f.heavy?20:10;this.cash=Math.max(0,this.cash-loss);this.missed++;this.combo=0;this.missFlash=.3;this.snow.push({x:f.x,y:GROUND-3-this.random()*6,r:f.r+this.random()*5});this.fx.push({x:f.x,y:GROUND-18,t:.85,text:'−£'+loss,good:false});this.flakes.splice(i,1)}
  }
  for(const f of this.fx){f.t-=dt;f.y-=dt*43}this.fx=this.fx.filter(f=>f.t>0);
  if(this.cash<=0||(!this.time&&!this.flakes.length)){this.status='over';this.finished=this.cash>0;}
 }
}
function art(ctx,w,g,frame=0){
 const c=ctx;const rect=(x,y,ww,hh,fill)=>{c.fillStyle=fill;c.fillRect(x,y,ww,hh)},ellipse=(x,y,rx,ry,fill,stroke,width=2)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}},path=(pts,fill,stroke,width=2)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineJoin='round';c.stroke()}},line=(pts,color,width=2)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke()},text=(s,x,y,size,color,font='Georgia',align='center')=>{c.fillStyle=color;c.font='bold '+size+'px '+font;c.textAlign=align;c.fillText(s,x,y)};
 const r=rng(777);let sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#183449');sky.addColorStop(.56,'#547489');sky.addColorStop(1,'#91a8b0');rect(0,0,w,H,sky);
 // Soft moon and distant snow-covered chimneys.
 const mx=w*.80;let halo=c.createRadialGradient(mx,91,2,mx,91,90);halo.addColorStop(0,'#ffecb66b');halo.addColorStop(1,'#ffecb600');rect(mx-92,0,184,185,halo);ellipse(mx,91,32,32,'#f6e5bf');
 for(let i=0;i<45;i++){let x=r()*w,y=r()*300;ellipse(x,y,.5+r()*1.5,.5+r(),'#d8e5e977')}
 for(let x=-100;x<w+110;x+=72){let bh=95+r()*75;rect(x,300-bh,62,bh+130,'#406071');path([[x-8,300-bh],[x+25,275-bh],[x+70,300-bh]],'#aec3cd');rect(x+41,266-bh,10,32,'#3c5969');rect(x+13,310-bh,14,21,'#6b8b9a');}
 const shopX=w/2-127, shopY=204;
 function house(x,y,ww,body,trim,sign,shop){rect(x,y,ww,GROUND-y-20,body);for(let yy=y+15;yy<GROUND-30;yy+=16){line([[x,yy],[x+ww,yy]],'#263e4b35',1);for(let xx=x+(yy%32===0?0:16);xx<x+ww;xx+=34)line([[xx,yy],[xx,yy+15]],'#263e4b28',1)}
  path([[x-14,y+2],[x+ww*.5,y-56],[x+ww+13,y+2]],trim,'#203848',3);line([[x-14,y],[x+ww*.5,y-56],[x+ww+13,y]],'#e0edf0',9);rect(x+ww*.70,y-59,19,39,body);rect(x+ww*.70-3,y-63,25,6,'#dbe9ed');
  for(let j=0;j<2;j++){let wx=x+ww*(.19+j*.49),wy=y+24;rect(wx-3,wy-3,40,57,'#203947');let glow=c.createLinearGradient(wx,wy,wx+34,wy+50);glow.addColorStop(0,'#fbd597');glow.addColorStop(1,'#c68b55');rect(wx,wy,34,51,glow);line([[wx+17,wy],[wx+17,wy+50]],trim,3);line([[wx,wy+23],[wx+34,wy+23]],trim,3);rect(wx-5,wy+51,44,5,'#dbe7e9')}
  let sy=y+100;rect(x+4,sy,ww-8,GROUND-sy-20,trim);rect(x+2,sy-3,ww-4,37,'#162f3e');rect(x+7,sy+2,ww-14,27,shop?'#7e342b':'#314b4a');text(sign,x+ww/2,sy+21,shop?18:12,'#f6dda4');
  rect(x+12,sy+42,ww*.53,GROUND-sy-68,'#d29f60');for(let i=0;i<3;i++){let wx=x+18+i*ww*.16;rect(wx,sy+48,ww*.13,GROUND-sy-84,'#f5cd88');if(shop){rect(wx+3,sy+55,ww*.10,22,'#f6eddb');line([[wx+5,sy+61],[wx+ww*.11,sy+61]],'#856a52',1);line([[wx+5,sy+66],[wx+ww*.11,sy+66]],'#856a52',1)}}
  rect(x+ww*.65,sy+41,ww*.27,GROUND-sy-61,'#203744');rect(x+ww*.68,sy+48,ww*.21,Math.min(45,GROUND-sy-75),'#b78e5d');ellipse(x+ww*.86,GROUND-45,2.5,2.5,'#dcb570');line([[x+5,sy-1],[x+ww-4,sy-1]],'#e2e9e7',5);
 }
 for(let i=-4;i<=4;i++){if(i===0)continue;let x=shopX+i*177+(i>0?77:0);house(x,222+(i%2)*14,177,i%2?'#8e5f53':'#6c7d79',i%2?'#30564e':'#59433e',i%2?'THE BAKERY':'HIGH STREET',false)}
 house(shopX,shopY,254,'#8c6760','#2a4d48','B. LUCKY · BOOKMAKER',true);
 // Festive garland and bulbs.
 for(let i=0;i<24;i++){let x=shopX+12+i*10,y=shopY+102+Math.sin(i*.64)*6;ellipse(x,y,7,4,'#244c38');if(i%3===0)ellipse(x,y+3,3,3,i%2?'#f6c36b':'#be4a3b')}
 rect(0,GROUND-19,w,25,'#d6e3e5');rect(0,GROUND+5,w,6,'#546f78');rect(0,GROUND+11,w,H-GROUND-11,'#657c86');
 for(let row=0;row<3;row++){const yy=GROUND+13+row*21;line([[0,yy],[w,yy]],'#455f6b',1);for(let x=-40+(row%2)*31;x<w;x+=64)line([[x,yy],[x-8,yy+19]],'#455f6b',1)}
 for(let i=0;i<45;i++){const x=r()*w,y=GROUND+13+r()*58;ellipse(x,y,8+r()*23,1+r()*2,'#9cb2b980')}
 for(const s of g.snow){ellipse(s.x,s.y,s.r*1.35,s.r*.38,'#f5f7ed');ellipse(s.x-1,s.y-1,s.r*.8,s.r*.30,'#fff')}
 // Warm street lamps.
 for(const lx of [Math.max(26,w/2-245),Math.min(w-26,w/2+245)]){let gl=c.createRadialGradient(lx,290,1,lx,290,78);gl.addColorStop(0,'#ffdc9168');gl.addColorStop(1,'#ffdc9100');rect(lx-80,210,160,160,gl);line([[lx,GROUND-7],[lx,310]],'#263b3f',7);line([[lx,GROUND-7],[lx,310]],'#6b7a76',2);ellipse(lx,GROUND-7,12,4,'#344d54');path([[lx-11,275],[lx+11,275],[lx+8,305],[lx-8,305]],'#f7d996','#233c43',3);path([[lx-15,275],[lx,263],[lx+15,275]],'#213c45');line([[lx,278],[lx,303]],'#6d6760',2)}
 // Decorative distant flakes.
 for(let i=0;i<36;i++){let x=(r()*w+frame*(4+i%4))%w,y=(r()*H+frame*(8+i%5))%GROUND;ellipse(x,y,1+r()*1.7,1+r()*1.1,'#e5f2f3a0')}
 // The bookie: bald, sheepskin coat, oversized flat cap held overhead.
 let x=g.x,walk=Math.sin(frame*15)*Math.min(10,Math.abs(g.speed||0)/70),face=g.cash<350?'worried':'happy',lean=clamp((g.speed||0)/150,-4,4);
 c.save();c.translate(x,GROUND);ellipse(0,1,36,7,'#314b5a80');
 line([[-14,-34],[-18+walk,-13],[-20+walk,-6]],'#283849',15);line([[14,-34],[18-walk,-13],[20-walk,-6]],'#283849',15);
 ellipse(-23+walk,-4,17,6,'#332d2c');ellipse(23-walk,-4,17,6,'#332d2c');
 path([[-30,-72],[-18,-88],[20,-88],[31,-70],[28,-27],[-29,-27]],'#9d6c43','#382f2e',3);
 path([[-17,-84],[-5,-57],[-14,-30],[-28,-32],[-28,-68]],'#c59b68');
 path([[17,-84],[5,-57],[14,-30],[28,-32],[28,-68]],'#c59b68');
 line([[-21,-83],[-10,-65],[-2,-57],[17,-83]],'#f0d8ad',9);line([[0,-58],[0,-31]],'#493b32',2);ellipse(6,-45,2.6,2.6,'#47382d');
 // raised arms and hands.
 line([[-24,-70],[-47,-88],[-47,-122]],'#382f2e',22);line([[24,-70],[47,-88],[47,-122]],'#382f2e',22);
 line([[-24,-70],[-47,-88],[-47,-122]],'#b68855',17);line([[24,-70],[47,-88],[47,-122]],'#b68855',17);
 line([[-47,-113],[-47,-122]],'#ecd7b2',17);line([[47,-113],[47,-122]],'#ecd7b2',17);
 ellipse(-47,-127,8,10,'#e9ab83','#774a39');ellipse(47,-127,8,10,'#e9ab83','#774a39');
 // head and expression
 c.save();c.translate(lean,-93);ellipse(-23,1,6,9,'#d89570','#734a3d');ellipse(23,1,6,9,'#d89570','#734a3d');ellipse(0,-3,24,28,'#e9ad86','#69463b',2.5);
 ellipse(-6,-21,13,6,'#f5c9a0');ellipse(-9,-4,5,6,'#fff5df');ellipse(9,-4,5,6,'#fff5df');ellipse(-8,-7,2.5,3,'#24313a');ellipse(10,-7,2.5,3,'#24313a');line([[-15,-12],[-8,-14],[-4,-12]],'#594136',2);line([[4,-12],[9,-14],[15,-12]],'#594136',2);ellipse(1,4,6,5,'#e09a73','#995f49',1);ellipse(-14,8,5,3,'#da8c70');ellipse(14,8,5,3,'#da8c70');
 if(face==='worried'){ellipse(0,15,6,5,'#673e32')}else{line([[-8,13],[-2,17],[7,13]],'#734334',2.7);line([[-6,13],[5,13]],'#fff1d8',2)}c.restore();
 const capY=CAP-GROUND;
 path([[-49,capY+1],[-40,capY+11],[-21,capY+16],[28,capY+16],[45,capY+8],[51,capY]],'#745d43','#332f2d',2.5);
 for(let i=-36;i<39;i+=9)line([[i,capY+4],[i+6,capY+12]],'#b49b77',1.2);
 ellipse(0,capY,51,9,'#3f3a36','#d1b88a',3);ellipse(0,capY,43,5,'#293746');path([[32,capY+4],[53,capY+6],[64,capY+13],[38,capY+13]],'#8b7354','#3a3430',2);
 if(g.catchFlash>0){c.globalAlpha=g.catchFlash/.24;ellipse(0,capY,48,8,'#fff6c7');c.globalAlpha=1}c.restore();
 function flake(x,y,rr,heavy,angle){c.save();c.translate(x,y);c.rotate(angle);c.strokeStyle=heavy?'#ffe1a1':'#fcffff';c.shadowColor=heavy?'#f7d58a':'#e7f9ff';c.shadowBlur=heavy?7:3;c.lineWidth=heavy?2:1.5;for(let i=0;i<6;i++){c.rotate(Math.PI/3);line([[0,0],[0,-rr]],c.strokeStyle,c.lineWidth);line([[-rr*.28,-rr*.49],[0,-rr*.73],[rr*.28,-rr*.49]],c.strokeStyle,c.lineWidth)}c.restore()}
 for(const f of g.flakes)flake(f.x,f.y,f.r*1.3,f.heavy,frame*.5+f.phase);
 for(const f of g.fx){c.globalAlpha=clamp(f.t*2,0,1);text(f.text,f.x,f.y,f.good?18:16,f.good?'#fff1b6':'#ffafa0','system-ui');c.globalAlpha=1;}
}
if(typeof module!=='undefined'&&module.exports){module.exports={Game,art,rng,CAP,GROUND,DURATION,POT};return}
const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d');
let game=new Game(),mode='menu',last=0,frame=0,scale=1,keys=new Set(),pointer=false,muted=false,ac=null,best=0;
try{best=Number(localStorage.getItem('whiteChristmasBest')||0);muted=localStorage.getItem('whiteChristmasMute')==='1'}catch{}
const bestLabel=()=>{$('best').textContent=best?money(best):'—'};
function resize(){const r=canvas.getBoundingClientRect();if(r.width<1||r.height<1)return;const dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);scale=canvas.height/H;game.resize(canvas.width/scale);}
new ResizeObserver(resize).observe(canvas);resize();
function beep(type){if(muted)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();const o=ac.createOscillator(),a=ac.createGain(),now=ac.currentTime;o.type=type==='catch'?'sine':'triangle';o.frequency.setValueAtTime(type==='catch'?850:160,now);o.frequency.exponentialRampToValueAtTime(type==='catch'?1250:75,now+.12);a.gain.setValueAtTime(.045,now);a.gain.exponentialRampToValueAtTime(.001,now+.14);o.connect(a);a.connect(ac.destination);o.start();o.stop(now+.15)}catch{}}
function hud(){$('cash').textContent=money(game.cash);$('debt').textContent=money(POT-game.cash);$('caught').textContent=game.caught;$('fundBar').style.width=100*game.cash/POT+'%';let t=Math.ceil(game.time);$('time').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');$('wind').textContent=game.time>52?'❄ LIGHT SNOW':game.time>28?'❄ STEADY SNOW '+(game.wind>15?'→':game.wind< -15?'←':''):'❄ BLIZZARD '+(game.wind>15?'→':game.wind< -15?'←':'');$('streak').textContent=game.combo>=5&&game.catchFlash>0?game.combo+' IN A ROW!':'';}
function start(){game.reset();mode='playing';$('overlay').hidden=true;$('pause').textContent='Ⅱ';$('pause').setAttribute('aria-label','Pause game');hud();beep('catch')}
function finish(){mode='over';if(game.finished&&game.cash>best){best=game.cash;try{localStorage.setItem('whiteChristmasBest',best)}catch{}}bestLabel();$('headline').innerHTML=game.finished?'Christmas <em>saved!</em>':'Snowed <em>under!</em>';$('message').textContent=game.finished?'Midnight! He’s kept some of the Christmas pot.':'The Christmas pot is empty. Looks like the punters are celebrating!';$('rules').hidden=true;$('result').hidden=false;$('result').innerHTML=money(game.cash)+' kept · '+money(POT-game.cash)+' paid out<br>'+game.caught+' caught · '+game.missed+' missed · best streak '+game.maxCombo;$('start').innerHTML='Have another go <span>→</span>';$('help').textContent='Move with ← →, mouse or touch';$('overlay').hidden=false;}
function pause(){if(mode==='playing'){mode='paused';$('headline').innerHTML='Taking a <em>breather</em>';$('message').textContent='The snow can wait a moment.';$('rules').hidden=true;$('result').hidden=true;$('start').innerHTML='Carry on <span>→</span>';$('overlay').hidden=false;$('pause').textContent='▶';$('pause').setAttribute('aria-label','Resume game');}else if(mode==='paused'){mode='playing';$('overlay').hidden=true;$('pause').textContent='Ⅱ';$('pause').setAttribute('aria-label','Pause game');}}
$('start').onclick=()=>mode==='paused'?pause():start();$('pause').onclick=pause;
function soundLabel(){$('sound').textContent=muted?'×':'♪';$('sound').setAttribute('aria-label',muted?'Unmute sound':'Mute sound')};soundLabel();$('sound').onclick=()=>{muted=!muted;soundLabel();try{localStorage.setItem('whiteChristmasMute',muted?'1':'0')}catch{}if(!muted)beep('catch')};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()}catch{}};if(!document.documentElement.requestFullscreen)$('fullscreen').hidden=true;
const move=e=>{if(mode==='playing'){let r=canvas.getBoundingClientRect();game.target=clamp((e.clientX-r.left)/r.width*game.w,55,game.w-55)}};
canvas.addEventListener('pointerdown',e=>{pointer=true;canvas.setPointerCapture(e.pointerId);move(e)});canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||pointer)move(e)});canvas.addEventListener('pointerup',()=>pointer=false);canvas.addEventListener('pointercancel',()=>pointer=false);
window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','a','d','A','D'].includes(e.key)){e.preventDefault();keys.add(e.key.toLowerCase())}if(e.key==='Escape'&&!document.fullscreenElement&&mode!=='menu'&&mode!=='over')pause()});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();pointer=false;if(mode==='playing')pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')pause()});
function loop(now){let dt=Math.min(.04,(now-last)/1000||.016);last=now;if(mode!=='paused')frame+=dt;if(mode==='playing'){let ca=game.caught,mi=game.missed;game.tick(dt,(keys.has('arrowright')||keys.has('d')?1:0)-(keys.has('arrowleft')||keys.has('a')?1:0));if(game.caught>ca)beep('catch');if(game.missed>mi)beep('miss');hud();if(game.status==='over')finish()}
 ctx.setTransform(scale,0,0,scale,0,0);art(ctx,game.w,game,frame);requestAnimationFrame(loop);}
bestLabel();hud();requestAnimationFrame(loop);
})();
