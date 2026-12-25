'use strict';
const canvas=document.querySelector('#game');let ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id), W=1200,H=650,G=552,anchor={x:220,y:443},R=22,gravity=690;
let level=0,score=0,shots=0,stock=0,bodies=[],particles=[],trail=[],shot=null,drag=null,aim={x:anchor.x,y:anchor.y},dragging=false,paused=false,phase='ready',timer=0,shake=0,flash=0,ts=0,accum=0,muted=false,quietTime=0;
let saved={};try{saved=JSON.parse(localStorage.getItem('acorn-assault-stars')||'{}')}catch{}
const names=['Fernwood Clearing','Twin Trunks','Timber Trouble','Stone Hollow','Mossy Keep','The Grand Stump'];
const defs=[
 {shots:4, build:()=>{tower(790,0,1,'wood');target(790,521);target(790,410);}},
 {shots:4, build:()=>{tower(730,0,1,'wood');target(730,522);tower(990,0,2,'wood');target(990,522);target(990,312);}},
 {shots:5, build:()=>{tower(760,0,2,'wood');target(760,522);target(760,310);tower(1000,0,1,'glass');target(1000,522);target(1000,416);}},
 {shots:5, build:()=>{tower(810,0,2,'stone');target(810,522);target(810,312);tower(1040,0,1,'glass');target(1040,522);}},
 {shots:5, build:()=>{tower(720,0,1,'glass');tower(950,0,2,'wood');target(720,522);target(720,416);target(950,522);target(950,312);}},
 {shots:6, build:()=>{tower(700,0,2,'wood');tower(965,0,3,'stone');target(700,522);target(700,312);target(965,522);target(965,416);target(965,206);}}
];
function body(o){const b={vx:0,vy:0,angle:0,spin:0,alive:true,...o};
 b.mass=b.type==='nut'?2.5:b.type==='target'?1.1:Math.max(.7,b.w*b.h/1700)*(b.mat==='stone'?1.6:1);
 b.invMass=1/b.mass;b.invInertia=1/(b.r?b.mass*b.r*b.r/2:b.mass*(b.w*b.w+b.h*b.h)/12);bodies.push(b);return b}
