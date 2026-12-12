'use strict';
const $=id=>document.getElementById(id);
const main=$('gallery'), scene=$('scene'), images=$('images'), lens=$('lens');
const panel=$('panel'), catalog=$('collection'), detail=$('detail');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const cache=new Map(), loop=i=>(i+works.length)%works.length;
const number=n=>String(n).padStart(2,'0');
let current=0, busy=false, project, quiet=main.classList.contains('clean'), down, pending=null;
let liveImage=$('first');
let vw=main.clientWidth, vh=main.clientHeight;

liveImage.plane=liveImage.parentElement;
function frame(index,image,inset=mountsOn) {
  const item=works[index];
  if(inset || item.mount) return printFrame(item,image,inset);
  const useWidePoint=item.widePoint && vw>=vh;
  const work=useWidePoint?{...item,point:item.widePoint}:item;
  const weight=ease(.71,1.39,vw/vh);
  const [x,y,z]=work.wide.map((v,i)=>mix(work.tall[i],v,weight));
  const ratio=image.naturalWidth/image.naturalHeight;
  const w=Math.max(vw,vh*ratio)*z, h=w/ratio;
  // Keep the passage in reach even in a split view or on an ultrawide display.
  const [fx,fy]=work.point;
  const margin=useWidePoint ? .075 : .12;
  const left=clamp(clamp(vw/2-x*w,vw*margin-fx*w,vw*(1-margin)-fx*w),vw-w,0);
  const top=clamp(clamp(vh/2-y*h,vh*.19-fy*h,vh*.78-fy*h),vh-h,0);
  const at=([u,v])=>[left+w*u,top+h*v];
  return {work,image,width:vw,height:vh,w,h,left,top,focus:at(work.point),entry:at(work.enter)};
}
function layout(f) {
  const {image,print}=f;
  const plane=image.plane;
  const key=[f.width,f.height,print?.w,print?.h].join('/');
  if(plane.layoutKey!==key){
    Object.assign(plane.style,{left:f.left+'px',top:f.top+'px',width:f.w+'px',height:f.h+'px'});
    image.mat?.remove();
    image.mat=null;
    image.removeAttribute('style');
    if(print){
      image.mat=paintGround(f);
      plane.prepend(image.mat);
      Object.assign(image.style,{left:print.x+'px',top:print.y+'px',width:print.w+'px',height:print.h+'px'});
    }
    plane.layoutKey=key;
  }
  return f;
}
function controlsFor(f) {
  main.style.setProperty('--margin',(f.print?.x||0)+'px');
  main.classList.toggle('mounted',Boolean(f.print));
  main.classList.toggle('side-labels',Boolean(f.side));
  main.classList.toggle('rail',mountsOn&&!f.side);
  $('focus').style.left=f.focus[0]+'px';
  $('focus').style.top=f.focus[1]+'px';
}
function position(){
  vw=main.clientWidth; vh=main.clientHeight;
  if (!liveImage.naturalWidth) return;
  controlsFor(layout(frame(current,liveImage)));
}
let zoomMotion;
async function toggleMounts(){
  if(busy||!main.classList.contains('ready')) return;
  busy=true;
  mountsOn=!mountsOn;
  const action=mountsOn?'Zoom in':'Zoom out';
  describe($('zoom'),mountsOn,action,'M');
  $('zoom').querySelector('span').textContent=action;
  main.classList.remove('tracking');
  main.classList.add('reframing');
  const crop=frame(current,liveImage,false);
  const fitted=layout(frame(current,liveImage,true));
  const {x,y,w,h}=fitted.print;
  const target=crop.print||{x:crop.left,y:crop.top,w:crop.w,h:crop.h};
  const sx=target.w/w, sy=target.h/h;
  // A single continuous camera move keeps the entire sheet registered
  // against the crop. The same transform in reverse restores the detail.
  const start='translate('+(target.x-x*sx)+'px,'+(target.y-y*sy)+'px) scale('+sx+','+sy+')';
  if(!reduced.matches && liveImage.plane.animate){
    zoomMotion=liveImage.plane.animate([{transform:start},{transform:'none'}],{
      duration:780, direction:mountsOn?'normal':'reverse', fill:'both',
      easing:'cubic-bezier(.65,0,.18,1)'
    });
    try{await zoomMotion.finished}catch{}
    zoomMotion.cancel();
    zoomMotion=null;
  }
  position();
  main.classList.remove('reframing');
  $('status').textContent=mountsOn?'Showing the full work in a frame':'Showing the original view';
  busy=false;
  warm();
}
$('zoom').onclick=toggleMounts;
window.addEventListener('resize',()=>{
  zoomMotion?.cancel();
  position();
});
const photo=i=>'art/'+works[i].id+'.webp';
function load(i,priority='high') {
  if(cache.has(i)) return cache.get(i);
  const img=i===0&&!main.classList.contains('ready')?liveImage:new Image();
  if(!img.plane){
    img.plane=document.createElement('span');
    img.plane.append(img);
  }
  img.draggable=false;
  img.alt=works[i].alt;
  img.fetchPriority=priority;
  const promise=new Promise((resolve,reject)=>{
    const ok=()=>img.decode().catch(()=>{}).then(()=>resolve(img)).catch(reject);
    img.onload=ok;
    img.onerror=()=>reject(new Error('Image unavailable'));
    if(!img.getAttribute('src')) img.src=photo(i);
    else if(img.complete&&img.naturalWidth) ok();
  });
  cache.set(i,promise);
  promise.catch(()=>cache.delete(i));
  return promise;
}
function warm(){
  const at=current, after=loop(at+1), before=loop(at-1);
  for(const i of cache.keys()) if(i!==at&&i!==after&&i!==before) cache.delete(i);
  if(navigator.connection?.saveData) return;
  load(after,'low').then(image=>{
    if(current!==at||busy||reduced.matches) return;
    if(project===undefined) project=createProjector(lens);
    layout(frame(after,image));
    try{project?.prepare(liveImage,image)}catch{project=null}
  }).catch(()=>{});
  if(vw>600) load(before,'low').catch(()=>{});
}
function label() {
  const w=works[current];
  $('position').textContent=number(current+1);
  $('total').textContent=number(works.length);
  $('index').style.setProperty('--fraction',(current+1)/works.length);
  $('name').textContent=w.title;
  const byline=w.subtitle||w.artist;
  $('artist').textContent=byline;
  $('year').textContent=w.year;
  $('byline').hidden=!(w.subtitle||w.source);
  main.dataset.effect=w.effect;
  main.dataset.work=w.id;
  $('caption').setAttribute('aria-label',[w.title,byline,w.year,'See full work and credits'].filter(Boolean).join(', '));
  $('status').textContent=[w.title,byline,w.year,w.alt].filter(Boolean).join('. ');
  document.title=w.title+' — Through';
}
function clearMotion(image){
  for(const key of ['z-index','transform','clip-path','opacity']) image.plane.style.removeProperty(key);
}
function finish(index,image) {
  current=index;liveImage=image;
  clearMotion(liveImage);
  position();
  images.replaceChildren(liveImage.plane);
  lens.hidden=true;
  label();
  main.classList.add('ready');
  main.classList.remove('moving');
  main.removeAttribute('aria-busy');
  busy=false;
  if(pending!==null) {
    const go=pending; pending=null;
    requestAnimationFrame(()=>travel(go));
  }else warm();
}
function animate(ms,step){
  return new Promise(resolve=>{
    let start;
    function render(now){
      if(start===undefined) start=now;
      const t=ms===0?1:clamp((now-start)/ms);
      step(t);
      if(t<1) requestAnimationFrame(render);
      else resolve();
    }
    requestAnimationFrame(render);
  });
}
function darkroom(a,b,k){
  if(project&&project.draw(a,b,k)){
    lens.hidden=false;
  }else{
    lens.hidden=true;
    if(!a.image.plane.parentElement) images.append(a.image.plane);
    if(!b.image.plane.parentElement) images.append(b.image.plane);
    layout(a);layout(b);
    drawLayers(a,b,k);
  }
}
async function travel(index,backward=false,fromIndex=false){
  if(busy||current===index||panel.open) return;
  busy=true;
  main.setAttribute('aria-busy','true');
  main.classList.add('moving');
  main.classList.remove('tracking');
  let next;
  try {
    next=await load(index);
  } catch {
    busy=false;
    main.classList.remove('moving');
    main.removeAttribute('aria-busy');
    $('status').textContent='This image could not load. Tap to retry.';
    return;
  }
  playChord(index);
  clearMotion(next);
  if(reduced.matches||fromIndex){
    layout(frame(index,next));
    next.plane.style.opacity='0';
    images.append(next.plane);
    await animate(reduced.matches?155:480,t=>{next.plane.style.opacity=ease(0,1,t)});
  }else{
    const src=backward?index:current, dst=backward?current:index;
    const first=backward?next:liveImage, second=backward?liveImage:next;
    if(project===undefined) project=createProjector(lens);
    let a,b;
    await animate(passages[works[src].effect][3],t=>{
      if(!a||a.width!==vw||a.height!==vh){
        a=layout(frame(src,first)); b=layout(frame(dst,second));
        try{project?.prepare(first,second)}catch{project=null}
      }
      darkroom(a,b,projection(a,b,backward?1-t:t));
    });
  }
  finish(index,next);
}
function move(direction=1) {
  if(!main.classList.contains('ready')) {pending=loop(current+direction);return}
  if(busy) return;
  travel(loop(current+direction),direction<0);
}

