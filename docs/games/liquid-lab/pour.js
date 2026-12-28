/* Layered liquid renderer for the real-time test tube transfer animation. */
(function(){
 const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t;
 const smooth=t=>t*t*(3-2*t),easeOut=t=>1-Math.pow(1-t,3);
 function point(t,x,y){let c=Math.cos(t.angle),s=Math.sin(t.angle);return{x:t.x+x*c-y*s,y:t.y+x*s+y*c}}
 function inner(t){
  const w=t.w-7,h=t.h-7,r=Math.min(w/2,24),top=-h/2+2,bottom=h/2-2,cy=bottom-r;
  const pts=[[-w/2,top],[w/2,top],[w/2,cy]];
  for(let k=0;k<=16;k++){let a=Math.PI*k/16;pts.push([Math.cos(a)*r,cy+Math.sin(a)*r])}
  pts.push([-w/2,cy]);return pts.map(p=>point(t,...p))
 }
 function path(ctx,pts){ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(let p of pts.slice(1))ctx.lineTo(p.x,p.y);ctx.closePath()}
 function area(pts){let a=0;for(let i=0;i<pts.length;i++){let p=pts[i],q=pts[(i+1)%pts.length];a+=p.x*q.y-p.y*q.x}return Math.abs(a)*.5}
 function below(pts,y){
  const out=[];for(let i=0;i<pts.length;i++){let a=pts[i],b=pts[(i+1)%pts.length],ai=a.y>=y,bi=b.y>=y;if(ai)out.push(a);if(ai!==bi){let f=(y-a.y)/(b.y-a.y);out.push({x:mix(a.x,b.x,f),y})}}
  return out
 }
 function levelY(poly,f,minY,maxY,total){
  if(f<=0)return maxY;if(f>=1)return minY;
  let lo=minY,hi=maxY;for(let k=0;k<15;k++){const y=(lo+hi)/2;if(area(below(poly,y))/total>f)lo=y;else hi=y}return (lo+hi)/2
 }
 function fractions(items,removed=0,addedColor=null,added=0){
  const result=items.map(color=>({color,volume:1}));
  for(let i=result.length-1;i>=0&&removed>1e-6;i--){let n=Math.min(removed,result[i].volume);result[i].volume-=n;removed-=n}
  if(addedColor!==null&&added>1e-6)result.push({color:addedColor,volume:added});
  return result.filter(v=>v.volume>1e-6)
 }
 function tubeShape(ctx,w,h){ctx.beginPath();ctx.roundRect(-w/2,-h/2,w,h,[5,5,w/2,w/2])}
 function drawTube(ctx,t,slices,colors,slosh=0,pattern=false,bubbling=false,time=0){
  const w=t.w,h=t.h;
  ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.angle);
  let body=ctx.createLinearGradient(-w/2,0,w/2,0);body.addColorStop(0,'#d8ffff3b');body.addColorStop(.26,'#e6ffff10');body.addColorStop(.6,'#14323b26');body.addColorStop(1,'#b8efff39');
  tubeShape(ctx,w,h);ctx.fillStyle=body;ctx.fill();ctx.restore();
  const poly=inner(t),xs=poly.map(v=>v.x),ys=poly.map(v=>v.y),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),total=area(poly);
  ctx.save();path(ctx,poly);ctx.clip();
  let accum=0,previous=maxY;
  for(let k=0;k<slices.length;k++){let slice=slices[k];accum+=slice.volume/4;
   const y=levelY(poly,accum,minY,maxY,total),g=ctx.createLinearGradient(minX,0,maxX,0);g.addColorStop(0,colors[slice.color].hex);g.addColorStop(.44,colors[slice.color].hex);g.addColorStop(1,colors[slice.color].hex);
   ctx.fillStyle=g;
   // Every layer has a horizontal surface, even as the glass rotates.
   ctx.beginPath();ctx.moveTo(minX-1,previous+.5);ctx.lineTo(minX-1,y);
   const wave=k===slices.length-1?slosh:0;
   ctx.bezierCurveTo(minX+(maxX-minX)*.27,y-wave,maxX-(maxX-minX)*.27,y+wave,maxX+1,y);
   ctx.lineTo(maxX+1,previous+.5);ctx.closePath();ctx.fill();
   let shade=ctx.createLinearGradient(minX,0,maxX,0);
   shade.addColorStop(0,'#ffffff3d');shade.addColorStop(.30,'#ffffff08');shade.addColorStop(1,'#00000035');
   ctx.fillStyle=shade;ctx.fill();
   ctx.strokeStyle='#ffffff4a';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(minX,y);ctx.bezierCurveTo(minX+(maxX-minX)*.27,y-wave,maxX-(maxX-minX)*.27,y+wave,maxX,y);ctx.stroke();
   if(pattern&&previous-y>12){ctx.fillStyle='#11303b9e';ctx.font='bold 14px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(colors[slice.color].symbol,t.x,(previous+y)/2)}
   previous=y;
  }
  if(bubbling&&slices.length){for(let k=0;k<5;k++){const f=(time*.002+k*.21)%1,yy=previous+3+(1-f)*Math.min(30,h*.17),xx=t.x+Math.sin(k*2.1+f*2)*w*.23;ctx.strokeStyle='rgba(255,255,255,'+(.6*(1-f))+')';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(xx,yy,2+f*2,0,Math.PI*2);ctx.stroke()}}
  ctx.restore();
  // Reflections, mouth and graduations are anchored to the moving glass.
  ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.angle);
  tubeShape(ctx,w,h);ctx.strokeStyle='#c9eee5d0';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#f2ffff82';ctx.beginPath();ctx.roundRect(-w/2+6,-h/2+12,4,Math.max(12,h-31),3);ctx.fill();
  ctx.strokeStyle='#d5fbff88';ctx.lineWidth=1.3;for(let i=1;i<=4;i++){let y=-h/2+15+i*(h-42)/5;ctx.beginPath();ctx.moveTo(w/2-12,y);ctx.lineTo(w/2-3,y);ctx.stroke()}
  let rim=ctx.createLinearGradient(0,-h/2-5,0,-h/2+6);rim.addColorStop(0,'#b2d4ce');rim.addColorStop(.5,'#769da7');rim.addColorStop(1,'#385b64');
  ctx.beginPath();ctx.roundRect(-w/2-4,-h/2-4,w+8,9,5);ctx.fillStyle=rim;ctx.fill();ctx.strokeStyle='#d8f5e9dc';ctx.lineWidth=1.6;ctx.stroke();
  ctx.restore();
 }
 function stream(ctx,a,b,hex,t,progress,dir){
  const strength=clamp(progress*9)*clamp((1-progress)*11);
  if(strength<=0)return;
  const sway=Math.sin(t*.026)*1.7, bend=Math.min(9,Math.abs(b.x-a.x)*.3+2);
  ctx.save();ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.bezierCurveTo(a.x+dir*bend,a.y+12,b.x+sway,b.y-20,b.x,b.y+5);ctx.strokeStyle=hex;ctx.lineWidth=5.5*strength+1;ctx.shadowColor=hex;ctx.shadowBlur=5;ctx.stroke();
  ctx.shadowBlur=0;ctx.strokeStyle='#ffffff6e';ctx.lineWidth=1.5*strength;ctx.stroke();
  for(let k=0;k<5;k++){let f=(t*.004+k*.20)%1;let px=mix(a.x,b.x,f)+Math.sin(f*Math.PI)*dir*bend*.4,py=mix(a.y,b.y+8,f);ctx.fillStyle='#ffffff70';ctx.beginPath();ctx.ellipse(px,py,1.2,2.4,0,0,Math.PI*2);ctx.fill()}
  ctx.restore()
 }
 function readRect(el){const r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height,angle:0}}
 window.animateLiquidPour=function({source,dest,sourceItems,destItems,amount,colors,pattern,onFlow}){
  if(!source||!dest||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return Promise.resolve();
  const sg=source.querySelector('.glass'),dg=dest.querySelector('.glass');if(!sg||!dg)return Promise.resolve();
  const canvas=document.createElement('canvas');canvas.className='pouring-canvas';canvas.setAttribute('aria-hidden','true');
  const ww=window.innerWidth,hh=window.innerHeight,dpr=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(ww*dpr);canvas.height=Math.round(hh*dpr);canvas.style.width=ww+'px';canvas.style.height=hh+'px';
  const ctx=canvas.getContext('2d');if(!ctx)return Promise.resolve();ctx.setTransform(dpr,0,0,dpr,0,0);
  const start=readRect(sg),target=readRect(dg);if(!start.w||!target.w)return Promise.resolve();
  const dir=target.x>=start.x?1:-1,angle=dir*Math.PI*.56,mouth={x:target.x-dir*9,y:target.y-target.h/2-55};
  const hovering={...start,x:mouth.x-Math.sin(angle)*start.h/2,y:mouth.y+Math.cos(angle)*start.h/2,angle};
  const returned={...start,y:start.y+(source.classList.contains('selected')?13:0)};
  const outgoing=sourceItems.at(-1),duration=620+amount*155,lift=340,returnTime=300,totalTime=lift+duration+returnTime;
  sg.classList.add('pouring-glass');dg.classList.add('pouring-glass');document.body.append(canvas);
  return new Promise(resolve=>{
   let startTime=null,raf=0,done=false,flowStarted=false;
   const finish=()=>{if(done)return;done=true;clearTimeout(fallback);cancelAnimationFrame(raf);canvas.remove();sg.classList.remove('pouring-glass');dg.classList.remove('pouring-glass');resolve()};
   const fallback=setTimeout(finish,totalTime+450);
   function frame(time){
    if(done)return;if(window.innerWidth!==ww||Math.abs(window.innerHeight-hh)>30){finish();return}
    if(startTime===null)startTime=time;const dt=time-startTime;
    if(dt>=totalTime){finish();return}
    let src,progress=0,slosh=0,flow=false;
    if(dt<lift){let f=smooth(dt/lift);src={...start,x:mix(start.x,hovering.x,f),y:mix(start.y,hovering.y,f)-Math.sin(Math.PI*f)*18,angle:angle*f};slosh=Math.sin(f*Math.PI)*4}
    else if(dt<lift+duration){progress=clamp((dt-lift)/duration);src={...hovering,angle:angle+dir*Math.sin(progress*Math.PI)*.06};flow=true;slosh=Math.sin(dt*.032)*2.5;if(!flowStarted){flowStarted=true;onFlow?.(duration)}}
    else{let f=easeOut((dt-lift-duration)/returnTime);progress=1;src={...returned,x:mix(hovering.x,returned.x,f),y:mix(hovering.y,returned.y,f)-Math.sin(Math.PI*f)*16,angle:angle*(1-f)};slosh=Math.sin(f*Math.PI)*2}
    ctx.clearRect(0,0,ww,hh);
    const amountMoved=amount*progress,sourceSlices=fractions(sourceItems,amountMoved),destSlices=fractions(destItems,0,outgoing,amountMoved);
    drawTube(ctx,target,destSlices,colors,flow?Math.sin(dt*.024)*1.3:0,pattern,flow,dt);
    if(flow){const lip=point(src,dir*src.w*.31,-src.h/2+3),landing={x:target.x,y:target.y-target.h/2+6};stream(ctx,lip,landing,colors[outgoing].hex,dt,progress,dir)}
    drawTube(ctx,src,sourceSlices,colors,slosh,pattern,false,dt);
    raf=requestAnimationFrame(frame)
   }
   raf=requestAnimationFrame(frame)
  })
 }
})();