function block(x,y,w,h,mat){return body({type:'block',x,y,w,h,mat,hp:mat==='stone'?2:1})}
function target(x,y){return body({type:'target',x,y,r:23,w:46,h:46})}
function tower(x,base,stories,mat){let bottom=G-base;for(let j=0;j<stories;j++){let floor=bottom-j*105;block(x-58,floor-43,24,86,mat);block(x+58,floor-43,24,86,mat);block(x,floor-95,156,19,j%2?'wood':mat)}}
function reset(n=level){level=n;score=0;shots=0;stock=defs[n].shots;phase='ready';paused=false;dragging=false;drag=null;aim={...anchor};bodies=[];particles=[];trail=[];shot=null;timer=0;quietTime=0;shake=0;defs[n].build();$('overlay').classList.remove('show');$('chapter').textContent=(n+1)+' · '+names[n];$('tip').textContent='Help the squirrel pull back, aim & release!';updateHUD()}
function updateHUD(){ $('score').textContent=score.toLocaleString();$('targets').textContent=bodies.filter(b=>b.type==='target'&&b.alive).length;$('ammo').innerHTML=Array.from({length:stock},(_,i)=>'<i class="nut '+(i<stock-shots?'':'used')+'"></i>').join('')}
let audio;function sound(kind){if(muted)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;const arr=kind==='launch'?[410,100,.15,'triangle']:kind==='pop'?[620,135,.18,'sine']:kind==='win'?[420,840,.4,'triangle']:[110,45,.12,'triangle'];o.type=arr[3];o.frequency.setValueAtTime(arr[0],t);o.frequency.exponentialRampToValueAtTime(arr[1],t+arr[2]);g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+arr[2]);o.connect(g);g.connect(audio.destination);o.start();o.stop(t+arr[2]);}catch{}}
function burst(x,y,color,n=17){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,v=80+Math.random()*220;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-30,life:.5+Math.random()*.55,max:1,c:color,r:2+Math.random()*6})}}
function destroy(b){if(!b.alive)return;b.alive=false;if(b.type==='target'){score+=1000;burst(b.x,b.y,'#a863c2',28);particles.push({x:b.x,y:b.y-18,vx:0,vy:-55,life:1.1,max:1.1,text:'+1000',c:'#fff3ba',r:14});sound('pop');shake=5}else{score+=120;burst(b.x,b.y,b.mat==='glass'?'#97dfd9':b.mat==='stone'?'#899e93':'#c88c49',12);sound('hit');shake=3}updateHUD()}
// Rigid bodies use oriented rectangles and circular projectiles/targets.
// Contact points are solved with linear AND angular impulses.
const dot=(a,b)=>a.x*b.x+a.y*b.y, cross=(a,b)=>a.x*b.y-a.y*b.x;
const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y}), scale=(a,k)=>({x:a.x*k,y:a.y*k});
function axes(b){let c=Math.cos(b.angle),s=Math.sin(b.angle);return [{x:c,y:s},{x:-s,y:c}]}
function vertices(b){let [u,v]=axes(b),x=b.w/2,y=b.h/2;return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>({x:b.x+i*x*u.x+j*y*v.x,y:b.y+i*x*u.y+j*y*v.y}))}
function inside(p,b){let d=sub(p,b),[u,v]=axes(b);return Math.abs(dot(d,u))<=b.w/2+.06&&Math.abs(dot(d,v))<=b.h/2+.06}
function segment(p,q,a,b){let r=sub(q,p),s=sub(b,a),z=cross(r,s);if(Math.abs(z)<1e-8)return null;let d=sub(a,p),t=cross(d,s)/z,u=cross(d,r)/z;return t>=0&&t<=1&&u>=0&&u<=1?{x:p.x+r.x*t,y:p.y+r.y*t}:null}
function boxBox(a,b){
 let av=vertices(a),bv=vertices(b),n=null,depth=Infinity,d=sub(b,a);
 for(let axis of [...axes(a),...axes(b)]){let pa=av.map(p=>dot(p,axis)),pb=bv.map(p=>dot(p,axis));let overlap=Math.min(Math.max(...pa)-Math.min(...pb),Math.max(...pb)-Math.min(...pa));if(overlap<=0)return null;if(overlap<depth){depth=overlap;n=dot(d,axis)>=0?axis:scale(axis,-1)}}
 let pts=[...av.filter(p=>inside(p,b)),...bv.filter(p=>inside(p,a))];for(let i=0;i<4;i++)for(let j=0;j<4;j++){let p=segment(av[i],av[(i+1)%4],bv[j],bv[(j+1)%4]);if(p)pts.push(p)}
 if(!pts.length)pts=[{x:(a.x+b.x)/2,y:(a.y+b.y)/2}];
 let t={x:-n.y,y:n.x},low=pts.reduce((v,p)=>dot(p,t)<dot(v,t)?p:v),high=pts.reduce((v,p)=>dot(p,t)>dot(v,t)?p:v);
 return {n,depth,points:Math.hypot(high.x-low.x,high.y-low.y)>2?[low,high]:[low]};
}
function boxCircle(a,b){let [u,v]=axes(a),d=sub(b,a),dx=dot(d,u),dy=dot(d,v),hw=a.w/2,hh=a.h/2;
 let qx=Math.max(-hw,Math.min(hw,dx)),qy=Math.max(-hh,Math.min(hh,dy));let ex=dx-qx,ey=dy-qy,len=Math.hypot(ex,ey),nx,ny,depth;
 if(len>1e-6){if(len>=b.r)return null;nx=ex/len;ny=ey/len;depth=b.r-len}
 else if(hw-Math.abs(dx)<hh-Math.abs(dy)){nx=dx>=0?1:-1;ny=0;qx=nx*hw;depth=b.r+hw-Math.abs(dx)}
 else{nx=0;ny=dy>=0?1:-1;qy=ny*hh;depth=b.r+hh-Math.abs(dy)}
 return {n:{x:nx*u.x+ny*v.x,y:nx*u.y+ny*v.y},depth,points:[{x:a.x+qx*u.x+qy*v.x,y:a.y+qx*u.y+qy*v.y}]};
}
function manifold(a,b){
 if(a.r&&b.r){let d=sub(b,a),l=Math.hypot(d.x,d.y),depth=a.r+b.r-l;if(depth<=0)return null;let n=l>1e-6?scale(d,1/l):{x:1,y:0};return {n,depth,points:[{x:a.x+n.x*(a.r-depth/2),y:a.y+n.y*(a.r-depth/2)}]}}
 if(a.r){let m=boxCircle(b,a);if(m)m.n=scale(m.n,-1);return m}
 if(b.r)return boxCircle(a,b);
 return boxBox(a,b);
}
const ground={type:'ground',x:W/2,y:G+75,w:W+400,h:150,angle:0,vx:0,vy:0,spin:0,invMass:0,invInertia:0,alive:true};
function velocity(b,r){return {x:b.vx-b.spin*r.y,y:b.vy+b.spin*r.x}}
function impulse(b,j,r,sign){b.vx+=j.x*b.invMass*sign;b.vy+=j.y*b.invMass*sign;b.spin+=cross(r,j)*b.invInertia*sign}
function collide(a,b,dt){if(!a.alive||!b.alive)return;
 // Broad phase uses bounding circles, not the unrotated rectangle.
 if(b!==ground&&Math.hypot(a.x-b.x,a.y-b.y)>(a.r||Math.hypot(a.w,a.h)/2)+(b.r||Math.hypot(b.w,b.h)/2))return;
 if(b===ground&&a.y+(a.r||Math.hypot(a.w,a.h)/2)<G)return;
 let m=manifold(a,b);if(!m)return;
 let n=m.n,sum=a.invMass+b.invMass;if(!sum)return;
 let correction=Math.max(0,m.depth-.12)*.45/sum;a.x-=n.x*correction*a.invMass;a.y-=n.y*correction*a.invMass;b.x+=n.x*correction*b.invMass;b.y+=n.y*correction*b.invMass;
 let peak=0;
 for(let p of m.points){
  let ra=sub(p,a),rb=sub(p,b),rel=sub(velocity(b,rb),velocity(a,ra)),closing=dot(rel,n);if(closing>=0)continue;
  peak=Math.max(peak,-closing);let rnA=cross(ra,n),rnB=cross(rb,n),den=sum+rnA*rnA*a.invInertia+rnB*rnB*b.invInertia;
  let bounce=-closing>90?(a.type==='nut'||b.type==='nut'?.27:.08):0,j=-(1+bounce)*closing/den;
  let J=scale(n,j);impulse(a,J,ra,-1);impulse(b,J,rb,1);
  rel=sub(velocity(b,rb),velocity(a,ra));let t={x:-n.y,y:n.x},rtA=cross(ra,t),rtB=cross(rb,t),fd=sum+rtA*rtA*a.invInertia+rtB*rtB*b.invInertia;
  let friction=Math.max(-j*.62,Math.min(j*.62,-dot(rel,t)/fd));let F=scale(t,friction);impulse(a,F,ra,-1);impulse(b,F,rb,1);
 }
 if(peak<60)return;
 for(let [p,q] of [[a,b],[b,a]]){if(!p.alive)continue;
  if(p.type==='target'&&peak>(q.type==='nut'?60:q.type==='ground'?225:145))destroy(p);
  if(p.type==='block'&&peak>(p.mat==='stone'?440:p.mat==='glass'?150:275)){p.hp--;if(p.hp<=0)destroy(p);else{burst(p.x,p.y,'#a0aca1',6);shake=3}}
 }
}
function physics(dt){
 if(phase==='ended'||paused)return;
 for(let b of bodies){if(!b.alive)continue;b.vy+=gravity*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.angle+=b.spin*dt;b.spin*=Math.pow(.65,dt);b.vx*=Math.pow(.995,dt);if(b.x<-150||b.x>W+150||b.y>H+150){if(b.type==='target')destroy(b);else b.alive=false}}
 // A stable 120 Hz update continues even while waiting for the next shot.
 for(let k=0;k<8;k++){for(let a of bodies)if(a.alive)collide(a,ground,dt);for(let i=0;i<bodies.length;i++){let a=bodies[i];if(!a.alive)continue;for(let j=i+1;j<bodies.length;j++)collide(a,bodies[j],dt)}}
 // Tiny ground contacts should not keep rolling forever.
 for(let b of bodies){if(!b.alive)continue;if(b.r&&b.y+b.r>=G-.8){b.vx*=Math.pow(b.type==='nut'?.15:.08,dt);b.spin*=Math.pow(.08,dt)}}
 let remaining=bodies.filter(b=>b.alive&&b.type==='target').length;
 if(remaining===0&&shots>0){finish(true);return}
 if(phase!=='flying')return;
 timer+=dt;
 if(shot&&shot.alive&&timer<5){if(!trail.length||Math.hypot(shot.x-trail.at(-1).x,shot.y-trail.at(-1).y)>20)trail.push({x:shot.x,y:shot.y});if(trail.length>35)trail.shift()}
 const moving=bodies.some(b=>b.alive&&b.type!=='nut'&&(Math.abs(b.vx)+Math.abs(b.vy)+Math.abs(b.spin)*Math.max(b.w,b.h)/2>16));
 quietTime=moving?0:quietTime+dt;
 const shotDone=!shot||!shot.alive||timer>5||(timer>1.5&&Math.hypot(shot.vx,shot.vy)<45&&shot.y>G-60);
 if((shotDone&&quietTime>.7)||timer>(shots>=stock?15:12)){
  if(shot)shot.alive=false;shot=null;trail=[];quietTime=0;
  if(shots>=stock){finish(false)}
  else{phase='ready';aim={...anchor};$('tip').textContent='Aim your next acorn!'}
 }
}
function launch(){let dx=anchor.x-aim.x,dy=anchor.y-aim.y;if(Math.hypot(dx,dy)<12){aim={...anchor};return}shots++;shot=body({type:'nut',x:aim.x,y:aim.y,r:R,w:R*2,h:R*2,vx:dx*9.5,vy:dy*9.5,spin:4});phase='flying';dragging=false;trail=[];timer=0;quietTime=0;updateHUD();sound('launch');$('tip').textContent='Watch the timber tumble!'}
function finish(win){phase='ended';paused=true;dragging=false;let stars=win?Math.max(1,Math.min(3,stock-shots+1)):0;if(win){saved[level]=Math.max(saved[level]||0,stars);try{localStorage.setItem('acorn-assault-stars',JSON.stringify(saved))}catch{}sound('win')}show('<div class="stars">'+('★'.repeat(stars)+'☆'.repeat(3-stars))+'</div><h1>'+(win?(level===defs.length-1?'Forest saved!':'Level cleared!'):'Out of acorns!')+'</h1><p>'+(win?'Score: '+score.toLocaleString()+' · '+(stock-shots)+' acorns left':'Try a different angle to topple every mushroom.')+'</p>'+(win&&level<defs.length-1?'<button class="big" id="next">Next level</button>':'')+'<button class="secondary" id="retry">Play again</button><button class="secondary" id="choose">Levels</button>');if($('next'))$('next').onclick=()=>reset(level+1);$('retry').onclick=()=>reset();$('choose').onclick=levels}
function show(html){$('panel').innerHTML=html;$('overlay').classList.add('show')}
function levels(){paused=true;show('<h1>Choose a level</h1><div class="levels">'+defs.map((_,i)=>'<button data-level="'+i+'" class="level '+(i===level?'current':'')+'">'+(i+1)+'<small>'+('★'.repeat(saved[i]||0)+'☆'.repeat(3-(saved[i]||0)))+'</small></button>').join('')+'</div><button id="back" class="secondary">Back to game</button>');document.querySelectorAll('[data-level]').forEach(e=>e.onclick=()=>reset(+e.dataset.level));$('back').onclick=()=>{if(phase==='ended')reset();else resume()}}
function resume(){paused=false;$('overlay').classList.remove('show')}
function pause(){if(phase==='ended')return;paused=true;dragging=false;aim={...anchor};show('<h1>Take a breather</h1><p>The forest can wait.</p><button class="big" id="resume">Resume</button><button class="secondary" id="retry">Restart</button><button class="secondary" id="choose">Levels</button>');$('resume').onclick=resume;$('retry').onclick=()=>reset();$('choose').onclick=levels}
$('restart').onclick=()=>reset();$('select').onclick=levels;$('pause').onclick=pause;$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'×':'♪';$('sound').ariaLabel=muted?'Unmute sound':'Mute sound'}
function viewport(w,h){const scale=Math.min(w/W,h/H);return {scale,x:(w-W*scale)/2,y:(h-H*scale)/2}}
function point(e){let r=canvas.getBoundingClientRect(),v=viewport(r.width,r.height);return{x:(e.clientX-r.left-v.x)/v.scale,y:(e.clientY-r.top-v.y)/v.scale}}
const fullscreenButton=$('fullscreen'),shell=document.querySelector('.shell');
function updateFullscreen(){const on=!!(document.fullscreenElement||document.webkitFullscreenElement);fullscreenButton.textContent=on?'⤢':'⛶';fullscreenButton.title=on?'Exit full screen':'Enter full screen';fullscreenButton.setAttribute('aria-label',fullscreenButton.title)}
fullscreenButton.onclick=async()=>{try{if(document.fullscreenElement||document.webkitFullscreenElement){const exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit)await exit.call(document);return}const request=shell.requestFullscreen||shell.webkitRequestFullscreen;if(!request)throw new Error('Unsupported');await request.call(shell);try{await screen.orientation?.lock?.('landscape')}catch{}updateFullscreen()}catch{$('tip').textContent='Rotate to landscape for the full playfield.'}};
document.addEventListener('fullscreenchange',updateFullscreen);document.addEventListener('webkitfullscreenchange',updateFullscreen);

