'use strict';
const canvas=document.querySelector('#game');let ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id), W=1200,H=650,G=552,anchor={x:220,y:443},R=22,gravity=690;
let level=0,score=0,shots=0,stock=0,bodies=[],particles=[],trail=[],shot=null,drag=null,aim={x:anchor.x,y:anchor.y},dragging=false,paused=false,phase='ready',timer=0,shake=0,flash=0,ts=0,accum=0,muted=false,quietTime=0,mode='campaign',daily=null,activeDef=null,chapterPage=0,winClock=0,combo=0,comboClock=0,world=0,initialTargets=0;
let saved={},records={},dailyRecords={},lastPlayed=0;try{saved=JSON.parse(localStorage.getItem('acorn-assault-stars')||'{}');records=JSON.parse(localStorage.getItem('acorn-assault-scores')||'{}');dailyRecords=JSON.parse(localStorage.getItem('acorn-assault-daily')||'{}');lastPlayed=Number(localStorage.getItem('acorn-assault-last')||0);muted=localStorage.getItem('acorn-assault-muted')==='true'}catch{}
const WORLDS=[
 {name:'Fernwood',icon:'🌿',color:'#78ad67',sky:['#8bd1d2','#dcefc3','#f9dda0'],sun:'#ffe9a0',hills:['#8eb99a','#68a28a','#86b375','#72a65e'],trees:['#73a981','#8cbb82','#437c61','#638d71'],grass:['#487949','#91bd56','#b6d968'],earth:['#6c4c34','#a4774b','#825a38'],decor:'flower'},
 {name:'Amber Orchard',icon:'🍂',color:'#e2aa63',sky:['#9fc9db','#f9dca5','#f6b777'],sun:'#fff1ba',hills:['#d6b47d','#c49865','#b99b60','#bd9c59'],trees:['#c78a50','#d9a653','#a66543','#8d674c'],grass:['#887748','#c3ab58','#e0c36a'],earth:['#73523b','#a8794b','#8d5f3b'],decor:'leaf'},
 {name:'Frostfall',icon:'❄',color:'#a2dce7',sky:['#91b9d7','#dceff2','#e9f4ef'],sun:'#f3fcf6',hills:['#a0bacd','#80a6bd','#c3dae0','#aecbd3'],trees:['#799eaa','#a0bac4','#658b93','#6a8793'],grass:['#85aeb7','#e2eef2','#fffdf9'],earth:['#536e7d','#7897a3','#647b87'],decor:'snow'},
 {name:'Copper Canyon',icon:'☀',color:'#efb07b',sky:['#94c2d4','#f7d1a4','#f7a36c'],sun:'#fff1bc',hills:['#bd9a86','#ad7864','#c58a59','#bd7a4c'],trees:['#9e9664','#b39a6a','#7f855f','#7a604d'],grass:['#8e754c','#c9a05b','#e8c577'],earth:['#704536','#b27349','#955737'],decor:'pebble'},
 {name:'Twilight Grove',icon:'✦',color:'#99becc',sky:['#637da4','#a8b4c1','#e6bfa4'],sun:'#ffdda9',hills:['#7d91ab','#667f91','#819b8b','#678980'],trees:['#628f91','#7b9f9c','#446d77','#526d74'],grass:['#406b6b','#78a48b','#9dc8a6'],earth:['#534c49','#847469','#6d5b58'],decor:'firefly'},
 {name:'Mooncap Forest',icon:'☾',color:'#ad9bdc',sky:['#324d71','#566b8e','#b4a9b8'],sun:'#e0e9ff',hills:['#657e99','#526b86','#607d82','#4d7778'],trees:['#4b7989','#648b91','#315763','#425f69'],grass:['#355e63','#69948c','#9cc7ad'],earth:['#3b4652','#63747b','#4d5e69'],decor:'firefly'}
];
const names=['Fernwood Clearing','Twin Trunks','Timber Trouble','Stone Hollow','Mossy Keep','The Grand Stump'];
const defs=[
 {shots:4, build:()=>{tower(790,0,1,'wood');target(790,521);target(790,410);}},
 {shots:4, build:()=>{tower(730,0,1,'wood');target(730,522);tower(990,0,2,'wood');target(990,522);target(990,312);}},
 {shots:5, build:()=>{tower(760,0,2,'wood');target(760,522);target(760,310);tower(1000,0,1,'glass');target(1000,522);target(1000,416);}},
 {shots:5, build:()=>{tower(810,0,2,'stone');target(810,522);target(810,312);tower(1040,0,1,'glass');target(1040,522);}},
 {shots:5, build:()=>{tower(720,0,1,'glass');tower(950,0,2,'wood');target(720,522);target(720,416);target(950,522);target(950,312);}},
 {shots:6, build:()=>{tower(700,0,2,'wood');tower(965,0,3,'stone');target(700,522);target(700,312);target(965,522);target(965,416);target(965,206);}}
];
// Campaign levels are built from original, seeded structural recipes.
function random(seed){let n=seed>>>0;return()=>{n+=0x6D2B79F5;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function makeTower(x,floors,materials,positions,width=150,base=0){
 const foot=G-base,side=width/2-15;
 for(let j=0;j<floors;j++){const y=foot-j*105,mat=materials[j%materials.length];block(x-side,y-43,24,86,mat);block(x+side,y-43,24,86,mat);block(x,y-95,width,19,j%2?'wood':mat)}
 for(const j of positions)target(x,foot-j*105-23.5)
}
function arch(x,width,mat,topCount=1){const h=83;block(x-width/2+15,G-h/2,26,h,mat);block(x+width/2-15,G-h/2,26,h,mat);block(x,G-h-9,width,19,'wood');target(x,G-23.5);for(let k=0;k<topCount;k++)target(x+(k-(topCount-1)/2)*58,G-h-19-23.5)}
function crates(x,mat,levels=1){for(let j=0;j<levels;j++)block(x,G-22-j*44,86,44,mat);target(x,G-levels*44-23.5)}
const recipeNames=['Watchtower','Crossing','Twin Perches','Glassworks','High and Low','The Arch','Triple Tangle','Ramparts','Hidden Hollow','Timber Bridge','Stone Steps','Fortress'];
function makeRecipe(seed,zone,index,dailyMode=false){const rng=random(seed),jitter=()=>Math.round((rng()-.5)*18),mat=zone===0?'wood':zone===1?'wood':zone===2?'glass':zone===3?'stone':zone===4?'glass':'stone',other=zone>1?'wood':'glass',mats=[mat,other,'wood'];
 const style=index%12, hard=zone>=3, pos=(v)=>v+jitter(),width=style===6||style===10?124:140;
 const left=pos(680),right=pos(975),center=pos(830),far=pos(1040);
 let build,shots=4+Math.floor(zone/3),par=2+Math.floor(zone/3);
 switch(style){
 case 0:build=()=>{makeTower(center,2+(hard?1:0),mats,[0,1,2+(hard?1:0)],width);crates(pos(560),other,1)};break;
 case 1:build=()=>{arch(center,240,mat,2);crates(far,other,1)};break;
 case 2:build=()=>{makeTower(left,1,mats,[0,1],width);makeTower(right,2,[other,mat],[0,2],width)};break;
 case 3:build=()=>{makeTower(left,2,['glass','wood'],[0,1,2],width);makeTower(right,1,[mat],[0,1],width)};shots++;break;
 case 4:build=()=>{crates(pos(555),other,1);makeTower(pos(790),3,mats,[0,2,3],width);target(far,G-23.5)};shots++;break;
 case 5:build=()=>{arch(pos(690),222,mat,1);makeTower(right,2,[other,mat],[0,2],width)};break;
 case 6:build=()=>{makeTower(pos(605),1,[other],[0,1],width);makeTower(pos(805),1,[mat],[0,1],width);makeTower(pos(1010),hard?2:1,[other,'wood'],[0,hard?2:1],width)};shots+=2;par++;break;
 case 7:build=()=>{makeTower(left,hard?3:2,[mat,'wood',other],[0,hard?3:2],width);makeTower(right,2,[other,mat],[0,1,2],width)};shots++;break;
 case 8:build=()=>{makeTower(center,3,[other,mat,'wood'],[0,1,2,3],width);target(pos(580),G-23.5);target(far,G-23.5)};shots+=2;par++;break;
 case 9:build=()=>{arch(center,260,other,2);makeTower(pos(550),1,[mat],[0,1],116);target(far+25,G-23.5)};shots+=2;par++;break;
 case 10:build=()=>{crates(pos(600),other,1);makeTower(pos(805),2,[other,mat],[0,2],width);makeTower(pos(1020),3,[mat,other,'wood'],[1,3],width)};shots+=2;par++;break;
 default:build=()=>{makeTower(left,3,[mat,other,'wood'],[0,2,3],width);makeTower(right,3,[other,mat,'wood'],[0,1,3],width)};shots+=2;par++;break;
 }
 // Seeded offsets are captured once so a restart always reproduces the same layout.
 return {name:(dailyMode?'Daily '+recipeNames[style]:WORLDS[zone].name+' '+recipeNames[style]),world:zone,shots:dailyMode?Math.max(3,shots-1):shots,par,seed,build};
}
// The recipe's jitter must restart identically every time; construct from a fixed seed per launch.
for(let i=6;i<72;i++){const zone=Math.floor(i/12),index=i%12,seed=3817+i*7919;const recipe=makeRecipe(seed,zone,index);defs.push({...recipe,build:()=>makeRecipe(seed,zone,index).build()});names.push(recipe.name)}
defs.slice(0,6).forEach((d,i)=>{d.world=0;d.par=i<2?2:3;d.name=names[i]});
function dateKey(){let d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function dailyRecipe(date=dateKey()){let seed=2166136261;for(let c of date)seed=Math.imul(seed^c.charCodeAt(0),16777619);seed>>>=0;const zone=seed%WORLDS.length,index=(seed>>>7)%12;const recipe=makeRecipe(seed,zone,index,true);return {...recipe,date,build:()=>makeRecipe(seed,zone,index,true).build()}}
function saveProgress(){try{localStorage.setItem('acorn-assault-stars',JSON.stringify(saved));localStorage.setItem('acorn-assault-scores',JSON.stringify(records));localStorage.setItem('acorn-assault-daily',JSON.stringify(dailyRecords));localStorage.setItem('acorn-assault-last',String(level));localStorage.setItem('acorn-assault-muted',String(muted))}catch{}}
function bestScore(){return mode==='daily'?(dailyRecords[daily.date]?.score||0):(records[level]||0)}
function body(o){const b={vx:0,vy:0,angle:0,spin:0,alive:true,...o};
 b.mass=b.type==='nut'?2.5:b.type==='target'?1.1:Math.max(.7,b.w*b.h/1700)*(b.mat==='stone'?1.6:1);
 b.boundingRadius=b.r||Math.hypot(b.w,b.h)/2;b.invMass=1/b.mass;b.invInertia=1/(b.r?b.mass*b.r*b.r/2:b.mass*(b.w*b.w+b.h*b.h)/12);bodies.push(b);return b}
function block(x,y,w,h,mat){return body({type:'block',x,y,w,h,mat,hp:mat==='stone'?2:1})}
function target(x,y){return body({type:'target',x,y,r:23,w:46,h:46})}
function tower(x,base,stories,mat){let bottom=G-base;for(let j=0;j<stories;j++){let floor=bottom-j*105;block(x-58,floor-43,24,86,mat);block(x+58,floor-43,24,86,mat);block(x,floor-95,156,19,j%2?'wood':mat)}}
function reset(n=level,nextMode=mode){
 mode=nextMode;if(mode==='campaign'){level=Math.min(defs.length-1,Math.max(0,n));activeDef=defs[level]}else{daily=dailyRecipe();activeDef=daily}
 score=0;shots=0;stock=activeDef.shots;phase='ready';paused=false;dragging=false;drag=null;aim={...anchor};bodies=[];particles=[];trail=[];shot=null;timer=0;quietTime=0;shake=0;winClock=0;combo=0;comboClock=0;world=activeDef.world||0;activeDef.build();initialTargets=bodies.filter(b=>b.type==='target').length;
 $('overlay').classList.remove('show');$('panel').classList.remove('wide');$('chapter').textContent=mode==='daily'?'Daily · '+WORLDS[world].name:('Level '+(level+1)+' · '+WORLDS[world].name);$('stageName').textContent=mode==='daily'?activeDef.name:activeDef.name||names[level];$('tip').textContent='Pull back, aim and release!';$('daily').classList.toggle('active',mode==='daily');$('daily').setAttribute('aria-pressed',String(mode==='daily'));$('sound').textContent=muted?'×':'♪';backdrop();updateHUD();saveProgress()
}
function updateHUD(){
 $('score').textContent=score.toLocaleString();$('best').textContent=bestScore().toLocaleString();$('targets').textContent=bodies.filter(b=>b.type==='target'&&b.alive).length+'/'+initialTargets;$('ammo').innerHTML=Array.from({length:stock},(_,i)=>'<i class="nut '+(i<stock-shots?'':'used')+'"></i>').join('');$('remaining').textContent=(stock-shots)+'/'+stock
}
let audio;function sound(kind){if(muted)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;const arr=kind==='launch'?[410,100,.15,'triangle']:kind==='pop'?[620,135,.18,'sine']:kind==='win'?[420,840,.4,'triangle']:[110,45,.12,'triangle'];o.type=arr[3];o.frequency.setValueAtTime(arr[0],t);o.frequency.exponentialRampToValueAtTime(arr[1],t+arr[2]);g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+arr[2]);o.connect(g);g.connect(audio.destination);o.start();o.stop(t+arr[2]);}catch{}}
function burst(x,y,color,n=17){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,v=80+Math.random()*220;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-30,life:.5+Math.random()*.55,max:1,c:color,r:2+Math.random()*6})}}
function destroy(b){if(!b.alive)return;b.alive=false;if(b.type==='target'){combo=comboClock>0?combo+1:1;comboClock=2.2;let reward=1000+Math.max(0,combo-1)*200;score+=reward;burst(b.x,b.y,'#a863c2',30);particles.push({x:b.x,y:b.y-18,vx:0,vy:-55,life:1.25,max:1.25,text:'+'+reward,c:'#fff3ba',r:14});if(combo>1)particles.push({x:b.x,y:b.y-55,vx:0,vy:-38,life:1.3,max:1.3,text:combo+'× combo!',c:'#ffdc72',r:14});sound('pop');shake=5}else{score+=120;burst(b.x,b.y,b.mat==='glass'?'#97dfd9':b.mat==='stone'?'#899e93':'#c88c49',12);sound('hit');shake=3}updateHUD()}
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
 if(b!==ground&&((a.x-b.x)**2+(a.y-b.y)**2)>(a.boundingRadius+b.boundingRadius)**2)return;
 if(b===ground&&a.y+a.boundingRadius<G)return;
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
 if(remaining===0&&shots>0){winClock+=dt;if(winClock>.65){finish(true);return}}else winClock=0;comboClock=Math.max(0,comboClock-dt);
 if(phase!=='flying')return;
 timer+=dt;
 if(shot&&shot.alive&&timer<5){if(!trail.length||Math.hypot(shot.x-trail.at(-1).x,shot.y-trail.at(-1).y)>20)trail.push({x:shot.x,y:shot.y});if(trail.length>35)trail.shift()}
 const moving=bodies.some(b=>b.alive&&b.type!=='nut'&&(Math.abs(b.vx)+Math.abs(b.vy)+Math.abs(b.spin)*Math.max(b.w,b.h)/2>16));
 quietTime=moving?0:quietTime+dt;
 const shotDone=!shot||!shot.alive||timer>4.5||(timer>1.4&&Math.hypot(shot.vx,shot.vy)<95&&shot.y>G-60)||(shot.x>W+20&&shot.vx>=0);
 if((shotDone&&quietTime>.7)||timer>(shots>=stock?12:9)){
  if(shot)shot.alive=false;shot=null;trail=[];quietTime=0;
  if(shots>=stock){finish(remaining===0)}
  else{phase='ready';aim={...anchor};$('tip').textContent='Aim your next acorn!'}
 }
}
function launch(){let dx=anchor.x-aim.x,dy=anchor.y-aim.y;if(Math.hypot(dx,dy)<12){aim={...anchor};return}shots++;shot=body({type:'nut',x:aim.x,y:aim.y,r:R,w:R*2,h:R*2,vx:dx*9.5,vy:dy*9.5,spin:4});phase='flying';dragging=false;trail=[];timer=0;quietTime=0;updateHUD();sound('launch');$('tip').textContent='Watch the timber tumble!'}
function finish(win){
 phase='ended';paused=true;dragging=false;let stars=win?(shots<=activeDef.par?3:shots<=activeDef.par+1?2:1):0,bonus=win?(stock-shots)*250:0;score+=bonus;let oldBest=bestScore(),record=win&&score>oldBest;
 if(win){if(mode==='daily'){let old=dailyRecords[daily.date]||{};dailyRecords[daily.date]={stars:Math.max(old.stars||0,stars),score:Math.max(old.score||0,score),shots:Math.min(old.shots||Infinity,shots)}}else{saved[level]=Math.max(saved[level]||0,stars);records[level]=Math.max(records[level]||0,score)}saveProgress();sound('win');for(let i=0;i<28;i++)particles.push({x:W*.5+(Math.random()-.5)*400,y:180+Math.random()*100,vx:(Math.random()-.5)*220,vy:-100-Math.random()*140,life:1.5+Math.random(),max:2,c:['#f8d66c','#b4e68d','#ed9661','#a9d9ed'][i%4],r:4+Math.random()*5})}
 updateHUD();
 show('<div class="result-badge">'+(win?'✦':'↻')+'</div><div class="stars">'+('★'.repeat(stars)+'☆'.repeat(3-stars))+'</div><h1>'+(win?(mode==='daily'?'Daily cleared!':level===defs.length-1?'Forest saved!':'Level cleared!'):'Out of acorns!')+'</h1><p>'+(win?(record?'New personal best!':'Brilliant shooting!'):'Try a different angle or knock the supports out first.')+'</p><div class="result-stats"><div><small>FINAL SCORE</small><b>'+score.toLocaleString()+'</b></div><div><small>'+ (win?'UNUSED ACORNS':'TARGETS LEFT')+'</small><b>'+(win?stock-shots:bodies.filter(b=>b.type==='target'&&b.alive).length)+'</b></div></div>'+(win&&mode==='campaign'&&level<defs.length-1?'<button class="big" id="next">Next level</button>':'')+'<button class="secondary" id="retry">Play again</button><button class="secondary" id="choose">Level map</button>');if($('next'))$('next').onclick=()=>reset(level+1,'campaign');$('retry').onclick=()=>reset();$('choose').onclick=()=>levels()
}
function show(html,wide=false){$('panel').innerHTML=html;$('panel').classList.toggle('wide',wide);$('overlay').classList.add('show')}
function levels(page=mode==='campaign'?Math.floor(level/12):chapterPage){paused=true;dragging=false;aim={...anchor};chapterPage=Math.max(0,Math.min(WORLDS.length-1,page));let start=chapterPage*12,finished=Object.keys(saved).filter(k=>+k<defs.length&&saved[k]>0).length,totalStars=Object.entries(saved).reduce((n,[k,v])=>n+(+k<defs.length?Number(v)||0:0),0),d=dailyRecipe(),dailyBest=dailyRecords[d.date];
 show('<div class="map-head"><div><h1>Forest adventures</h1><p>'+finished+' / '+defs.length+' cleared · '+totalStars+' / '+(defs.length*3)+' stars</p></div><button class="close" id="back" aria-label="Back to game">×</button></div><button class="daily-card" id="playDaily"><span class="daily-icon">☀</span><span><b>Daily challenge</b><small>'+new Date(d.date+'T12:00:00').toLocaleDateString(undefined,{month:'long',day:'numeric'})+' · '+(dailyBest?'Best '+dailyBest.score.toLocaleString():'A fresh target layout')+'</small></span><strong>Play</strong></button><div class="world-tabs">'+WORLDS.map((w,i)=>'<button data-world="'+i+'" class="world-tab '+(i===chapterPage?'active':'')+'" style="--world:'+w.color+'"><span>'+w.icon+'</span><small>'+w.name+'</small></button>').join('')+'</div><div class="map-caption"><b>'+WORLDS[chapterPage].name+'</b><span>Levels '+(start+1)+'–'+(start+12)+'</span></div><div class="levels">'+defs.slice(start,start+12).map((d,j)=>{let i=start+j;return '<button data-level="'+i+'" title="'+d.name+'" class="level '+(i===level&&mode==='campaign'?'current':'')+(saved[i]?' cleared':'')+'">'+(i+1)+'<small>'+('★'.repeat(saved[i]||0)+'☆'.repeat(3-(saved[i]||0)))+'</small></button>'}).join('')+'</div>',true);
 document.querySelectorAll('[data-world]').forEach(e=>e.onclick=()=>levels(+e.dataset.world));document.querySelectorAll('[data-level]').forEach(e=>e.onclick=()=>reset(+e.dataset.level,'campaign'));$('playDaily').onclick=()=>reset(level,'daily');$('back').onclick=()=>{if(phase==='ended')reset();else resume()}
}
function resume(){paused=false;$('overlay').classList.remove('show')}
function pause(){if(phase==='ended')return;paused=true;dragging=false;aim={...anchor};show('<div class="result-badge">Ⅱ</div><h1>Take a breather</h1><p>'+activeDef.name+'</p><button class="big" id="resume">Resume</button><button class="secondary" id="retry">Restart</button><button class="secondary" id="choose">Level map</button>');$('resume').onclick=resume;$('retry').onclick=()=>reset();$('choose').onclick=()=>levels()}
$('restart').onclick=()=>reset();$('select').onclick=()=>levels();$('daily').onclick=()=>{if(mode==='daily')levels();else{paused=true;dragging=false;let d=dailyRecipe(),best=dailyRecords[d.date];show('<div class="result-badge">☀</div><h1>Daily challenge</h1><p>'+new Date(d.date+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})+' · '+WORLDS[d.world].name+'</p><div class="result-stats"><div><small>BEST SCORE</small><b>'+(best?best.score.toLocaleString():'—')+'</b></div><div><small>ACORNS</small><b>'+d.shots+'</b></div></div><button class="big" id="dailyStart">Play today</button><button class="secondary" id="dailyBack">Back</button>');$('dailyStart').onclick=()=>reset(level,'daily');$('dailyBack').onclick=resume}};
$('pause').onclick=pause;$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'×':'♪';$('sound').ariaLabel=muted?'Unmute sound':'Mute sound';saveProgress()}
function viewport(w,h){const scale=Math.min(w/W,h/H);return {scale,x:(w-W*scale)/2,y:(h-H*scale)/2}}
function point(e){let r=canvas.getBoundingClientRect(),v=viewport(r.width,r.height);return{x:(e.clientX-r.left-v.x)/v.scale,y:(e.clientY-r.top-v.y)/v.scale}}
const fullscreenButton=$('fullscreen'),shell=document.querySelector('.shell');
function updateFullscreen(){const on=!!(document.fullscreenElement||document.webkitFullscreenElement);fullscreenButton.textContent=on?'⤢':'⛶';fullscreenButton.title=on?'Exit full screen':'Enter full screen';fullscreenButton.setAttribute('aria-label',fullscreenButton.title)}
fullscreenButton.onclick=async()=>{try{if(document.fullscreenElement||document.webkitFullscreenElement){const exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit)await exit.call(document);return}const request=shell.requestFullscreen||shell.webkitRequestFullscreen;if(!request)throw new Error('Unsupported');await request.call(shell);try{await screen.orientation?.lock?.('landscape')}catch{}updateFullscreen()}catch{$('tip').textContent='Rotate to landscape for the full playfield.'}};
document.addEventListener('fullscreenchange',updateFullscreen);document.addEventListener('webkitfullscreenchange',updateFullscreen);