// The active work is also available without the full-bleed crop.
function openPanel(full) {
  if(busy||panel.open) return;
  main.classList.add('overlay');
  main.classList.remove('tracking');
  const w=works[current];
  catalog.hidden=full;
  detail.hidden=!full;
  $('panelTitle').textContent=full?'Full work':'Collection';
  if(full){
    $('full').src=photo(current);
    $('full').alt=w.alt;
    detail.querySelector('h2').textContent=w.title;
    detail.querySelector('p').textContent=[w.subtitle||w.artist,w.year].filter(Boolean).join(' · ');
    $('credit').textContent=w.note||'';
    if(w.source){
      const source=document.createElement('a');
      source.href=w.source;source.target='_blank';source.rel='noopener noreferrer';
      source.textContent='Source';
      $('credit').append(source);
    }
  }else{
    if(!catalog.childElementCount) {
      for(const [i,work] of works.entries()) {
        const tile=document.createElement('button');
        tile.className='tile';
        tile.style.setProperty('--index',i);
        const box=document.createElement('div');
        const art=new Image();
        art.alt='';art.src='art/thumb/'+work.id+'.webp';art.draggable=false;
        box.append(art);
        const text=document.createElement('span');
        const title=document.createElement('strong');
        const artist=document.createElement('small');
        title.textContent=work.title;
        artist.textContent=work.subtitle||work.artist;
        text.append(title,artist);tile.append(box,text);
        tile.onclick=()=>{
          closePanel();
          if(current!==i) travel(i,false,true);
        };
        catalog.append(tile);
      }
    }
    Array.from(catalog.children).forEach((tile,i)=>tile.setAttribute('aria-current',String(current===i)));
  }
  panel.showModal();
  panel.scrollTop=0;
}
function closePanel(){
  panel.close();main.classList.remove('overlay');
}
panel.oncancel=event=>{event.preventDefault();closePanel()};
$('index').onclick=()=>openPanel(false);
$('caption').onclick=()=>openPanel(true);
$('close').onclick=closePanel;
detail.onclick=event=>{if(event.target===$('full')) closePanel()};
function describe(button,state,label,key) {
  button.setAttribute('aria-label',label);
  button.setAttribute('aria-pressed',String(state));
  button.title=label+' ('+key+')';
}
function toggleQuiet(){
  if(busy&&!zoomMotion) return;
  quiet=!quiet;
  main.classList.toggle('clean',quiet);
  document.querySelectorAll('.hud').forEach(el=>el.inert=quiet);
  describe($('quiet'),quiet,quiet?'Show titles and controls':'Hide titles and controls','H');
}
$('quiet').onclick=toggleQuiet;
function fullscreen() {
  if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  else if(document.webkitFullscreenElement) document.webkitExitFullscreen();
  else if(document.documentElement.requestFullscreen)
    document.documentElement.requestFullscreen().catch(toggleQuiet);
  else if(document.documentElement.webkitRequestFullscreen) document.documentElement.webkitRequestFullscreen();
}
function monitorScreen(){
  const active=!!(document.fullscreenElement||document.webkitFullscreenElement);
  main.classList.toggle('expanded',active);
  describe($('screen'),active,active?'Exit fullscreen':'Enter fullscreen','F');
}
document.addEventListener('fullscreenchange',monitorScreen);
document.addEventListener('webkitfullscreenchange',monitorScreen);
$('screen').hidden=!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
$('screen').onclick=fullscreen;