canvas.addEventListener('pointerdown',e=>{if(phase!=='ready'||paused)return;let p=point(e);if(Math.hypot(p.x-anchor.x,p.y-anchor.y)>100)return;dragging=true;canvas.setPointerCapture(e.pointerId);drag=p;aim={...anchor};e.preventDefault()});
canvas.addEventListener('pointermove',e=>{if(!dragging)return;let p=point(e),dx=p.x-drag.x,dy=p.y-drag.y;dx=Math.min(8,dx);let d=Math.hypot(dx,dy),k=Math.min(1,120/(d||1));aim={x:anchor.x+dx*k,y:anchor.y+dy*k};$('tip').textContent='Release to launch!';e.preventDefault()});
canvas.addEventListener('pointerup',()=>{if(dragging){dragging=false;launch()}});canvas.addEventListener('pointercancel',()=>{dragging=false;aim={...anchor}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!(document.fullscreenElement||document.webkitFullscreenElement)){if(paused&&phase!=='ended')resume();else pause()}if(e.key.toLowerCase()==='r')reset();if(phase==='ready'&&!paused&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key)){e.preventDefault();if(e.key===' '){launch();return}let delta={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[e.key];let x=Math.min(0,aim.x-anchor.x+delta[0]),y=aim.y-anchor.y+delta[1],d=Math.hypot(x,y);let k=Math.min(1,120/(d||1));aim={x:anchor.x+x*k,y:anchor.y+y*k};dragging=true}});
function path(points,fill,stroke,width=3){ctx.beginPath();ctx.moveTo(...points[0]);for(let p of points.slice(1))ctx.lineTo(...p);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function ellipse(x,y,rx,ry,color,stroke,w=2){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}}
function rr(x,y,w,h,r,fill,stroke,sw=2){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=sw;ctx.stroke()}}
function line(points,color,w=2){ctx.beginPath();ctx.moveTo(...points[0]);for(let p of points.slice(1))ctx.lineTo(...p);ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}
function cloud(x,y,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.globalAlpha=.62;ellipse(0,10,69,18,'#f9f3d2');ellipse(-19,0,28,24,'#f9f3d2');ellipse(23,-6,34,29,'#f9f3d2');ellipse(59,9,28,16,'#f9f3d2');ctx.restore()}
function tree(x,y,s,c1,c2){ctx.save();ctx.translate(x,y);ctx.scale(s,s);path([[-13,0],[-7,-110],[3,-134],[12,-110],[16,0]],c2);line([[0,-69],[-36,-100]],c2,9);line([[3,-80],[39,-105]],c2,8);ellipse(-37,-105,40,47,c1);ellipse(37,-112,45,49,c1);ellipse(-6,-152,49,59,c1);ellipse(3,-100,55,44,c1);ctx.restore()}
function hill(base,fill,points){ctx.beginPath();ctx.moveTo(0,H);ctx.lineTo(0,base);for(let p of points)ctx.bezierCurveTo(...p);ctx.lineTo(W,H);ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
let bg=document.createElement('canvas');bg.width=W;bg.height=H;
function drawBG(){let old=ctx;let sky=ctx.createLinearGradient(0,0,0,G);sky.addColorStop(0,'#9cddd9');sky.addColorStop(.65,'#e3edb1');sky.addColorStop(1,'#f7dea0');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);ellipse(937,142,76,76,'#ffebaa');ellipse(937,142,61,61,'#fff2bd');cloud(310,153,.8);cloud(620,121,.58);cloud(1060,205,.75);cloud(110,230,.55);
 hill(355,'#8dbb9d',[[115,233,185,255,320,350],[470,205,560,210,700,344],[820,260,980,230,1200,312]]);
 hill(420,'#69a98b',[[180,350,240,350,385,435],[510,355,640,295,780,392],[950,335,1100,325,1200,370]]);
 for(let i=0;i<13;i++){let x=i*101-10,s=.55+(i%4)*.16;tree(x,494,s,i%2?'#75a981':'#87b58b','#67947e')}
 hill(485,'#94bb79',[[170,405,290,415,415,477],[550,425,640,428,720,485],[860,435,1080,407,1200,476]]);hill(515,'#85af6c',[[100,475,240,483,350,513],[510,478,650,470,780,514],[970,477,1080,474,1200,505]]);
 tree(-23,552,1.3,'#427e66','#547251');tree(1190,552,1.55,'#427e66','#547251');
 ctx.fillStyle='#674b32';ctx.fillRect(0,G,W,H-G);ctx.fillStyle='#986c43';ctx.fillRect(0,G+7,W,39);ctx.fillStyle='#825a38';ctx.fillRect(0,G+46,W,H-G-46);
 for(let i=0;i<55;i++){let x=(i*143+25)%W,y=G+24+(i*37)%55;ellipse(x,y,9+i%6,3,i%3?'#ac7d4f':'#6c4c32')}
 ctx.fillStyle='#47754a';ctx.fillRect(0,G-5,W,15);ctx.fillStyle='#8ab84d';ctx.fillRect(0,G-9,W,13);for(let i=0;i<120;i++){let x=i*10;path([[x,G-2],[x+3,G-11-(i%4)*2],[x+6,G-3]],'#a8cf60')}
 for(let i=0;i<18;i++){let x=38+i*66+(i%2)*8;line([[x,G-8],[x-8,G-22]],'#729c51',3);line([[x,G-8],[x+4,G-27]],'#609545',3);if(i%3===1){ellipse(x+4,G-27,5,5,'#f5df8f');ellipse(x+4,G-27,2,2,'#ce9b49')}}
}
function nut(x,y,a=0){ctx.save();ctx.translate(x,y);ctx.rotate(a);ellipse(0,4,21,23,'#e8ad55','#67442b',3);ellipse(-7,6,9,15,'#fce09b');path([[-22,-8],[-17,-21],[0,-26],[18,-19],[23,-7],[17,-2],[-17,-2]],'#80502e','#4f3828',3);for(let i=0;i<4;i++)line([[-17+i*10,-16],[-12+i*10,-7]],'#b57a48',2);line([[0,-25],[3,-32],[9,-32]],'#68442b',5);ellipse(-7,5,4,6,'#342d25');ellipse(8,5,4,6,'#342d25');ellipse(-8,3,1.5,2,'white');ellipse(7,3,1.5,2,'white');line([[-5,14],[0,16],[5,13]],'#67442b',2);ctx.restore()}
function mushroom(b){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.angle);ellipse(0,8,15,17,'#e8cab7','#633e62',3);ellipse(-7,20,8,4,'#d5b0a0','#633e62',2);ellipse(7,20,8,4,'#d5b0a0','#633e62',2);ctx.beginPath();ctx.moveTo(-25,2);ctx.bezierCurveTo(-25,-35,25,-35,25,2);ctx.quadraticCurveTo(0,13,-25,2);ctx.fillStyle='#ad6cc7';ctx.fill();ctx.strokeStyle='#613c70';ctx.lineWidth=3;ctx.stroke();ellipse(-11,-13,6,4,'#edc5dc');ellipse(8,-18,5,4,'#edc5dc');ellipse(18,-7,3,3,'#edc5dc');ellipse(-7,8,3.8,5,'#483044');ellipse(7,8,3.8,5,'#483044');line([[-4,17],[0,15],[4,17]],'#75485d',2);ctx.restore()}
function drawBlock(b){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.angle);let x=-b.w/2,y=-b.h/2,colors=b.mat==='stone'?['#849e9a','#b5cac0','#496660']:b.mat==='glass'?['#83d2d0','#c8f0e6','#407e7a']:['#c58c46','#f0be70','#754a29'];rr(x,y,b.w,b.h,3,colors[0],colors[2],2.8);rr(x+3,y+3,b.w-6,b.h-6,2,colors[0],colors[1],2);if(b.mat==='wood'){if(b.w>b.h){line([[x+7,0],[x+b.w*.34,-3],[x+b.w*.67,2],[x+b.w-7,-1]],'#956039',2)}else{line([[0,y+6],[2,y+b.h*.35],[-2,y+b.h*.68],[0,y+b.h-6]],'#956039',2)}ellipse(x+7,y+7,2,2,'#754a29');ellipse(x+b.w-7,y+b.h-7,2,2,'#754a29')}else if(b.mat==='glass'){line([[x+5,y+b.h-5],[x+b.w-5,y+5]],'#d9fff3',3)}else{line([[x+b.w*.35,y+5],[x+b.w*.45,y+b.h*.4],[x+b.w*.3,y+b.h*.7]],'#6c8582',2)}ctx.restore()}
function squirrel(p){
 const pull=phase==='ready'?Math.min(25,Math.max(0,(anchor.x-p.x)*.19)):0,hop=phase==='flying'?Math.max(0,1-timer*2.5)*8:0;
 ctx.save();ctx.translate(163-pull,547-hop);ellipse(0,3,42,6,'#426c42');
 // A big, curled russet tail rises behind the squirrel.
 ctx.beginPath();ctx.moveTo(-20,-11);ctx.bezierCurveTo(-59,-5,-95,-40,-86,-76);ctx.bezierCurveTo(-79,-111,-46,-122,-37,-98);ctx.bezierCurveTo(-27,-74,-66,-67,-54,-44);ctx.bezierCurveTo(-49,-34,-30,-32,-20,-40);ctx.closePath();ctx.fillStyle='#b75d31';ctx.fill();ctx.strokeStyle='#633924';ctx.lineWidth=3.5;ctx.stroke();
 ctx.beginPath();ctx.moveTo(-66,-39);ctx.bezierCurveTo(-90,-66,-67,-102,-49,-94);ctx.bezierCurveTo(-60,-82,-73,-71,-66,-39);ctx.fillStyle='#e49855';ctx.fill();
 ellipse(-11,-28,28,33,'#cc793e','#633924',3);ellipse(0,-26,16,23,'#f4d1a0');ellipse(-20,-2,18,8,'#a85129','#633924',2.5);ellipse(12,-3,18,8,'#cd7940','#633924',2.5);
 // Pointed ears, cheeks and clear right-facing expression.
 path([[-24,-66],[-27,-99],[-9,-86],[-7,-65]],'#cc793e','#633924',3);
 path([[-18,-73],[-19,-88],[-9,-80]],'#f2b98b');
 path([[3,-74],[14,-99],[24,-87],[20,-66]],'#cc793e','#633924',3);
 path([[13,-77],[16,-90],[19,-82]],'#f2b98b');
 ellipse(-3,-62,32,25,'#d98545','#633924',3.2);
 ellipse(13,-53,21,13,'#f9dca8');ellipse(28,-58,7,5,'#4f3025');
 ellipse(11,-68,8,10,'#fff9df','#633924',1.5);ellipse(14,-67,3.8,6,'#3a2925');ellipse(15,-69,1.5,2,'white');line([[6,-81],[17,-79]],'#633924',3);
 line([[18,-50],[11,-47],[5,-51]],'#633924',2);
 // Scarf helps distinguish the launcher at small screen sizes.
 path([[-25,-45],[15,-43],[12,-32],[-21,-34]],'#417c76','#284f4b',2);path([[-23,-35],[-39,-24],[-34,-43]],'#417c76','#284f4b',2);
 let hand={x:53+pull,y:-39+hop};if(phase==='ready'&&dragging){hand.x=Math.max(-7,Math.min(80,p.x-(163-pull)));hand.y=Math.max(-97,Math.min(-27,p.y-(547-hop)))}
 line([[8,-30],[25,-35],[hand.x,hand.y]],'#633924',13);line([[8,-30],[25,-35],[hand.x,hand.y]],'#d98545',9);ellipse(hand.x,hand.y,7,6,'#f4c28c','#633924',2);
 line([[7,-19],[30,-21],[55+pull,-37+hop]],'#633924',12);line([[7,-19],[30,-21],[55+pull,-37+hop]],'#c47137',8);ellipse(55+pull,-37+hop,7,6,'#f4c28c','#633924',2);ctx.restore()
}
function slingBack(){line([[221,552],[222,492],[198,443],[193,416]],'#5b402d',25);line([[221,552],[222,492],[198,443],[193,416]],'#b98346',17);line([[221,548],[222,492],[198,443],[193,416]],'#d5a35c',6);line([[189,427],[199,426]],'#5b402d',12)}
function slingFront(){line([[220,550],[227,493],[246,445],[249,416]],'#593d28',24);line([[220,550],[227,493],[246,445],[249,416]],'#b67d42',16);line([[221,548],[228,491],[246,443],[249,416]],'#d29c59',5);line([[242,428],[255,428]],'#5b402d',12);rr(211,535,21,22,4,'#725533','#513a27',2)}
// Cache the layered forest; extend its sides on ultrawide screens instead of stretching the artwork.
function backdrop(){let main=ctx;ctx=bg.getContext('2d');drawBG();ctx=main}
backdrop();
function draw(){let dpr=Math.min(devicePixelRatio||1,2),r=canvas.getBoundingClientRect(),cw=Math.round(r.width*dpr),ch=Math.round(r.height*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}let view=viewport(cw,ch),v=view.scale;if(!v)return;ctx.setTransform(1,0,0,1,0,0);
 const sky=ctx.createLinearGradient(0,0,0,ch);sky.addColorStop(0,'#9cddd9');sky.addColorStop(.7,'#e3edb1');sky.addColorStop(1,'#f7dea0');ctx.fillStyle=sky;ctx.fillRect(0,0,cw,ch);
 // Extend the soil to the device edges; the playable world stays proportional.
 ctx.fillStyle='#825a38';ctx.fillRect(0,view.y+G*v,cw,ch-(view.y+G*v));ctx.fillStyle='#8ab84d';ctx.fillRect(0,view.y+(G-9)*v,cw,13*v);
 ctx.setTransform(v,0,0,v,view.x,view.y);
 if(view.x>0){ctx.save();ctx.scale(-1,1);ctx.drawImage(bg,0,0,W,H);ctx.restore();ctx.save();ctx.translate(W*2,0);ctx.scale(-1,1);ctx.drawImage(bg,0,0,W,H);ctx.restore()}
 ctx.drawImage(bg,0,0);ctx.save();if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);ellipse(220,553,40,7,'#395f3b');for(let b of bodies){if(!b.alive)continue;if(b.type==='block')drawBlock(b);else if(b.type==='target')mushroom(b);else nut(b.x,b.y,b.angle)}
 for(let i=0;i<trail.length;i++){let p=trail[i];ellipse(p.x,p.y,3,3,'#fffbdf')}
 let p=phase==='ready'?aim:anchor;squirrel(p);slingBack();if(phase==='ready'){line([[194,427],[p.x,p.y]],'#4b322a',8);if(dragging){let vx=(anchor.x-p.x)*9.5,vy=(anchor.y-p.y)*9.5;for(let t=.13;t<1.5;t+=.13){let x=p.x+vx*t,y=p.y+vy*t+gravity*t*t/2;if(y>G-20||x>W)break;ellipse(x,y,4.2-t*1.7,4.2-t*1.7,'#fff8d4','#657849',.8)}}nut(p.x,p.y,-.15)}else{line([[194,427],[225,437],[249,428]],'#543a2c',7)}slingFront();if(phase==='ready')line([[p.x,p.y+1],[249,428]],'#4b322a',8);

 if(phase==='ready'&&!dragging&&shots===0){ctx.save();ctx.globalAlpha=.72+.15*Math.sin(ts*.005);line([[204,390],[170,390],[181,382]],'#fff9d8',4);line([[170,390],[181,398]],'#fff9d8',4);ctx.restore()}
 for(let p of particles){ctx.globalAlpha=Math.min(1,p.life/.25);if(p.text){ctx.font='900 25px Trebuchet MS';ctx.strokeStyle='#4e4939';ctx.lineWidth=4;ctx.strokeText(p.text,p.x-29,p.y);ctx.fillStyle=p.c;ctx.fillText(p.text,p.x-29,p.y)}else{ellipse(p.x,p.y,p.r,p.r*.7,p.c)}ctx.globalAlpha=1}
 ctx.restore()}
function tick(t){let dt=Math.min(.05,(t-(ts||t))/1000);ts=t;if(!paused){accum+=dt;while(accum>=1/120){physics(1/120);accum-=1/120}}for(let p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(!p.text)p.vy+=gravity*.3*dt}particles=particles.filter(p=>p.life>0);shake=Math.max(0,shake-dt*25);draw();requestAnimationFrame(tick)}
reset();requestAnimationFrame(tick);