canvas.addEventListener('pointerdown',e=>{if(phase!=='ready'||paused)return;let p=point(e);if(Math.hypot(p.x-anchor.x,p.y-anchor.y)>100)return;dragging=true;canvas.setPointerCapture(e.pointerId);drag=p;aim={...anchor};e.preventDefault()});
canvas.addEventListener('pointermove',e=>{if(!dragging)return;let p=point(e),dx=p.x-drag.x,dy=p.y-drag.y;dx=Math.min(0,dx);let d=Math.hypot(dx,dy),k=Math.min(1,120/(d||1));aim={x:anchor.x+dx*k,y:anchor.y+dy*k};$('tip').textContent='Release to launch!';e.preventDefault()});
canvas.addEventListener('pointerup',()=>{if(dragging){dragging=false;launch()}});canvas.addEventListener('pointercancel',()=>{dragging=false;aim={...anchor}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!(document.fullscreenElement||document.webkitFullscreenElement)){if(paused&&phase!=='ended')resume();else pause()}if(e.key.toLowerCase()==='r')reset();if(phase==='ready'&&!paused&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key)){e.preventDefault();if(e.key===' '){launch();return}let delta={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[e.key];let x=Math.min(0,aim.x-anchor.x+delta[0]),y=aim.y-anchor.y+delta[1],d=Math.hypot(x,y);let k=Math.min(1,120/(d||1));aim={x:anchor.x+x*k,y:anchor.y+y*k};dragging=true}});
function path(points,fill,stroke,width=3){ctx.beginPath();ctx.moveTo(...points[0]);for(let p of points.slice(1))ctx.lineTo(...p);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function ellipse(x,y,rx,ry,color,stroke,w=2){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}}
function rr(x,y,w,h,r,fill,stroke,sw=2){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=sw;ctx.stroke()}}
function line(points,color,w=2){ctx.beginPath();ctx.moveTo(...points[0]);for(let p of points.slice(1))ctx.lineTo(...p);ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}
function cloud(x,y,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.globalAlpha=.62;ellipse(0,10,69,18,'#f9f3d2');ellipse(-19,0,28,24,'#f9f3d2');ellipse(23,-6,34,29,'#f9f3d2');ellipse(59,9,28,16,'#f9f3d2');ctx.restore()}
function tree(x,y,s,c1,c2,kind='round'){
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);path([[-17,0],[-9,-82],[-8,-140],[8,-140],[12,-78],[18,0]],c2);line([[0,-60],[-38,-104]],c2,9);line([[3,-80],[41,-113]],c2,9);
 if(kind==='pine'){
  for(let j=0;j<3;j++){let h=-176+j*47;path([[0,h],[-56-j*8,h+90],[0,h+78],[56+j*8,h+90]],c1);line([[0,h+5],[-46-j*8,h+82]],'#d8f1e337',4)}
 }else{ellipse(-39,-110,43,46,c1);ellipse(42,-108,44,48,c1);ellipse(-8,-155,54,62,c1);ellipse(5,-100,61,46,c1);ctx.globalAlpha=.15;ellipse(-26,-153,28,37,'#ffffdb');ellipse(30,-121,26,28,'#ffffdb');ctx.globalAlpha=1}
 ctx.restore()
}
function hill(base,fill,points){ctx.beginPath();ctx.moveTo(0,H);ctx.lineTo(0,base);for(let p of points)ctx.bezierCurveTo(...p);ctx.lineTo(W,H);ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
let bg=document.createElement('canvas');bg.width=W;bg.height=H;
function drawBG(){
 const theme=WORLDS[world]||WORLDS[0],r=random(301+world*713),sky=ctx.createLinearGradient(0,0,0,G);sky.addColorStop(0,theme.sky[0]);sky.addColorStop(.6,theme.sky[1]);sky.addColorStop(1,theme.sky[2]);ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 const sunX=world===5?940:875,sunY=world===5?132:142;
 ellipse(sunX,sunY,103,103,theme.sun+'27');ellipse(sunX,sunY,84,84,theme.sun+'4c');ellipse(sunX,sunY,62,62,theme.sun);
 if(world!==5){cloud(290,162,.79);cloud(616,121,.57);cloud(1090,219,.82);cloud(105,242,.55)}else{for(let i=0;i<46;i++){let x=45+r()*1110,y=78+r()*215;ellipse(x,y,1+r()*1.8,1+r()*1.8,'#f5f0dca9')}ellipse(sunX+19,sunY-17,48,48,theme.sky[0])}
 if(world===2){path([[0,347],[135,188],[218,305],[342,133],[445,315],[582,179],[731,348],[914,147],[1100,332],[1200,205],[1200,480],[0,480]],'#c3dbe6');path([[98,231],[135,188],[171,257],[135,242],[118,252]],'#f5fcfc');path([[278,224],[342,133],[410,244],[346,214],[324,250]],'#f5fcfc');path([[855,215],[914,147],[971,232],[919,211],[901,233]],'#f5fcfc')}
 if(world===3){path([[0,350],[0,242],[104,242],[125,198],[246,198],[284,260],[330,260],[350,330],[498,330],[528,236],[702,236],[733,175],[895,175],[916,261],[1064,261],[1114,223],[1200,223],[1200,430],[0,430]],'#b88772');line([[0,282],[104,282],[135,247],[242,247],[282,295],[328,295]],'#e6be9755',5)}
 hill(355,theme.hills[0],[[115,233,185,255,320,350],[470,205,560,210,700,344],[820,260,980,230,1200,312]]);
 hill(420,theme.hills[1],[[180,350,240,350,385,435],[510,355,640,295,780,392],[950,335,1100,325,1200,370]]);
 for(let i=0;i<17;i++){let tx=i*77-15+(r()-.5)*36,sc=.42+r()*.5;tree(tx,498,sc,theme.trees[i%2],theme.trees[3],world===2||world===5?'pine':'round')}
 hill(485,theme.hills[2],[[170,405,290,415,415,477],[550,425,640,428,720,485],[860,435,1080,407,1200,476]]);hill(515,theme.hills[3],[[100,475,240,483,350,513],[510,478,650,470,780,514],[970,477,1080,474,1200,505]]);
 for(let i=0;i<28;i++){let x=r()*W,y=505+r()*30;ellipse(x,y,8+r()*21,3+r()*5,theme.grass[0]+'66')}
 tree(-25,552,1.38,theme.trees[2],theme.trees[3],world===2||world===5?'pine':'round');tree(1190,552,1.53,theme.trees[2],theme.trees[3],world===2||world===5?'pine':'round');
 // Soil strata and individual stones / roots.
 ctx.fillStyle=theme.earth[0];ctx.fillRect(0,G,W,H-G);ctx.fillStyle=theme.earth[1];ctx.fillRect(0,G+6,W,38);ctx.fillStyle=theme.earth[2];ctx.fillRect(0,G+44,W,H-G-44);
 for(let i=0;i<85;i++){let x=r()*W,y=G+20+r()*75;ellipse(x,y,3+r()*10,1+r()*4,i%3?theme.earth[0]+'8a':theme.earth[1]+'c0')}
 ctx.fillStyle=theme.grass[0];ctx.fillRect(0,G-5,W,15);ctx.fillStyle=theme.grass[1];ctx.fillRect(0,G-9,W,13);
 for(let i=0;i<150;i++){let x=i*8;path([[x,G-3],[x+3,G-11-r()*8],[x+6,G-3]],theme.grass[2])}
 for(let i=0;i<32;i++){let x=22+i*37+(r()-.5)*15;
  if(theme.decor==='snow'){ellipse(x,G-7,9+r()*8,4+r()*4,'#f7fcf8');continue}
  if(theme.decor==='pebble'){ellipse(x,G-10,8+r()*6,4+r()*5,'#a78c69');continue}
  line([[x,G-8],[x-7,G-17-r()*12]],theme.grass[0],3);line([[x,G-8],[x+4,G-23-r()*8]],theme.grass[0],3);
  if(i%3===1){if(theme.decor==='leaf'){ellipse(x+4,G-20,7,4,'#e8ad63')}else{ellipse(x+4,G-27,5,5,world>3?'#b9e3b6':'#f5e58f');ellipse(x+4,G-27,2,2,'#d79856')}}
 }
 // Foreground fern silhouettes add depth without interfering with play.
 for(let i=0;i<5;i++){let x=i<2?8+i*36:W-10-(i-2)*35,y=G-5;line([[x,y],[x-5,y-23]],theme.grass[0],3);for(let k=1;k<5;k++){let yy=y-k*5;ellipse(x-4-k,yy,8-k,3,theme.grass[0]);ellipse(x+3+k,yy-2,8-k,3,theme.grass[0])}}
}
function nut(x,y,a=0){ctx.save();ctx.translate(x,y);ctx.rotate(a);ellipse(0,4,21,23,'#e8ad55','#67442b',3);ellipse(-7,6,9,15,'#fce09b');path([[-22,-8],[-17,-21],[0,-26],[18,-19],[23,-7],[17,-2],[-17,-2]],'#80502e','#4f3828',3);for(let i=0;i<4;i++)line([[-17+i*10,-16],[-12+i*10,-7]],'#b57a48',2);line([[0,-25],[3,-32],[9,-32]],'#68442b',5);ellipse(-7,5,4,6,'#342d25');ellipse(8,5,4,6,'#342d25');ellipse(-8,3,1.5,2,'white');ellipse(7,3,1.5,2,'white');line([[-5,14],[0,16],[5,13]],'#67442b',2);ctx.restore()}
function mushroom(b){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.angle);ellipse(0,8,15,17,'#e8cab7','#633e62',3);ellipse(-7,20,8,4,'#d5b0a0','#633e62',2);ellipse(7,20,8,4,'#d5b0a0','#633e62',2);ctx.beginPath();ctx.moveTo(-25,2);ctx.bezierCurveTo(-25,-35,25,-35,25,2);ctx.quadraticCurveTo(0,13,-25,2);ctx.fillStyle='#ad6cc7';ctx.fill();ctx.strokeStyle='#613c70';ctx.lineWidth=3;ctx.stroke();ellipse(-11,-13,6,4,'#edc5dc');ellipse(8,-18,5,4,'#edc5dc');ellipse(18,-7,3,3,'#edc5dc');let look=shot&&shot.alive?Math.max(-1.8,Math.min(1.8,(shot.x-b.x)/100)):-.8,blink=((ts/1000+b.x/97)%5)<.10;ellipse(-7,8+0,blink?4:3.8,blink?1:5,'#483044');ellipse(7,8,blink?4:3.8,blink?1:5,'#483044');if(!blink){ellipse(-7+look,6.5,1.1,1.5,'#fff7e8');ellipse(7+look,6.5,1.1,1.5,'#fff7e8')}if(Math.abs(b.vx)+Math.abs(b.vy)>100){ellipse(0,17,4,4,'#75485d')}else line([[-4,17],[0,15],[4,17]],'#75485d',2);ctx.restore()}
function drawBlock(b){ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.angle);let x=-b.w/2,y=-b.h/2,colors=b.mat==='stone'?['#849e9a','#b5cac0','#496660']:b.mat==='glass'?['#83d2d0','#c8f0e6','#407e7a']:['#c58c46','#f0be70','#754a29'];rr(x,y,b.w,b.h,3,colors[0],colors[2],2.8);rr(x+3,y+3,b.w-6,b.h-6,2,colors[0],colors[1],2);if(b.mat==='wood'){if(b.w>b.h){line([[x+7,0],[x+b.w*.34,-3],[x+b.w*.67,2],[x+b.w-7,-1]],'#956039',2)}else{line([[0,y+6],[2,y+b.h*.35],[-2,y+b.h*.68],[0,y+b.h-6]],'#956039',2)}ellipse(x+7,y+7,2,2,'#754a29');ellipse(x+b.w-7,y+b.h-7,2,2,'#754a29')}else if(b.mat==='glass'){line([[x+5,y+b.h-5],[x+b.w-5,y+5]],'#d9fff3',3)}else{line([[x+b.w*.35,y+5],[x+b.w*.45,y+b.h*.4],[x+b.w*.3,y+b.h*.7]],'#6c8582',2);if(b.hp<2)line([[x+b.w*.1,y+3],[x+b.w*.4,y+b.h*.35],[x+b.w*.22,y+b.h*.6],[x+b.w*.75,y+b.h-3]],'#334f4e',2.4)}ctx.restore()}
function squirrel(p){
 const pull=phase==='ready'?Math.min(25,Math.max(0,(anchor.x-p.x)*.19)):0,hop=phase==='flying'?Math.max(0,1-timer*2.5)*8:0;
 ctx.save();ctx.translate(163-pull,547-hop);ctx.scale(1.08,1.08);ellipse(0,3,42,6,'#426c42');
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
 let blink=((ts/1000)%5.3)<.12;ellipse(11,-68,8,blink?1.8:10,'#fff9df','#633924',1.5);if(!blink){ellipse(14,-67,3.8,6,'#3a2925');ellipse(15,-69,1.5,2,'white')}line([[6,-81],[17,-79]],'#633924',3);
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
 const theme=WORLDS[world],sky=ctx.createLinearGradient(0,0,0,ch);sky.addColorStop(0,theme.sky[0]);sky.addColorStop(.7,theme.sky[1]);sky.addColorStop(1,theme.sky[2]);ctx.fillStyle=sky;ctx.fillRect(0,0,cw,ch);
 // Extend the soil to the device edges; the playable world stays proportional.
 ctx.fillStyle=theme.earth[2];ctx.fillRect(0,view.y+G*v,cw,ch-(view.y+G*v));ctx.fillStyle=theme.grass[1];ctx.fillRect(0,view.y+(G-9)*v,cw,13*v);
 ctx.setTransform(v,0,0,v,view.x,view.y);
 if(view.x>0){ctx.save();ctx.scale(-1,1);ctx.drawImage(bg,0,0,W,H);ctx.restore();ctx.save();ctx.translate(W*2,0);ctx.scale(-1,1);ctx.drawImage(bg,0,0,W,H);ctx.restore()}
 ctx.drawImage(bg,0,0);ctx.save();if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);ellipse(220,553,40,7,'#263c3545');
 for(let i=0;i<15;i++){let t=ts*.001,x=((i*127+Math.sin(t*.8+i)*24+t*(world===2?6:3))%W+W)%W,y=110+((i*37+t*(world===2?11:4))%360);ctx.globalAlpha=.28+.16*Math.sin(t+i);ellipse(x,y,world===2?2.8:2,world===2?2.8:1.5,world>3?'#e6f6be':'#fffde3');ctx.globalAlpha=1}
 for(let b of bodies){if(!b.alive)continue;if(b.type==='block')drawBlock(b);else if(b.type==='target')mushroom(b);else nut(b.x,b.y,b.angle)}
 for(let i=0;i<trail.length;i++){let p=trail[i];ctx.globalAlpha=.2+.65*i/trail.length;ellipse(p.x,p.y,3.5,3.5,'#fffbdf');ctx.globalAlpha=1}
 let p=phase==='ready'?aim:anchor;squirrel(p);slingBack();if(phase==='ready'){line([[194,427],[p.x,p.y]],'#4b322a',8);if(dragging){let vx=(anchor.x-p.x)*9.5,vy=(anchor.y-p.y)*9.5;for(let t=.10;t<1.75;t+=.10){let x=p.x+vx*t,y=p.y+vy*t+gravity*t*t/2;if(y>G-20||x>W)break;ellipse(x,y,Math.max(2,5-t*2),Math.max(2,5-t*2),'#fff8d4','#325745',1.2)}}nut(p.x,p.y,-.15);if(dragging){let power=Math.min(1,Math.hypot(p.x-anchor.x,p.y-anchor.y)/120);rr(142,363,156,14,7,'#26483ed9','#fff0c5',1.5);if(power>.015)rr(145,366,150*power,8,4,power>.85?'#ffca63':'#bde58f');ctx.font='900 12px Trebuchet MS';ctx.fillStyle='#fff7dc';ctx.textAlign='center';ctx.fillText(Math.round(power*100)+'% POWER',220,355);ctx.textAlign='left'}}else{line([[194,427],[225,437],[249,428]],'#543a2c',7)}slingFront();if(phase==='ready')line([[p.x,p.y+1],[249,428]],'#4b322a',8);

 if(phase==='ready'&&!dragging&&shots===0&&level===0&&mode==='campaign'){ctx.save();ctx.globalAlpha=.72+.15*Math.sin(ts*.005);line([[204,390],[170,390],[181,382]],'#fff9d8',4);line([[170,390],[181,398]],'#fff9d8',4);ctx.restore()}
 for(let p of particles){ctx.globalAlpha=Math.min(1,p.life/.25);if(p.text){ctx.font='900 25px Trebuchet MS';ctx.strokeStyle='#4e4939';ctx.lineWidth=4;ctx.strokeText(p.text,p.x-29,p.y);ctx.fillStyle=p.c;ctx.fillText(p.text,p.x-29,p.y)}else{ellipse(p.x,p.y,p.r,p.r*.7,p.c)}ctx.globalAlpha=1}
 ctx.restore()}
function tick(t){let dt=Math.min(.05,(t-(ts||t))/1000);ts=t;if(!paused){accum+=dt;while(accum>=1/120){physics(1/120);accum-=1/120}}for(let p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(!p.text)p.vy+=gravity*.3*dt}particles=particles.filter(p=>p.life>0);shake=Math.max(0,shake-dt*25);draw();requestAnimationFrame(tick)}
reset(Number.isFinite(lastPlayed)?lastPlayed:0,'campaign');requestAnimationFrame(tick);