main.addEventListener('pointermove',event=>{
  if(event.pointerType==='touch') return;
  const {clientX:x,clientY:y}=event;
  if(!reduced.matches){
    $('pupil').setAttribute('transform','translate('+((x/vw-.12)*3)+' '+((y/vh-.12)*3)+')');
  }
  if(event.target!==scene||busy||quiet||mountsOn||works[current].mount) return;
  main.classList.add('tracking');
  $('cursor').style.transform='translate3d('+x+'px,'+y+'px,0)';
});
scene.addEventListener('pointerleave',()=>main.classList.remove('tracking'));
scene.onpointerdown=event=>{
  if(event.button===0&&event.isPrimary) down={x:event.clientX,y:event.clientY,t:performance.now(),id:event.pointerId};
};
scene.onpointercancel=()=>{down=null};
scene.onpointerup=event=>{
  if(!down||down.id!==event.pointerId) return;
  const dx=event.clientX-down.x,dy=event.clientY-down.y;
  const elapsed=performance.now()-down.t;
  down=null;
  if(busy) return;
  if(Math.abs(dx)>52&&Math.abs(dx)>Math.abs(dy)*1.35){move(dx>0?-1:1);return}
  if(Math.hypot(dx,dy)>18) return;
  if(elapsed>570&&event.pointerType!=='mouse'){toggleQuiet();return}
  if(quiet&&event.pointerType==='touch'&&event.clientX<95&&event.clientY<110){toggleQuiet();return}
  move();
};
scene.addEventListener('click',event=>{
  if(event.detail===0) move();
});
document.addEventListener('keydown',event=>{
  if(event.metaKey||event.ctrlKey||event.altKey||event.repeat) return;
  const key=event.key.toLowerCase();
  if(panel.open){
    if(key==='g'||key==='i') closePanel();
    return;
  }
  if(['arrowright','arrowdown','arrowleft','arrowup'].includes(key)){
    event.preventDefault();move(key==='arrowleft'||key==='arrowup'?-1:1);
  }else if(key===' '&&(event.target===document.body||event.target===scene)){
    event.preventDefault();move();
  }else if(key==='h'||(key==='escape'&&quiet)) toggleQuiet();
  else if(key==='m') toggleMounts();
  else if(key==='f'&&!$('screen').hidden) fullscreen();
  else if(key==='i') openPanel(true);
  else if(key==='g') openPanel(false);
  else if(key==='s') toggleSound();
});

