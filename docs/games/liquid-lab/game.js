'use strict';
const L=window.LabLogic,$=s=>document.getElementById(s),levels=window.LAB_LEVELS;
const colors=[
 {name:'Rose',hex:'#f46e9d',symbol:'♥'}, {name:'Cyan',hex:'#36c9e5',symbol:'◆'}, {name:'Amber',hex:'#f4b54d',symbol:'●'},
 {name:'Violet',hex:'#ae80eb',symbol:'✦'}, {name:'Mint',hex:'#65d9a4',symbol:'▲'}, {name:'Coral',hex:'#f5885c',symbol:'◉'},
 {name:'Indigo',hex:'#6c91f7',symbol:'■'}, {name:'Lime',hex:'#d6dc68',symbol:'✚'}
];
const names=['First reaction','Colour theory','Clean samples','Separation','Buffer solution','Solvent study','Liquid chromatography','Mixture control','Purity check','Compound library','Crystal clear','Precise measures','Reaction chain','Micro analysis','Lab technician','Density gradient','Reagent balance','Saturation','Sample exchange','Complex solution','Catalyst','Deep separation','Equilibrium','Molecular mix','Chromatic trial','Advanced compounds','Critical sample','Final assay','Master formula','Perfect purity'];
const storeKey='mb-liquid-lab-v1';
let saved={best:{},dailyBest:{},sessions:{},level:0,patterns:false,sound:true};
try{const raw=JSON.parse(localStorage.getItem(storeKey)||'{}');saved={...saved,...raw,best:{...raw.best},dailyBest:{...raw.dailyBest},sessions:{...raw.sessions}}}catch{}
let mode='campaign',level=Math.min(levels.length-1,Math.max(0,Number(saved.level)||0)),state=[],original=[],selected=null,history=[],moves=0,elapsed=0,started=false,busy=false,hintPair=null,extraUsed=false,finished=false,dailyData=null,hintWorker=null;
const dateKey=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const currentKey=()=>mode==='daily'?'d:'+dateKey():'l:'+level;
function persist(){try{localStorage.setItem(storeKey,JSON.stringify(saved))}catch{}}
function snapshot(){return {state:L.copy(state),moves,extraUsed}}
function saveSession(){saved.sessions[currentKey()]={...snapshot(),history:history.slice(-60),elapsed,started,finished};saved.level=level;persist()}
function timeText(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function dailyPuzzle(){const date=dateKey();if(dailyData?.date===date)return dailyData;
 let seed=2166136261;for(const c of date)seed=Math.imul(seed^c.charCodeAt(0),16777619);
 for(let i=0;i<12;i++){const puzzle=L.shuffled(5,(seed+i)>>>0);if(puzzle.some(L.complete))continue;let result=L.solve(puzzle,{maxNodes:16000,maxMs:100000});if(result.status==='solved'&&result.path.length>=9)return dailyData={date,state:puzzle,solution:result.path.length}}
 const fallback=levels[9+(seed>>>0)%5];return dailyData={date,state:fallback.state,solution:fallback.solution}
}
function load(nextMode=mode,nextLevel=level,restore=true){
 if(busy)return;if($('dialog').open)$('dialog').close();saveSessionIfActive();
 mode=nextMode;level=nextLevel;original=L.copy(mode==='daily'?dailyPuzzle().state:levels[level].state);const prev=restore?saved.sessions[currentKey()]:null;
 if(prev&&!prev.finished&&Array.isArray(prev.state)){state=L.copy(prev.state);moves=prev.moves||0;elapsed=prev.elapsed||0;history=prev.history||[];started=!!prev.started;extraUsed=!!prev.extraUsed}
 else{state=L.copy(original);moves=0;elapsed=0;history=[];extraUsed=false;started=false}
 selected=null;hintPair=null;finished=false;render();setStatus('Select a test tube','Tap a tube, then another to pour.');saveSession()
}
function saveSessionIfActive(){if(state.length)saveSession()}
function formatDate(){return new Date().toLocaleDateString(undefined,{month:'long',day:'numeric'})}
function currentBest(){return mode==='daily'?saved.dailyBest[dateKey()]:saved.best[level]}
function updateHeader(){
 $('campaign').classList.toggle('active',mode==='campaign');$('daily').classList.toggle('active',mode==='daily');$('campaign').setAttribute('aria-pressed',String(mode==='campaign'));$('daily').setAttribute('aria-pressed',String(mode==='daily'));
 $('eyebrow').textContent=mode==='daily'?'DAILY EXPERIMENT · '+formatDate().toUpperCase():'EXPERIMENT '+String(level+1).padStart(2,'0')+' / '+levels.length;
 $('levelTitle').textContent=mode==='daily'?'Daily reaction':names[level];
 $('subtitle').textContent=mode==='daily'?'A fresh mixture to separate every day.':'Separate the compounds into pure samples.';
 $('moves').textContent=moves;$('best').textContent=currentBest()??'—';$('time').textContent=timeText(elapsed);
 const done=Object.keys(saved.best).filter(k=>saved.best[k]>0).length;
 $('progressCount').textContent=done+' of '+levels.length+' complete';$('progressFill').style.width=(done/levels.length*100)+'%';
 const total=new Set(original.flat()).size, pure=state.filter(L.complete).length;$('sampleCount').textContent=pure+' / '+total+' pure';
 $('undo').disabled=busy||!history.length||finished;$('restart').disabled=busy;$('hint').disabled=busy||finished;$('extra').disabled=busy||extraUsed||finished;$('extra').querySelector('span').textContent=extraUsed?'Tube added':'Extra tube';
 $('sound').setAttribute('aria-label',saved.sound?'Mute sound':'Unmute sound');$('sound').title=saved.sound?'Mute sound':'Unmute sound';$('sound').firstElementChild.textContent=saved.sound?'♪':'♩';document.body.classList.toggle('patterns',saved.patterns);
}
function make(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function render(){
 const board=$('board');board.replaceChildren();
 state.forEach((t,i)=>{
  const b=make('button','tube'+(selected===i?' selected':'')+(L.complete(t)?' pure':'')+(hintPair?.from===i?' hint-from':'')+(hintPair?.to===i?' hint-to':''));
  b.type='button';b.dataset.index=i;b.setAttribute('aria-label','Tube '+(i+1)+': '+(t.length?t.map(n=>colors[n].name).join(', ')+' from bottom to top':'empty'));b.setAttribute('aria-pressed',String(selected===i));b.disabled=busy;
  const glass=make('div','glass');const fluid=make('div','fluid');
  t.forEach(c=>{const layer=make('div','layer');layer.style.setProperty('--liquid',colors[c].hex);layer.append(make('span','symbol',colors[c].symbol));fluid.append(layer)});
  glass.append(fluid,make('div','marks'),make('div','seal','✓'));b.append(glass,make('span','number',String(i+1).padStart(2,'0')));
  b.addEventListener('click',()=>choose(i));board.append(b);
 });updateHeader()
}
function setStatus(status,help,error=false){$('status').textContent=status;$('hintText').textContent=help;$('status').parentElement.classList.toggle('error',error)}
let audio;
function sound(kind){if(!saved.sound)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const t=audio.currentTime;const o=audio.createOscillator(),g=audio.createGain();o.type=kind==='win'?'sine':'triangle';o.frequency.setValueAtTime(kind==='win'?640:kind==='pour'?320:420,t);o.frequency.exponentialRampToValueAtTime(kind==='win'?970:kind==='pour'?160:310,t+.15);g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.19);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.2)}catch{}}
const button=i=>$('board').querySelector('[data-index="'+i+'"]');
function invalid(i,message){const b=button(i);b?.classList.remove('error');void b?.offsetWidth;b?.classList.add('error');setStatus('Can’t pour there',message,true)}
function choose(i){
 if(busy||finished)return;
 if(selected===null){if(!state[i].length){invalid(i,'Choose a tube that contains liquid.');return}selected=i;hintPair=null;render();sound('tap');setStatus('Choose a destination','Pour onto the same colour or into an empty tube.');return}
 if(selected===i){selected=null;render();setStatus('Select a test tube','Tap a tube, then another to pour.');return}
 const n=L.legal(state,selected,i);
 if(!n){if(state[i].length===L.CAP)invalid(i,'That test tube is already full.');else invalid(i,'The top colours must match, unless the destination is empty.');return}
 perform(selected,i,n)
}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function animatePour(from,to,color,apply){
 const source=button(from),dest=button(to);if(!source||!dest||window.matchMedia('(prefers-reduced-motion: reduce)').matches||!source.animate){apply();return}
 const a=source.getBoundingClientRect(),b=dest.getBoundingClientRect(),glass=source.querySelector('.glass').getBoundingClientRect(),dg=dest.querySelector('.glass').getBoundingClientRect();
 const ghost=source.cloneNode(true);ghost.disabled=false;ghost.className='tube ghost';ghost.removeAttribute('data-index');ghost.style.cssText+=';left:'+a.left+'px;top:'+a.top+'px;width:'+a.width+'px;height:'+a.height+'px;--tube-width:'+glass.width+'px;--tube-height:'+glass.height+'px';ghost.setAttribute('aria-hidden','true');ghost.tabIndex=-1;document.body.append(ghost);source.classList.add('hidden-pour');
 const dir=b.left>a.left?1:-1,angle=dir*66;
 const dx=b.left+a.width/2-(a.left+a.width/2)-dir*glass.height*.44,dy=b.top-a.top-Math.min(65,glass.height*.35);
 const transform='translate('+dx+'px,'+dy+'px) rotate('+angle+'deg)';
 const first=ghost.animate([{transform:'translate(0,0) rotate(0)'},{transform}],{duration:230,fill:'forwards',easing:'cubic-bezier(.25,.8,.2,1)'});
 let stream;
 try{await first.finished;stream=make('div','stream');stream.style.cssText='left:'+(dg.left+dg.width/2-3)+'px;top:'+(dg.top-39)+'px;height:42px;background:'+color;document.body.append(stream);stream.animate([{opacity:0,transform:'scaleY(0)'},{opacity:1,transform:'scaleY(1)'},{opacity:1,transform:'scaleY(1)'}],{duration:300,fill:'forwards'});sound('pour');await sleep(110);apply();await sleep(160);stream.remove();stream=null;
 const returning=ghost.animate([{transform},{transform:'translate(0,0) rotate(0)'}],{duration:220,fill:'forwards',easing:'ease-out'});await returning.finished}
 catch{apply()}finally{stream?.remove();ghost.remove();button(from)?.classList.remove('hidden-pour')}
}
async function perform(from,to,n){
 if(busy)return;busy=true;started=true;hintPair=null;history.push(snapshot());let applied=false;
 const next=L.pour(state,from,to),color=colors[L.top(state[from])].hex;
 selected=null;updateHeader();
 await animatePour(from,to,color,()=>{if(applied)return;applied=true;state=next;moves++;render();button(from)?.classList.add('hidden-pour')});
 if(!applied){state=next;moves++}busy=false;selected=null;render();saveSession();
 if(L.solved(state)){finish();return}
 const dead=L.moves(state).length===0;
 if(dead)setStatus('No useful pours remain','Undo a move, restart, or add an extra tube.',true);
 else setStatus(L.complete(state[to])?'Pure sample collected!':'Select a test tube',L.complete(state[to])?'Great work. Keep separating the remaining compounds.':'Tap another tube to continue.');
}
function undo(){if(busy||!history.length||finished)return;const prev=history.pop();state=L.copy(prev.state);moves=prev.moves;extraUsed=prev.extraUsed;selected=null;hintPair=null;render();setStatus('Last pour undone','Choose your next tube.');saveSession()}
function addTube(){if(busy||extraUsed||finished)return;history.push(snapshot());state.push([]);extraUsed=true;selected=null;hintPair=null;render();setStatus('Extra tube added','Use the new empty tube as a buffer.');saveSession()}
let requestId=0;
async function hint(){
 if(busy||finished)return;busy=true;selected=null;hintPair=null;render();setStatus('Analysing mixture…','Looking for a solution.');
 const id=++requestId;let result;
 try{if(!hintWorker)hintWorker=new Worker('solver-worker.js');result=await new Promise((resolve,reject)=>{const onMessage=e=>{if(e.data.id!==id)return;clearTimeout(timeout);hintWorker.removeEventListener('message',onMessage);resolve(e.data.result)};const timeout=setTimeout(()=>{hintWorker.removeEventListener('message',onMessage);reject(new Error('timeout'))},2200);hintWorker.addEventListener('message',onMessage);hintWorker.postMessage({id,state:L.copy(state)})})}
 catch{result=L.solve(state,{maxNodes:80000,maxMs:750});if(hintWorker){hintWorker.terminate();hintWorker=null}}
 busy=false;if(result.path?.length){hintPair=result.path[0];render();setStatus('Solution found','Pour tube '+(hintPair.from+1)+' into tube '+(hintPair.to+1)+'. The highlighted tubes show your next move.')}
 else{render();setStatus('No solution found yet','Try undoing a pour or adding an empty test tube.',true)}
}
function dialog(html){$('dialogContent').innerHTML=html;if(!$('dialog').open)$('dialog').showModal()}
function close(){if($('dialog').open)$('dialog').close()}
function finish(){
 finished=true;selected=null;const previous=currentBest(),record=previous==null||moves<previous;
 if(mode==='daily')saved.dailyBest[dateKey()]=Math.min(previous??Infinity,moves);else saved.best[level]=Math.min(previous??Infinity,moves);
 saveSession();render();sound('win');setStatus('Experiment complete!','All compounds have been separated.');$('board').classList.add('celebrate');
 dialog('<div class="success-mark">✓</div><p class="eyebrow">EXPERIMENT SUCCESSFUL</p><h2>Perfectly pure!</h2><p>Every compound is safely in its own test tube.'+(record?' New personal best!':'')+'</p><div class="dialog-stats"><div>POURS<strong>'+moves+'</strong></div><div>TIME<strong>'+timeText(elapsed)+'</strong></div></div>'+(mode==='campaign'&&level<levels.length-1?'<button class="primary" id="nextLevel">Next experiment</button>':'<button class="primary" id="nextLevel">Choose another experiment</button>')+'<button class="secondary" id="again">Try again</button><button class="secondary" id="viewResult">View result</button>');
 $('nextLevel').onclick=()=>{if(mode==='campaign'&&level<levels.length-1)load('campaign',level+1);else levelPicker()};$('again').onclick=()=>load(mode,level,false);$('viewResult').onclick=close
}
function levelPicker(){
 if(busy)return;
 dialog('<h2>Experiment library</h2><p>Choose any of 30 increasingly complex mixtures.</p><div class="level-grid">'+levels.map((p,i)=>'<button data-level="'+i+'" class="'+(i===level&&mode==='campaign'?'current ':'')+(saved.best[i]?'finished':'')+'">'+(i+1)+'<small>'+(saved.best[i]?'✓ '+saved.best[i]+' pours':new Set(p.state.flat()).size+' colours')+'</small></button>').join('')+'</div><button class="secondary" id="closeDialog">Back to lab</button>');
 $('dialogContent').querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>load('campaign',Number(b.dataset.level)));$('closeDialog').onclick=close
}
function settings(){
 if(busy)return;
 dialog('<h2>Lab settings</h2><label class="setting-row">Sound effects<input id="soundToggle" type="checkbox" '+(saved.sound?'checked':'')+'></label><label class="setting-row">Colour symbols<input id="patternToggle" type="checkbox" '+(saved.patterns?'checked':'')+'></label><p>Add symbols to each liquid colour to make them easier to distinguish.</p><button class="primary" id="closeDialog">Done</button>');
 $('soundToggle').onchange=e=>{saved.sound=e.target.checked;persist();updateHeader()};$('patternToggle').onchange=e=>{saved.patterns=e.target.checked;persist();updateHeader()};$('closeDialog').onclick=close
}
function help(){if(busy)return;dialog('<h2>How to play</h2><ol class="instructions"><li>Tap a test tube to select it.</li><li>Tap another to pour the top liquid. The destination must be empty or have the same colour on top.</li><li>Fill each tube with four layers of one colour. Empty tubes are fine.</li><li>Stuck? Use Undo, ask for a Hint, or add one extra tube.</li></ol><button class="primary" id="closeDialog">Start experimenting</button>');$('closeDialog').onclick=close}
$('campaign').onclick=()=>{if(mode!=='campaign')load('campaign',level)};
$('daily').onclick=()=>{if(mode!=='daily')load('daily')};
$('levelSelect').onclick=levelPicker;$('undo').onclick=undo;$('restart').onclick=()=>load(mode,level,false);$('hint').onclick=hint;$('extra').onclick=addTube;$('sound').onclick=()=>{saved.sound=!saved.sound;persist();updateHeader();if(saved.sound)sound('tap')};$('settings').onclick=settings;$('help').onclick=help;
$('dialog').addEventListener('click',e=>{if(e.target===$('dialog'))close()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveSessionIfActive()});
setInterval(()=>{if(started&&!finished&&!document.hidden&&!$('dialog').open){elapsed++;$('time').textContent=timeText(elapsed);if(elapsed%5===0)saveSession()}},1000);
load('campaign',level);
