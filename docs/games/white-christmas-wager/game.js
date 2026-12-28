(() => {
'use strict';
const H=600, GROUND=530, CAP=350, CAP_W=50, DURATION=75, POT=1000;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const money=n=>'£'+Math.round(n).toLocaleString('en-GB');
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
class Game{
 constructor(w=960,random=Math.random){this.random=random;this.reset(w)}
 reset(w=this.w){this.w=w;this.x=w/2;this.target=this.x;this.time=DURATION;this.cash=POT;this.caught=0;this.missed=0;this.combo=0;this.maxCombo=0;this.flakes=[];this.snow=[];this.fx=[];this.spawn=.35;this.wind=0;this.elapsed=0;this.status='playing';this.finished=false;this.catchFlash=0;this.missFlash=0;this.speed=0;this.facing=1;this.stride=0;this.skid=0;}
 resize(w){const s=w/this.w;this.x=clamp(this.x*s,55,w-55);this.target=clamp(this.target*s,55,w-55);for(const a of [...this.flakes,...this.snow,...this.fx])a.x*=s;this.w=w}
 addFlake(){const r=this.random;const phase=1-this.time/DURATION;this.flakes.push({x:45+r()*(this.w-90),y:-15,vy:104+r()*58+phase*91,r:5+r()*4,phase:r()*6.28,drift:(r()-.5)*24,heavy:r()<.10+phase*.12});}
 tick(dt,dir=0){
  if(this.status!=='playing')return;
  this.elapsed+=dt;this.time=Math.max(0,DURATION-this.elapsed);let t=1-this.time/DURATION;
  this.wind=t>.24?Math.sin(this.elapsed*.36)*Math.min(100,24+t*85):0;
  if(dir)this.target=clamp(this.target+dir*660*dt,55,this.w-55);
  const prev=this.x;this.x+=clamp(this.target-this.x,-720*dt,720*dt);this.speed=(this.x-prev)/dt;
  if(Math.abs(this.speed)>25){const face=Math.sign(this.speed);if(face!==this.facing)this.skid=.24;this.facing=face;this.stride+=dt*(7+Math.abs(this.speed)/65);}
  this.skid=Math.max(0,this.skid-dt);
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
 const r=rng(777),ink='#172c3b';
 const moonX=w*.77;
 // Graphic, flat-colour Christmas Eve skyline.
 rect(0,0,w,H,'#233a57');rect(0,236,w,310,'#435673');
 ellipse(moonX,88,38,38,'#f7e7b7',ink,3);
 for(let i=0;i<32;i++){let x=r()*w,y=r()*235;path([[x,y-2],[x+2,y],[x,y+2],[x-2,y]],'#d6e9ed')}
 for(let x=-100;x<w+100;x+=68){let z=128+r()*80;path([[x-5,340],[x,340-z],[x+31,302-z],[x+64,340-z],[x+70,340]],'#526886',ink,2);path([[x-4,341-z],[x+31,302-z],[x+68,340-z],[x+54,337-z],[x+32,312-z],[x+8,343-z]],'#a8beca');rect(x+43,298-z,11,25,'#3b506b');}
 const shopX=w/2-132,shopY=192;
 function house(x,y,ww,body,trim,sign,shop){
  const k=shop?4:Math.round((r()-.5)*16), base=GROUND-22, top=y+7;
  path([[x+4,base],[x+k,top],[x+ww-4,top-3],[x+ww+2,base]],body,ink,4);
  const roofPeak=x+ww*.52;
  path([[x-15,y+7],[roofPeak,y-60],[x+ww+12,y+5]],trim,ink,4);
  path([[x-16,y+4],[roofPeak,y-65],[x+ww+13,y+2],[x+ww-5,y+8],[roofPeak,y-51],[x+1,y+10]],'#d8e7e9',ink,2.4);
  path([[x+ww*.72,y-28],[x+ww*.72-4,y-68],[x+ww*.72+18,y-70],[x+ww*.72+20,y-11]],body,ink,3);
  path([[x+ww*.72-7,y-72],[x+ww*.72+23,y-74],[x+ww*.72+23,y-65],[x+ww*.72-7,y-64]],'#e5eef0',ink,2);
  // graphic accent brickwork and skewed sash windows
  for(let i=0;i<10;i++){let xx=x+10+r()*(ww-32),yy=y+21+r()*79;line([[xx,yy],[xx+13,yy-1]],'#273d4c70',2)}
  for(let j=0;j<2;j++){
   let wx=x+ww*(.16+j*.52),wy=y+28;
   path([[wx-3,wy],[wx+38,wy-3],[wx+35,wy+58],[wx,wy+55]],'#243c4b',ink,3);
   path([[wx+3,wy+6],[wx+31,wy+3],[wx+29,wy+48],[wx+6,wy+45]],j===0?'#f5ca7d':'#ecb577');
   line([[wx+17,wy+4],[wx+17,wy+48]],trim,3);line([[wx+4,wy+24],[wx+30,wy+23]],trim,3);
   path([[wx-4,wy+54],[wx+39,wy+55],[wx+37,wy+61],[wx-3,wy+61]],'#e1eceb',ink,2);
  }
  const sy=y+105;
  path([[x+4,sy],[x+ww-3,sy-2],[x+ww+2,base],[x+4,base]],trim,ink,3);
  path([[x-4,sy-4],[x+ww+4,sy-7],[x+ww+1,sy+32],[x-3,sy+35]],shop?'#963f38':'#314f51',ink,4);
  line([[x-4,sy-7],[x+ww+4,sy-9]],'#e0ebea',4);
  text(sign,x+ww/2,sy+20,shop?17:12,'#ffe6a4','Georgia');
  const lx=x+12,rx=x+ww*.62;
  path([[lx,sy+44],[rx,sy+42],[rx-4,base-11],[lx+2,base-11]],'#e2ad64',ink,4);
  for(let j=1;j<3;j++)line([[lx+(rx-lx)*j/3,sy+44],[lx+(rx-lx)*j/3,base-12]],ink,2.5);
  if(shop){for(let j=0;j<3;j++){let xx=lx+5+j*(rx-lx)/3;path([[xx,sy+52],[xx+20,sy+50],[xx+20,sy+78],[xx,sy+77]],'#fbecd0',ink,1.4);line([[xx+4,sy+58],[xx+16,sy+57]],'#963f38',1.5);line([[xx+4,sy+64],[xx+15,sy+63]],'#655847',1.5)}}
  const dx=x+ww*.68;path([[dx,sy+42],[x+ww-15,sy+41],[x+ww-11,base],[dx-1,base]],'#263b49',ink,3);
  path([[dx+6,sy+49],[x+ww-22,sy+48],[x+ww-20,sy+83],[dx+5,sy+83]],'#bd945a',ink,2);
  ellipse(x+ww-23,base-30,2.8,2.8,'#f4d58d',ink,1);
 }
 for(let i=-4;i<=4;i++){if(!i)continue;let x=shopX+i*179+(i>0?85:0);house(x,222+(i%2)*13,179,i%2?'#a4655a':'#758c87',i%2?'#30574e':'#694d47',i%2?'THE BAKERY':'HIGH STREET',false)}
 house(shopX,shopY,264,'#906d68','#35615a','B. LUCKY · BOOKMAKER',true);
 for(let i=0;i<25;i++){let x=shopX+9+i*10.3,y=shopY+102+Math.sin(i*.7)*6;path([[x-6,y],[x,y-5],[x+7,y],[x,y+4]],'#254f40',ink,1);if(i%3===0)ellipse(x,y+4,3.5,3.5,i%2?'#f7cb72':'#e05c46',ink,1)}
 // angular snow banks, pavement and cobbles
 rect(0,GROUND-19,w,24,'#dbe8e9');line([[0,GROUND+5],[w,GROUND+5]],ink,4);rect(0,GROUND+8,w,H-GROUND-8,'#758999');
 for(let i=0;i<3;i++){let yy=GROUND+14+i*21;line([[0,yy],[w,yy]],'#4c6378',2);for(let x=-40+i*24;x<w;x+=66)line([[x,yy],[x-14,yy+20]],'#4c6378',1.4)}
 for(let i=0;i<38;i++){let x=r()*w,y=GROUND+15+r()*55;path([[x-7,y],[x+10,y-2],[x+20,y+1],[x+4,y+3]],'#a8c0c8')}
 for(const z of g.snow){ellipse(z.x,z.y,z.r*1.5,z.r*.4,'#f8fbf6');ellipse(z.x-1,z.y-1,z.r*.8,z.r*.3,'#fff')}
 for(const lx of [Math.max(26,w/2-255),Math.min(w-26,w/2+255)]){
  ellipse(lx,289,56,64,'#f7dd9019');ellipse(lx,289,37,44,'#f7dd9025');
  path([[lx-6,GROUND-5],[lx-4,306],[lx+4,306],[lx+6,GROUND-5]],'#243c49',ink,2);
  path([[lx-13,276],[lx+13,276],[lx+8,305],[lx-7,305]],'#f9d98b',ink,3);
  path([[lx-17,277],[lx-2,261],[lx+17,275]],'#2e4854',ink,3);line([[lx,279],[lx,302]],ink,2);
  ellipse(lx,GROUND-5,13,4,'#38505b',ink,2);
 }
 for(let i=0;i<30;i++){let x=(r()*w+frame*(4+i%4))%w,y=(r()*H+frame*(8+i%5))%GROUND;ellipse(x,y,1+r()*1.7,1+r()*1.1,'#e5f2f38b')}
 // The character rig: fixed catch area, mirrored body, independently posed limbs,
 // head, coat and expression. Geometry follows the approved lanky concept.
 drawBookie(c,g,frame,{ellipse,path,line});
 function flake(x,y,rr,heavy,angle){c.save();c.translate(x,y);c.rotate(angle);c.strokeStyle=heavy?'#ffe1a1':'#fcffff';c.shadowColor=heavy?'#f7d58a':'#e7f9ff';c.shadowBlur=heavy?7:3;c.lineWidth=heavy?2:1.5;for(let i=0;i<6;i++){c.rotate(Math.PI/3);line([[0,0],[0,-rr]],c.strokeStyle,c.lineWidth);line([[-rr*.28,-rr*.49],[0,-rr*.73],[rr*.28,-rr*.49]],c.strokeStyle,c.lineWidth)}c.restore()}
 for(const f of g.flakes)flake(f.x,f.y,f.r*1.3,f.heavy,frame*.5+f.phase);
 for(const f of g.fx){c.globalAlpha=clamp(f.t*2,0,1);text(f.text,f.x,f.y,f.good?18:16,f.good?'#fff1b6':'#ffafa0','system-ui');c.globalAlpha=1;}
}
function drawBookie(c,g,frame,{ellipse,path,line}){
 const outline='#241e21',tan='#d99942',darkTan='#ad6a34',cream='#ffe9b3',skin='#ffb685',burg='#80283a',pants='#403947',shoe='#85482e';
 const p=(pts,color,width=2.8)=>path(pts,color,outline,width), l=(pts,color=outline,width=2)=>line(pts,color,width);
 const phase=g.stride||0,motion=Math.min(1,Math.abs(g.speed||0)/450),dir=g.facing||1,cycle=Math.sin(phase),swing=cycle*motion;
 const bob=-Math.abs(Math.cos(phase))*3*motion,lean=5*motion,anger=g.cash<350||g.missFlash>0,pleased=g.catchFlash>0&&!anger;
 c.save();c.translate(g.x,GROUND);ellipse(0,1,42,6,'#25394d60');
 if(g.skid>0){for(let i=0;i<4;i++)ellipse(-dir*(22+i*9),-4-i*2,8+i*2,3,'#e3f1efb0')}
 c.scale(dir,1);
 // Legs alternate extended contact poses and lifted passing poses.
 const hip=-63+bob;
 function leg(side,cycle,back){let foot=side*12+cycle*29*motion, lift=Math.max(0,-Math.sin(phase+(side<0?Math.PI:0)))*19*motion,kneeX=side*12+cycle*15*motion+9,kneeY=-34-lift*.38;
  const col=back?'#302d39':pants;
  p([[side*7-5,hip],[side*7+5,hip],[kneeX+5,kneeY],[foot+4,-7-lift],[foot-4,-5-lift],[kneeX-5,kneeY],[side*7-6,hip]],col,2.8);
  if(Math.abs(foot)<6&&motion<.1)foot+=side*8;
  let sign=(motion>.05?1:side);p([[foot-6,-9-lift],[foot+5,-11-lift],[foot+sign*20,-8-lift],[foot+sign*35,-2-lift],[foot-9,-1-lift],[foot-10,-5-lift]],back?'#6a3827':shoe,2.8);
 }
 if(swing>=0){leg(-1,-cycle,true);leg(1,cycle,false)}else{leg(1,cycle,true);leg(-1,-cycle,false)}
 // Long sheepskin coat, flared tails as he darts across the pavement.
 const tail=-8-18*motion-Math.sin(phase)*4*motion,sh=lean,ys=bob;
 p([[-11+sh,-122+ys],[15+sh,-124+ys],[20+sh,-92],[11,-65],[32+tail*.20,-30],[9+tail*.44,-31],[-9,-61],[tail-20,-42],[-27+tail*.3,-48],[-13,-86]],tan,3);
 p([[-10+sh,-123+ys],[12+sh,-122+ys],[8,-65],[-10,-62],[-18,-65],[-13,-88]],burg,2.8);
 p([[11,-78],[12,-65],[25+tail*.37,-45],[8+tail*.38,-40]],darkTan,1.9);
 p([[-12+sh,-125+ys],[-27+sh,-112+ys],[-10,-103],[-20,-88],[-2,-95],[7+sh,-121+ys]],cream,2.6);
 p([[12+sh,-125+ys],[28+sh,-110+ys],[15,-105],[20,-91],[3,-88],[10,-108]],cream,2.6);
 p([[-24+tail*.1,-63],[-15+tail*.1,-60],[-16+tail*.1,-51],[-25+tail*.1,-54]],tan,2);
 p([[15,-64],[25,-67],[28,-59],[17,-56]],tan,2);
 ellipse(14,-80,2.5,3.2,outline);ellipse(17,-70,2.5,3.2,outline);
 // Bent arms reach the hat rim without moving the gameplay hitbox.
 let cap=CAP-GROUND,handY=cap+3;
 p([[-19+sh,-115+ys],[-24+sh,-108+ys],[-51,-139],[-48,handY+14],[-39,handY+14],[-42,-141]],tan,3);
 p([[20+sh,-114+ys],[27+sh,-112+ys],[54,-140],[47,handY+13],[38,handY+13],[44,-140]],tan,3);
 p([[-50,handY+11],[-37,handY+13],[-36,handY+23],[-52,handY+21]],cream,2.7);
 p([[37,handY+13],[50,handY+10],[53,handY+20],[39,handY+23]],cream,2.7);
 // Angular head, bald dome, protruding ears and pointed nose.
 c.save();c.translate(sh,-125+ys); 
 ellipse(-15,-3,12.5,10.3,skin,outline,2.5);ellipse(17,-13,8,10,skin,outline,2.5);
 l([[-20,-5],[-15,-8],[-10,-6],[-12,-1]],'#9b6048',1.6);l([[19,-17],[16,-15],[19,-10]],'#9b6048',1.6);
 p([[-18,-12],[-24,-17],[-17,-16],[-23,-22],[-11,-18]],outline,1.4);
 c.beginPath();c.moveTo(-10,-7);c.bezierCurveTo(-22,-23,-10,-40,5,-38);c.bezierCurveTo(17,-37,22,-26,22,-16);c.lineTo(20,-12);c.lineTo(37,-4);c.lineTo(17,-5);c.lineTo(19,16);c.lineTo(3,4);c.lineTo(-7,1);c.closePath();c.fillStyle=skin;c.fill();c.strokeStyle=outline;c.lineWidth=2.8;c.stroke();
 // Upturned eyes narrowed by heavy angry eyebrows.
 ellipse(2,-20,8.8,6.6,'#fff5df',outline,2);ellipse(16,-22,4.5,7,'#fff5df',outline,1.7);
 ellipse(6,-22.5,2.9,3.5,outline);ellipse(17,-24.4,2.2,3,outline);
 if(pleased){p([[-7,-29],[2,-31],[11,-26],[11,-23]],outline,1);p([[12,-29],[17,-32],[20,-27],[17,-27]],outline,1);p([[-2,-7],[8,-4],[17,-3],[16,2],[7,2]],'#fff4d8',1.7);l([[5,-5],[5,1]],outline,1);}
 else{p([[-8,-30],[-5,-33],[10,-24],[11,-20]],outline,1);p([[11,-22],[14,-34],[18,-33],[15,-22]],outline,1);
 p([[-4,-3],[2,-9],[10,-8],[17,-3],[17,4],[10,1],[2,0],[-3,3]],'#fff1d2',1.9);l([[2,-6],[3,0]],outline,1.4);l([[9,-7],[10,1]],outline,1.4);
 if(anger){l([[-2,-35],[2,-31]],'#a06148',1.3);l([[3,-35],[5,-31]],'#a06148',1.3);l([[-9,-1],[-13,1]],'#a06148',1.3);}}
 c.restore();
 // Traditional low-profile inverted flat cap: shallow crown BELOW opening,
 // upward-facing elongated open lining, short stiff peak toward the nose.
 p([[-50,cap],[-38,cap+12],[-16,cap+16],[12,cap+13],[34,cap+6],[50,cap-1]],'#94784d',2.8);
 c.save();c.beginPath();c.moveTo(-50,cap);c.lineTo(-38,cap+12);c.lineTo(-16,cap+16);c.lineTo(12,cap+13);c.lineTo(34,cap+6);c.lineTo(50,cap-1);c.closePath();c.clip();
 for(let i=-51;i<=50;i+=12){l([[i,cap-1],[i+5,cap+20]],'#5b4a36',1.4);l([[i+3,cap-1],[i+8,cap+20]],'#b79a6a',.8)}
 l([[-53,cap+5],[-10,cap+9],[39,cap+4]],'#7e4437',1.8);c.restore();
 p([[30,cap-2],[48,cap-5],[62,cap-1],[63,cap+3],[43,cap+7],[32,cap+4]],'#92734a',2.6);l([[43,cap-3],[47,cap+5]],'#644b34',1.4);
 ellipse(0,cap,50,7.7,'#b39565',outline,2.5);ellipse(0,cap-.4,43,5.4,'#3b252b',outline,1.4);l([[-25,cap-4],[-23,cap+4]],'#67414a',1.2);l([[20,cap-4],[18,cap+4]],'#67414a',1.2);
 // hands curl over outside rim; leave top opening visible.
 p([[-47,handY-7],[-36,handY-5],[-34,handY],[-40,handY+5],[-40,handY+13],[-49,handY+13],[-52,handY+2]],skin,2.3);
 p([[46,handY-7],[36,handY-4],[34,handY],[40,handY+5],[40,handY+13],[49,handY+13],[52,handY+2]],skin,2.3);
 l([[-48,handY-2],[-39,handY]],'#9b6048',1.3);l([[48,handY-2],[39,handY]],'#9b6048',1.3);
 if(g.catchFlash>0){c.globalAlpha=g.catchFlash/.24*.7;ellipse(0,cap,42,4,'#fff4bd');c.globalAlpha=1;}
 if(g.missFlash>0){const t=1-g.missFlash/.3;c.globalAlpha=1-t;ellipse(-29,-150-t*12,5+t*4,4,'#f4e5d8',outline,1);ellipse(-35,-156-t*15,4+t*3,3,'#f4e5d8',outline,1);c.globalAlpha=1;}
 c.restore();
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