// Opt-in, locally synthesized score. Only the chosen painting changes the chord.
let audio, master, playing=false, pulseTimer;
const AudioEngine=window.AudioContext||window.webkitAudioContext;
if(!AudioEngine) $('sound').hidden=true;
function playChord(index){
  if(!playing) return;
  clearTimeout(pulseTimer);
  const now=audio.currentTime, root=98*2**(works[index].tone/12);
  const notes=[1,1.498307,2,2.996615,4.48985];
  notes.forEach((interval,j)=>{
    const voice=audio.createOscillator(), level=audio.createGain();
    const when=now+j*.31, freq=root*interval;
    voice.frequency.value=freq;
    voice.detune.value=j%2?2:-2;
    level.gain.setValueAtTime(0,when);
    level.gain.linearRampToValueAtTime(.07/(1+.63*j),when+1.7+j*.14);
    level.gain.exponentialRampToValueAtTime(.00008,when+14);
    voice.connect(level).connect(master);voice.start(when);voice.stop(when+14.1);
  });
  pulseTimer=setTimeout(()=>playChord(index),9300);
}
function toggleSound(){
  if(!AudioEngine) return;
  if(!audio) {
    audio=new AudioEngine();
    master=audio.createGain();master.gain.value=0;master.connect(audio.destination);
  }
  playing=!playing;
  clearTimeout(pulseTimer);
  describe($('sound'),playing,playing?'Mute sound':'Play sound','S');
  if(playing) {
    audio.resume().catch(()=>{});
    master.gain.setTargetAtTime(.55,audio.currentTime,.2);
    playChord(current);
  }else master.gain.setTargetAtTime(0,audio.currentTime,.075);
}
$('sound').onclick=toggleSound;
document.addEventListener('visibilitychange',()=>{
  if(!audio||!playing) return;
  if(document.hidden) {clearTimeout(pulseTimer);audio.suspend()}
  else {audio.resume(); playChord(current)}
});
load(0).then(image=>finish(0,image)).catch(()=>{
  $('status').textContent='The artwork is unavailable. Refresh to retry.';
});
position();
