// Kurdistan Flag Frame: the app (moved out of index.html, issue #15).
// Loaded as an ES module: strict mode, runs after the page is parsed.
// Constants, translations, drawing, frames, media, export, state, the Story and the result sheet are modules in src/; the rest moves there step by step (see ARCHITECTURE.md).
import { S, PERIOD, MAXVID, SITE, STYLES, SPECIAL, DEF, LIM, TAU } from './src/constants.js';
import { loadStrings, t, lang, setLang, isRtl, allTexts, HTML_LANG } from './src/i18n.js';
import { clearTextCaches } from './src/draw.js';
import { overlayFrame } from './src/frames.js';
import { CAN_FILTER, mediaSize, drawMedia, faceFocus, sniff, probeVideo, loadImage } from './src/media.js';
import { gifEncoder, recType, inspectVideo } from './src/export.js';
import { createState, loadPrefs, applyPrefs, savePrefs, detectLang, seasonal, snapshot, History } from './src/state.js';
import { renderShare, layout } from './src/story.js';
import { createSheet } from './src/sheet.js';
import { MOMENTS, momentState, orderMoments } from './src/moments.js';
import { newLayer, moveSticker, scaleSticker, rotateSticker, stickerOutline, hitSticker, dragHandle, drawLayer, cleanLayers, MAX_LAYERS, MAX_TEXT } from './src/sticker.js';
import { putEdit, getEdit, deleteEdit, photoJpeg } from './src/keep.js';
import { grabFrames, drawStrip } from './src/strip.js';

await loadStrings();
{
/** Element by id, and elements by selector. Typed loosely until the UI code moves into typed modules (#15). @type {(id: string) => any} */
const $=id=>document.getElementById(id);
/** @type {(sel: string) => any} */
const qsa=sel=>document.querySelectorAll(sel);
const cv=$('cv'),ctx=cv.getContext('2d'),vid=$('vid');

/* language: strings are in i18n/<language>.json, loaded by src/i18n.js */

/* state and saved preferences: src/state.js */
const st=createState();
const save=()=>{savePrefs(st,lang());keepSoon()};
const saved=loadPrefs();applyPrefs(st,saved);
if(!st.style)st.style=seasonal();

/* keep my edit on this device (issue #23, src/keep.js): opt-in, and nothing touches IndexedDB until it is on.
   The edit is saved a second after each change and when the page is hidden: a photo as a JPEG, a video only as settings. */
const KEEP_FRAME=['style','size','alpha','speed','text','useText','anim','enhance','layers','vsize'],KEEP_PLACE=['zoom','ox','oy','vStart','vLen'];
let keepTimer=0,keepGen=0,keepJpeg=null,keepJpegOf=null,keepName='',pendingVid=null;
function keepSoon(){if(st.keep&&st.kind){clearTimeout(keepTimer);keepTimer=setTimeout(keepNow,1000)}}
async function keepNow(){
 clearTimeout(keepTimer);if(!st.keep||!st.kind)return;const gen=keepGen,m=st.media;
 try{
  if(st.kind==='image'&&keepJpegOf!==m){keepJpeg=await photoJpeg(/** @type {HTMLImageElement|HTMLCanvasElement} */(m));keepJpegOf=m}
  if(gen!==keepGen||!st.keep||st.media!==m)return;
  const settings={};for(const k of [...KEEP_FRAME,...KEEP_PLACE])settings[k]=st[k];
  await putEdit({v:1,at:Date.now(),kind:st.kind,name:keepName,photo:st.kind==='image'?keepJpeg:null,settings});
  /* turned off or deleted while this was being written: delete again */
  if(gen!==keepGen||!st.keep)await deleteEdit();
 }catch(e){if(gen===keepGen&&st.keep){keepOff();toast(t('keepFail'))}}
}
function syncKeep(){$('keep').checked=st.keep;$('keepDel').hidden=!st.keep}
/** Deletes the saved edit; a save already under way deletes it again when it finishes. */
function forget(){keepGen++;clearTimeout(keepTimer);keepJpeg=keepJpegOf=null;return deleteEdit()}
function keepOff(){st.keep=false;save();syncKeep();$('kept').hidden=true;return forget()}
/** Copies saved settings back, only those of the expected type. */
function putBack(s,keys){const d=createState();for(const k of keys)if(k in s&&(k==='layers'?Array.isArray(s[k]):typeof s[k]===typeof d[k]))st[k]=k==='layers'?cleanLayers(s[k]):s[k];
 /* an edit kept before layers (#18) has one flag sticker */
 if(keys.includes('layers')&&!Array.isArray(s.layers)&&s.sticker&&typeof s.sticker==='object')st.layers=cleanLayers([s.sticker])}
function showKept(key){const e=$('keptT');e.dataset.i=key;e.textContent=t(key);$('kept').hidden=false}
async function restore(){
 let e;try{e=await getEdit()}catch(x){return}
 /* nothing saved, turned off meanwhile, or the person already chose a photo or video */
 if(!e||!st.keep||st.kind)return;
 const s=e.settings&&typeof e.settings==='object'?e.settings:{};
 if(e.kind==='image'&&e.photo instanceof Blob){
  const r=await loadImage(new File([e.photo],e.name||'photo.jpg',{type:'image/jpeg'}),false);
  if('error' in r||!st.keep||st.kind){if(!('error' in r))dropUrl(r.url);return}
  urls.media=r.url;st.media=r.media;keepJpeg=e.photo;keepJpegOf=r.media;loaded('image',e.name||'photo.jpg',true);
  putBack(s,[...KEEP_FRAME,'zoom','ox','oy']);st.moved=true;showKept('kept');
 }else if(e.kind==='video'){putBack(s,KEEP_FRAME);pendingVid={name:e.name,s};showKept('keptVid')}
 else return;
 syncAll();setVal('speed',st.speed);hist.reset();syncHist();
}

$('rays').innerHTML=Array.from({length:21},(_,i)=>`<polygon points="32,15 33.6,24 30.4,24" transform="rotate(${i*360/21} 32 32)"/>`).join('');

/* drawing: primitives, frames and the photo are drawn by src/draw.js, src/frames.js and src/media.js */
function render(c,s,style,T,showText,bare,thumb){
 c.fillStyle='#fff';c.fillRect(0,0,s,s);drawMedia(c,s,st.media,st);
 if(bare)return;
 overlayFrame(c,s,style,T,showText?st.text.trim():'',st.size,st.alpha/100);
 if(!thumb)for(const k of st.layers)drawLayer(c,s,k);
}
/* draw() asks for a redraw on the next animation frame (at most one per frame); paint() redraws now. */
let need=false;
function draw(){need=true}
function paint(){need=false;render(ctx,S,st.style,st.t,st.useText,st.compare);syncStkUi();if(recFrame)recFrame()}
function drawThumbs(){qsa('.sty canvas').forEach(cn=>render(cn.getContext('2d'),cn.width,cn.parentNode.dataset.s,.2,false,false,true));drawMoments()}
/* Kurdish Moments (issue #20): each template's thumbnail is the user's photo with its frame, frame text and layers */
const momentOf=id=>momentState(MOMENTS.find(m=>m.id===id),t,new Date());
function drawMoments(){qsa('.mom canvas').forEach(cn=>{const c=cn.getContext('2d'),s=cn.width,a=momentOf(cn.parentNode.dataset.m);
 c.fillStyle='#fff';c.fillRect(0,0,s,s);drawMedia(c,s,st.media,st);overlayFrame(c,s,a.style,.2,a.text,st.size,st.alpha/100);for(const k of a.layers)drawLayer(c,s,k)})}

/* UI */
$('moments').innerHTML=orderMoments(MOMENTS).map(m=>`<button class="mom" type="button" data-m="${m.id}"><canvas width="150" height="150" aria-hidden="true"></canvas><span></span></button>`).join('');
$('styles').innerHTML=STYLES.map(k=>`<button class="sty${SPECIAL.has(k)?' sp':''}" type="button" data-s="${k}" aria-pressed="false"><canvas width="150" height="150"></canvas><span></span></button>`).join('');
function buildChips(){const list=t('texts');$('chips').innerHTML=list.map(()=>'<button class="chip" type="button" dir="auto"></button>').join('');[...$('chips').children].forEach((b,i)=>{b.textContent=list[i];b.dataset.v=list[i]});syncChips()}
function syncChips(){[...$('chips').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===st.text))}
function syncReset(){$('reset').disabled=Object.keys(DEF).every(k=>Math.abs(st[k]-DEF[k])<1e-6);$('fit').disabled=['zoom','ox','oy'].every(k=>Math.abs(st[k]-DEF[k])<1e-6)}
function setVal(id,v){$(id).value=v;$(id+'V').textContent=v+'%'}
let toastTimer=0;
function toast(m){const e=$('toast');e.textContent=m;e.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.classList.remove('on'),Math.max(2200,m.length*70))}
function fmt(sec){sec=Math.max(0,Math.round(sec));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
function syncExport(){
 const isVid=st.kind==='video';
 $('gifBtn').hidden=!st.anim||isVid;
 $('vidBtn').hidden=!(st.anim||isVid);$('vidBtn').disabled=!canRec();
 $('speedRow').hidden=!st.anim;$('trim').hidden=!isVid;
 $('exNote').textContent=isVid?t('nVid'):st.anim?t('nAnim'):t('nPic');
}
function applyLang(l){
 const L=setLang(l),h=document.documentElement;h.lang=HTML_LANG[L];h.dir=isRtl(L)?'rtl':'ltr';$('lang').value=L;
 qsa('[data-i]').forEach(e=>{e.textContent=t(e.dataset.i)});qsa('[data-ia]').forEach(e=>{e.setAttribute('aria-label',t(e.dataset.ia));e.title=t(e.dataset.ia)});
 $('cmp').title=t('a_cmp');$('crop').title=t('a_crop');syncPlay();
 $('moreSub').textContent=['text','adjust','layers','moments'].map(k=>t(k)).join(' · ');
 document.title=t('title');
 qsa('.sty').forEach(b=>{b.querySelector('span').textContent=t('s_'+b.dataset.s)});qsa('.mom').forEach(b=>{b.querySelector('span').textContent=t('m_'+b.dataset.m)});
 const all=allTexts();if(!st.text||all.includes(st.text))st.text=t('texts')[0];
 $('txt').value=st.text;buildChips();syncExport();$('ovClose').textContent=busy?t('cancel'):t('close');
 syncLayers();clearTextCaches();draw();drawThumbs();showCount();stripPaint();
}
function setStyle(k){if(!STYLES.includes(k))k='ring';st.style=k;qsa('.sty').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.s===k)));draw();save()}
function setAnim(on){st.anim=on;$('anim').checked=on;if(!on)st.t=.2;syncExport();draw();save()}

$('lang').addEventListener('change',e=>{applyLang(e.target.value);save()});
$('styles').addEventListener('click',e=>{const b=e.target.closest('.sty');if(b){setStyle(b.dataset.s);buzz();commit()}});
/* applying a moment keeps the photo and sets the frame, its text and the layers, as one undo step */
$('moments').addEventListener('click',e=>{const b=e.target.closest('.mom');if(!b)return;const a=momentOf(b.dataset.m);clearTimeout(commitTimer);commit();
 Object.assign(st,{style:a.style,text:a.text,useText:true,layers:a.layers});sel=-1;syncAll();draw();save();commit();toast(t('momentOn').replace('{name}',t('m_'+b.dataset.m)));buzz()});
$('anim').addEventListener('change',e=>{setAnim(e.target.checked);commit()});
$('enh').addEventListener('change',e=>{st.enhance=e.target.checked;draw();drawThumbs();save();commit()});
$('chips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;st.text=b.dataset.v;$('txt').value=st.text;if(!st.useText){st.useText=true;$('useText').checked=true;$('txt').disabled=false}syncChips();draw();save();commit()});
$('txt').addEventListener('input',e=>{st.text=e.target.value;syncChips();draw();save();clearTimeout(commitTimer);commitTimer=setTimeout(commit,700)});
$('useText').addEventListener('change',e=>{st.useText=e.target.checked;$('txt').disabled=!st.useText;draw();save();commit()});
['zoom','size','speed','alpha'].forEach(id=>$(id).addEventListener('input',e=>{const v=+e.target.value;st[id]=id==='zoom'?v/100:v;$(id+'V').textContent=v+'%';if(id==='zoom')st.moved=true;draw();syncReset();save()}));
['size','alpha'].forEach(id=>$(id).addEventListener('change',drawThumbs));
['zoom','size','alpha'].forEach(id=>$(id).addEventListener('change',()=>commit()));
$('reset').addEventListener('click',()=>{Object.assign(st,DEF);setVal('zoom',100);setVal('size',10);setVal('alpha',100);draw();drawThumbs();syncReset();save();commit();toast(t('resetDone'))});
$('crop').addEventListener('click',()=>$('stage').classList.toggle('sq'));
const cmpOn=e=>{e.preventDefault();st.compare=true;draw()},cmpOff=()=>{if(st.compare){st.compare=false;draw()}};
$('cmp').addEventListener('pointerdown',cmpOn);['pointerup','pointerleave','pointercancel'].forEach(ev=>$('cmp').addEventListener(ev,cmpOff));
$('cmp').addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter')cmpOn(e)});$('cmp').addEventListener('keyup',cmpOff);
/* More options: Text, Adjust, Layers and Kurdish Moments stay folded away until asked for (a disclosure button) */
/* Opening it scrolls just enough to show the tabs and the start of the open tab above the sticky Save bar, so the tap visibly does something. */
$('moreBtn').addEventListener('click',()=>{const b=$('moreBtn'),box=$('moreBox'),open=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',String(open));box.hidden=!open;if(!open)return;
 const room=innerHeight-$('ex').offsetHeight,need=box.getBoundingClientRect().top+Math.min(box.offsetHeight,240)-room;
 if(need>0)scrollBy({top:need,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
/* Tabs (WAI-ARIA tabs pattern): one tab in the Tab order, arrow keys move between tabs (mirrored right to left), Home and End. */
function selectTab(b,focus){qsa('.tab').forEach(x=>{x.setAttribute('aria-selected',String(x===b));x.tabIndex=x===b?0:-1});qsa('.sec[data-tab]').forEach(x=>x.classList.toggle('on',x.dataset.tab===b.dataset.t));if(focus)b.focus()}
qsa('.tabs')[0].addEventListener('click',e=>{const b=e.target.closest('.tab');if(b)selectTab(b)});
qsa('.tabs')[0].addEventListener('keydown',e=>{const tabs=[...qsa('.tab')],i=tabs.indexOf(document.activeElement);if(i<0)return;
 const rtl=document.dir==='rtl',k=e.key,n=tabs.length;let j;
 if(k==='ArrowRight')j=rtl?i-1:i+1;else if(k==='ArrowLeft')j=rtl?i+1:i-1;else if(k==='Home')j=0;else if(k==='End')j=n-1;else return;
 e.preventDefault();selectTab(tabs[(j+n)%n],true)});

/* media */
let faceMod=null,faceReady=null;
async function centreFace(im){
 const tag=$('busyTag');tag.textContent=t('finding');tag.hidden=false;
 try{
  /* let the new photo appear first: loading and running detection can block the page for a moment */
  await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,50)));
  const d=await Promise.race([(async()=>{
   faceMod=faceMod||await import('./lib/face-api.esm.js');
   faceReady=faceReady||faceMod.nets.tinyFaceDetector.loadFromUri('lib/model');await faceReady;
   return faceMod.detectSingleFace(im,new faceMod.TinyFaceDetectorOptions({inputSize:416,scoreThreshold:.4}));
  })(),new Promise((_,no)=>setTimeout(()=>no(new Error('face timeout')),20000))]);
  if(!d||st.media!==im||st.moved)return;
  const [mw,mh]=mediaSize(st.media);Object.assign(st,faceFocus(d.box,mw,mh,S));setVal('zoom',Math.round(st.zoom*100));draw();syncReset();commit();toast(t('face'));
 }catch(e){faceReady=null;if(st.media===im)toast(t(navigator.onLine?'faceErr':'faceOff'))}
 finally{tag.hidden=true}
}
function loaded(kind,name,restored){
 st.kind=kind;st.moved=false;Object.assign(st,{zoom:1,ox:0,oy:0});setVal('zoom',100);keepName=name;
 if(!restored)$('kept').hidden=true;
 /* the start button gives way to the camera button and Save shows (body.has); a keyboard user stays in the same place */
 const back=document.activeElement===$('addPill');$('addPill').hidden=$('safe').hidden=true;$('chgPill').hidden=false;document.body.classList.add('has');if(back)$('chgPill').focus();
 $('play').hidden=$('mute').hidden=kind!=='video';
 if(kind==='video'){
  const d=vdur();st.vStart=0;st.vLen=Math.min(d,15,MAXVID);
  /* the video of a saved edit, chosen again: its place and trim come back */
  if(pendingVid&&pendingVid.name===name){putBack(pendingVid.s,KEEP_PLACE);st.moved=true;setVal('zoom',Math.round(st.zoom*100))}
  syncTrim();if(st.vStart)vid.currentTime=st.vStart;stripLoad();
  $('media').textContent=`${name} · ${fmt(d)}`;
 }else $('media').textContent=name;
 pendingVid=null;syncExport();syncReset();draw();drawThumbs();
 if(kind==='image'&&!restored)centreFace(st.media);
 keepSoon();
}
/* trim strip (issue #19, part 2): pictures of the clip with a start and an end handle. The handles are two range inputs over
   the strip, so the keyboard and screen readers work as with any slider. The part kept is 1 s to MAXVID long:
   moving one handle past that moves the other along. */
const vdur=()=>isFinite(vid.duration)?vid.duration:MAXVID;
function syncTrim(){
 const d=vdur();
 st.vStart=Math.max(0,Math.min(st.vStart,Math.max(0,d-1)));st.vLen=Math.max(Math.min(1,d),Math.min(st.vLen,MAXVID,d-st.vStart));
 const end=st.vStart+st.vLen,pc=x=>(100*x/d).toFixed(3)+'%';
 const handle=(id,v)=>{const e=$(id);e.max=String(Math.round(d*10)/10);e.value=String(Math.round(v*10)/10);e.setAttribute('aria-valuetext',fmt(v))};
 handle('vStart',st.vStart);handle('vEnd',end);
 $('vStartV').textContent=fmt(st.vStart);$('vEndV').textContent=fmt(end);$('vLenV').textContent=Math.round(st.vLen)+' s';
 $('shadeA').style.width=pc(st.vStart);$('shadeB').style.width=pc(d-end);$('win').style.insetInlineStart=pc(st.vStart);$('win').style.width=pc(st.vLen);
}
/** Sets the trim from a handle: the other end stays where it is unless the part would be under 1 s or over MAXVID. */
function trimTo(start,end,moved){
 const d=vdur(),min=Math.min(1,d);start=Math.max(0,Math.min(start,d));end=Math.max(0,Math.min(end,d));
 if(moved==='start'){start=Math.min(start,end-min);if(end-start>MAXVID)end=start+MAXVID}
 else{end=Math.max(end,start+min);if(end-start>MAXVID)start=end-MAXVID}
 st.vStart=Math.max(0,start);st.vLen=Math.min(d,end)-st.vStart;syncTrim();keepSoon();
}
$('vStart').addEventListener('input',e=>{trimTo(+e.target.value,st.vStart+st.vLen,'start');vid.currentTime=st.vStart});
/* the end handle shows the last second before the end */
$('vEnd').addEventListener('input',e=>{trimTo(st.vStart,+e.target.value,'end');vid.currentTime=Math.max(st.vStart,st.vStart+st.vLen-1)});
/* the strip's pictures: read once per clip by src/strip.js, then drawn at the strip's size and direction */
let strip=null,stripPics=[];
function stripStop(){if(strip){strip.stop();strip=null}}
function stripPaint(){const c=$('stripCv'),w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;const r=Math.min(2,devicePixelRatio||1);
 if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}drawStrip(c,stripPics,isRtl())}
function stripLoad(){stripStop();stripPics=Array(8).fill(null);stripPaint();const s=grabFrames(urls.media,8,96,f=>{if(strip===s){stripPics=f;stripPaint()}});strip=s;
 s.done.then(f=>{if(strip===s){strip=null;stripPics=f;stripPaint()}})}
/* the strip has no size while the Adjust tab is hidden on phones: draw it when it gets one */
if(window.ResizeObserver)new ResizeObserver(()=>stripPaint()).observe($('stripCv'));
/* object URLs: at most one per owner ('media' = current photo or video, 'result' = last export); replacing one revokes the old one */
const urls={};
function setUrl(owner,blob){if(urls[owner])URL.revokeObjectURL(urls[owner]);urls[owner]=blob?URL.createObjectURL(blob):null;return urls[owner]}
function dropUrl(u){if(u)URL.revokeObjectURL(u)}
function releaseVideo(){vid.pause();vid.onloadeddata=vid.onerror=null;vid.removeAttribute('src');vid.load()}
/* import limits (issue #3): checks are in src/media.js */
async function loadFile(f){
 if(!f)return;
 if(!f.size){toast(t('eType'));return}
 const {kind,heic}=await sniff(f);
 if(kind==='video'){
  if(f.size>LIM.videoBytes){toast(t('eVidBig'));return}
  const u=URL.createObjectURL(f);
  const ok=await probeVideo(u);
  if(ok!=='ok'){dropUrl(u);toast(t(ok==='long'?'eVidLong':'eVideo'));return}
  vid.pause();vid.src=u;vid.muted=!actx&&st.muted;
  vid.onloadeddata=()=>{vid.onloadeddata=vid.onerror=null;stripStop();dropUrl(urls.media);urls.media=u;st.media=vid;loaded('video',f.name);vid.play().then(syncPlay).catch(syncPlay);
   if(isFinite(vid.duration)&&vid.duration>MAXVID+.5)setTimeout(()=>toast(t('vMax')),300)};
  vid.onerror=()=>{vid.onloadeddata=vid.onerror=null;dropUrl(u);toast(t('eVideo'))};
  vid.load();return;
 }
 if(kind!=='image'){toast(t('eType'));return}
 if(f.size>LIM.photoBytes){toast(t('eBig'));return}
 const r=await loadImage(f,heic);
 if('error' in r){toast(t(r.error));return}
 if(vid.getAttribute('src'))releaseVideo();stripStop();dropUrl(urls.media);urls.media=r.url;st.media=r.media;loaded('image',f.name);
}
/* The upload labels act as buttons, so the keyboard can reach them (the file input itself is hidden). */
qsa('label[for=file]').forEach(l=>l.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('file').click()}}));
$('file').addEventListener('change',e=>{loadFile(e.target.files[0]);e.target.value=''});
document.addEventListener('dragover',e=>e.preventDefault());
document.addEventListener('drop',e=>{e.preventDefault();loadFile(e.dataTransfer.files[0])});
document.addEventListener('paste',e=>{const it=[...(e.clipboardData?.items||[])].find(i=>i.type.startsWith('image/'));if(it)loadFile(it.getAsFile())});
function syncPlay(){const p=!vid.paused;$('playT').textContent=t(p?'a_pause':'a_play');$('playIco').innerHTML=p?'<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>':'<path d="M8 5l11 7-11 7z"/>'}
$('play').addEventListener('click',()=>{if(vid.paused)vid.play().catch(()=>{});else vid.pause();setTimeout(syncPlay,50)});
let actx=null,mdest=null,gain=null;
function ensureAudio(){
 if(actx)return true;
 try{const AC=window.AudioContext||window.webkitAudioContext;actx=new AC();const src=actx.createMediaElementSource(vid);mdest=actx.createMediaStreamDestination();gain=actx.createGain();src.connect(mdest);src.connect(gain);gain.connect(actx.destination);vid.muted=false;gain.gain.value=st.muted?0:1;return true}catch(e){actx=null;return false}
}
function syncMute(){$('muteIco').innerHTML=st.muted?'<path d="M4 9h4l5-4v14l-5-4H4zM17 9l4 6M21 9l-4 6"/>':'<path d="M4 9h4l5-4v14l-5-4H4zM16 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14"/>'}
$('mute').addEventListener('click',()=>{st.muted=!st.muted;ensureAudio();if(actx){actx.resume();gain.gain.value=st.muted?0:1}else vid.muted=st.muted;syncMute()});

/* drag + pinch: on a layer they move, resize and rotate it (issues #17, #18); elsewhere they move and zoom the photo */
const stage=$('stage'),pts=new Map();let g0=null;
/* mode: what the pointers move ('photo', or the selected layer's 'body', 'resize' or 'rotate' handle); k0: that layer when the gesture (re)started; sel: the selected layer, or -1 */
let mode='photo',k0=null,sel=-1;
/* square pixels per CSS pixel (handle sizes, hit tolerance); GAP: rotate handle distance above the layer, in CSS pixels */
const unit=()=>S/(cv.clientWidth||S),GAP=30;
function toSq(x,y){const b=cv.getBoundingClientRect();return{x:(x-b.left)/b.width*S,y:(y-b.top)/b.height*S}}
/* the layer under the pointer: the selected layer's handles first, then each layer from the top down */
function layerAt(e){const L=st.layers,p=toSq(e.clientX,e.clientY),u=unit(),tol=(e.pointerType==='mouse'?12:24)*u;
 if(L[sel]){const h=hitSticker(L[sel],S,p.x,p.y,tol,GAP*u,true);if(h&&h!=='body')return{i:sel,part:h}}
 for(let i=L.length-1;i>=0;i--){const h=hitSticker(L[i],S,p.x,p.y,tol,GAP*u,false);if(h)return{i,part:h}}
 return null}
function gest(){const p=[...pts.values()];const cx=p.reduce((a,b)=>a+b.x,0)/p.length,cy=p.reduce((a,b)=>a+b.y,0)/p.length;const d=p.length>1?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0,ang=p.length>1?Math.atan2(p[1].y-p[0].y,p[1].x-p[0].x):0;return{cx,cy,d,ang,ox:st.ox,oy:st.oy,zoom:st.zoom}}
stage.addEventListener('pointerdown',e=>{if(e.target.closest('.add,.chg'))return;stage.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pts.size===1){const h=layerAt(e),i=h?h.i:-1;mode=h?h.part:'photo';if(i!==sel){sel=i;syncLayers()}}
 else if(mode!=='photo')mode='body';
 g0=gest();if(mode!=='photo')k0=st.layers[sel]});
stage.addEventListener('pointermove',e=>{
 if(!pts.has(e.pointerId)){if(e.pointerType==='mouse'){const part=layerAt(e)?.part;stage.style.cursor=part==='body'?'move':part==='resize'?'nwse-resize':part==='rotate'?'crosshair':''}return}
 pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const g=gest(),w=stage.clientWidth;
 if(mode!=='photo'){if(!st.layers[sel])return;
  if(pts.size>1&&g0.d&&g.d){const b=cv.getBoundingClientRect();st.layers[sel]=moveSticker(rotateSticker(scaleSticker(k0,g.d/g0.d),g.ang-g0.ang),(g.cx-g0.cx)/b.width,(g.cy-g0.cy)/b.height)}
  else st.layers[sel]=dragHandle(k0,/** @type {any} */(mode),S,toSq(g0.cx,g0.cy),toSq(g.cx,g.cy));
  draw();return}
 st.ox=g0.ox+(g.cx-g0.cx)/w;st.oy=g0.oy+(g.cy-g0.cy)/w;st.moved=true;
 if(g0.d&&g.d){st.zoom=Math.min(3,Math.max(1,g0.zoom*g.d/g0.d));setVal('zoom',Math.round(st.zoom*100))}
 draw();syncReset()});
const up=e=>{pts.delete(e.pointerId);g0=pts.size?gest():null;if(mode!=='photo')k0=st.layers[sel];if(!pts.size){commit();mode='photo'}};
stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
/* Layers (issue #18): the list, top layer first; the selected layer's order, copy, delete, strength, text and colour */
const LAY_ICON={flag:'<path d="M5 21V4"/><path d="M5 4h13l-2.5 4.5L18 13H5"/>',text:'<path d="M5 7V4h14v3M12 4v16M9 20h6"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>'};
const layName=k=>k.kind==='text'?t('text')+': '+(k.text||''):t(k.kind==='sun'?'lSun':'sticker');
function syncLayers(){const L=st.layers,full=L.length>=MAX_LAYERS;if(!L[sel])sel=-1;const k=L[sel],list=$('lays'),had=list.contains(document.activeElement);
 for(const id of ['addFlag','addText','addSun'])$(id).disabled=full;
 list.innerHTML=L.map((_,j)=>{const i=L.length-1-j;return`<li><button class="lay" type="button" data-n="${i}" aria-pressed="${i===sel}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${LAY_ICON[L[i].kind||'flag']}</svg><span dir="auto"></span></button></li>`}).join('');
 list.querySelectorAll('.lay').forEach(b=>{const q=L[+b.dataset.n];b.lastChild.textContent=q.kind==='text'?q.text||'…':layName(q);b.setAttribute('aria-label',layName(q))});
 if(had)(list.querySelector('[aria-pressed=true]')||list.querySelector('.lay')||$('addFlag')).focus();
 $('layHint').hidden=!!L.length;$('layEd').hidden=!k;
 if(k){$('layUp').disabled=sel===L.length-1;$('layDown').disabled=sel===0;$('layDup').disabled=full;$('stkA').value=k.a;$('stkAV').textContent=k.a+'%';
  $('layTextEd').hidden=k.kind!=='text';
  if(k.kind==='text'){if($('layTxt').value!==k.text)$('layTxt').value=k.text||'';qsa('#swatches button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.c===(k.color||'white'))))}}
 stage.setAttribute('aria-label',k?layName(k)+'. '+t('a_layStage'):t('a_stage')+(L.length?' '+t('a_laySel'):''));syncStkUi()}
/* the selection outline and handles: an SVG over the preview, so they never appear in exports or recordings */
function syncStkUi(){const ui=$('stkUi'),k=st.layers[sel],on=!!(k&&!st.compare);ui.toggleAttribute('hidden',!on);if(!on)return;
 const u=unit(),o=stickerOutline(k,S,GAP*u),hs=ui.querySelectorAll('.h'),f=v=>v.toFixed(1);
 ui.style.strokeWidth=f(2*u);ui.style.strokeDasharray=f(8*u)+' '+f(6*u);
 $('stkBox').setAttribute('points',o.corners.map(p=>f(p.x)+','+f(p.y)).join(' '));
 const ln=$('stkStem');ln.setAttribute('x1',f(o.top.x));ln.setAttribute('y1',f(o.top.y));ln.setAttribute('x2',f(o.handle.x));ln.setAttribute('y2',f(o.handle.y));
 [...o.corners,o.handle].forEach((p,i)=>{hs[i].setAttribute('cx',f(p.x));hs[i].setAttribute('cy',f(p.y));hs[i].setAttribute('r',f(8*u))})}
/* a change to the layers: select `i`, redraw, record an undo step */
function layersDone(i){sel=i;syncLayers();draw();commit()}
function addLayer(kind){if(st.layers.length>=MAX_LAYERS)return;clearTimeout(commitTimer);commit();st.layers=[...st.layers,newLayer(kind,kind==='text'?t('texts')[0]:'')];layersDone(st.layers.length-1);buzz()}
function removeLayer(){if(!st.layers[sel])return;clearTimeout(commitTimer);commit();st.layers=st.layers.filter((_,i)=>i!==sel);layersDone(-1);buzz()}
function moveLayer(d){const L=[...st.layers],j=sel+d;if(!L[sel]||!L[j])return;[L[sel],L[j]]=[L[j],L[sel]];st.layers=L;layersDone(j)}
$('addFlag').addEventListener('click',()=>addLayer('flag'));
$('addText').addEventListener('click',()=>addLayer('text'));
$('addSun').addEventListener('click',()=>addLayer('sun'));
$('lays').addEventListener('click',e=>{const b=e.target.closest('.lay');if(!b||+b.dataset.n===sel)return;clearTimeout(commitTimer);commit();sel=+b.dataset.n;syncLayers()});
$('layUp').addEventListener('click',()=>moveLayer(1));
$('layDown').addEventListener('click',()=>moveLayer(-1));
$('layDup').addEventListener('click',()=>{const k=st.layers[sel];if(!k||st.layers.length>=MAX_LAYERS)return;const L=[...st.layers];L.splice(sel+1,0,moveSticker(k,.04,.04));st.layers=L;layersDone(sel+1);buzz()});
$('layDel').addEventListener('click',()=>{removeLayer();($('lays').querySelector('.lay')||$('addFlag')).focus()});
$('stkA').addEventListener('input',e=>{const k=st.layers[sel];if(!k)return;const v=+e.target.value;st.layers[sel]={...k,a:v};$('stkAV').textContent=v+'%';draw()});
$('stkA').addEventListener('change',()=>commit());
$('layTxt').addEventListener('input',e=>{const k=st.layers[sel];if(!k||k.kind!=='text')return;st.layers[sel]={...k,text:e.target.value.slice(0,MAX_TEXT)};syncLayers();draw()});
$('layTxt').addEventListener('change',()=>commit());
$('swatches').addEventListener('click',e=>{const b=e.target.closest('button'),k=st.layers[sel];if(!b||!k||k.kind!=='text')return;st.layers[sel]={...k,color:b.dataset.c};syncLayers();draw();commit()});
/* Keyboard: arrow keys move the photo (Shift: larger steps), + and − zoom, 0 fits it. Same limits as dragging and the wheel. */
function fit(){st.moved=true;Object.assign(st,{zoom:1,ox:0,oy:0});setVal('zoom',100);draw();syncReset();commit()}
$('fit').addEventListener('click',fit);
stage.addEventListener('keydown',e=>{if(e.target!==stage||e.ctrlKey||e.metaKey||e.altKey)return;
 const step=e.shiftKey?.05:.01,k=e.key;let z=st.zoom;
 const L=st.layers,n=L.length;
 if(k==='s'||k==='S'){if(!n)return;e.preventDefault();clearTimeout(commitTimer);commit();sel=sel<0?n-1:(sel+n-1)%n;syncLayers();return}
 if(L[sel]){let q=L[sel];const rot=(e.shiftKey?15:5)*Math.PI/180;
  if(k==='ArrowLeft')q=moveSticker(q,-step,0);else if(k==='ArrowRight')q=moveSticker(q,step,0);else if(k==='ArrowUp')q=moveSticker(q,0,-step);else if(k==='ArrowDown')q=moveSticker(q,0,step);
  else if(k==='+'||k==='=')q=scaleSticker(q,1.06);else if(k==='-'||k==='_')q=scaleSticker(q,1/1.06);
  else if(k==='['||k==='{')q=rotateSticker(q,-rot);else if(k===']'||k==='}')q=rotateSticker(q,rot);
  else if(k==='Delete'||k==='Backspace'){e.preventDefault();removeLayer();return}
  else if(k==='Escape'){e.preventDefault();e.stopPropagation();clearTimeout(commitTimer);commit();sel=-1;syncLayers();return}
  else return;
  e.preventDefault();st.layers[sel]=q;draw();clearTimeout(commitTimer);commitTimer=setTimeout(commit,400);return}
 if(k==='ArrowLeft')st.ox-=step;else if(k==='ArrowRight')st.ox+=step;else if(k==='ArrowUp')st.oy-=step;else if(k==='ArrowDown')st.oy+=step;
 else if(k==='+'||k==='=')z+=.05;else if(k==='-'||k==='_')z-=.05;else if(k==='0'){e.preventDefault();fit();return}else return;
 e.preventDefault();st.moved=true;st.zoom=Math.min(3,Math.max(1,z));setVal('zoom',Math.round(st.zoom*100));draw();syncReset();clearTimeout(commitTimer);commitTimer=setTimeout(commit,400)});
stage.addEventListener('wheel',e=>{e.preventDefault();st.moved=true;st.zoom=Math.min(3,Math.max(1,st.zoom-Math.sign(e.deltaY)*.08));setVal('zoom',Math.round(st.zoom*100));draw();syncReset();clearTimeout(commitTimer);commitTimer=setTimeout(commit,400)},{passive:false});

/* export */
let result=null,busy=false,cancelRec=null,recFrame=null;
/* result sheet: src/sheet.js (focus moves in on open, Tab stays inside, focus returns to the opener) */
const sheet=createSheet();
function openSheet(title){sheet.open(title,busy)}
function ready(blob,name,kind){result={blob,name,kind};sheet.show(setUrl('result',blob),kind)}
function closeSheet(){if(cancelRec){cancelRec();return}if(!sheet.isOpen())return;sheet.clear();result=null;setUrl('result',null)}
$('ovClose').addEventListener('click',closeSheet);
$('ov').addEventListener('click',e=>{if(e.target===$('ov')&&!busy)closeSheet()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!busy)closeSheet()});
$('ovSave').addEventListener('click',async()=>{
 if(!result)return;const {blob,name}=result;
 try{
  {const file=new File([blob],name,{type:blob.type});
   if(navigator.canShare&&matchMedia('(pointer:coarse)').matches&&navigator.canShare({files:[file]}))await navigator.share({files:[file]});
   else{const a=document.createElement('a');a.href=urls.result;a.download=name;document.body.appendChild(a);a.click();a.remove()}}
  buzz();toast(t('saved'));sheet.saved();track('save-'+name.split('.').pop());
 }catch(e){if(e&&e.name!=='AbortError')sheet.message(t('eSave'))}
});
$('challenge').addEventListener('click',async()=>{
 const url=/github\.io$/.test(location.hostname)?location.origin+location.pathname:SITE,text=t('share');
 try{if(navigator.share){await navigator.share({title:t('title'),text,url});return}}catch(e){if(e&&e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(text+' '+url);toast(t('copied'))}catch(e){location.href='https://wa.me/?text='+encodeURIComponent(text+' '+url)}
});
$('pngBtn').addEventListener('click',()=>{openSheet(t('picture'));paint();cv.toBlob(b=>ready(b,'kurdistan-profile.png','png'),'image/png')});


/* undo */
const hist=new History(()=>snapshot(st));let commitTimer=0;
function commit(){if(hist.commit())syncHist();keepSoon()}
function syncHist(){$('undo').disabled=!hist.past.length;$('redo').disabled=!hist.future.length}
function syncAll(){syncLayers();setVal('zoom',Math.round(st.zoom*100));setVal('size',st.size);setVal('alpha',st.alpha);$('txt').value=st.text;$('useText').checked=st.useText;$('txt').disabled=!st.useText;$('enh').checked=st.enhance;syncChips();setStyle(st.style);setAnim(st.anim);syncReset();drawThumbs()}
function undo(){if(!hist.undo(v=>Object.assign(st,v)))return;syncAll();syncHist();toast(t('undone'));buzz()}
function redo(){if(!hist.redo(v=>Object.assign(st,v)))return;syncAll();syncHist();toast(t('redone'));buzz()}
$('undo').addEventListener('click',undo);$('redo').addEventListener('click',redo);
/* Ctrl/Cmd+Z undoes; Ctrl/Cmd+Shift+Z and Ctrl+Y redo. Not while typing in the text box, which has its own undo. */
addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||document.activeElement===$('txt'))return;const k=e.key.toLowerCase();
 if(k==='z'&&!e.shiftKey){e.preventDefault();undo()}else if((k==='z'&&e.shiftKey)||(k==='y'&&!e.metaKey)){e.preventDefault();redo()}});
function buzz(){try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}}

/* share images: the Story, a 4:5 post and a Facebook cover, drawn by src/story.js; the sheet's size switcher picks one (issue #21) */
let shareTok=0;
function share(kind,switching){const tok=++shareTok;$('ovSave').disabled=true;const o=renderShare(kind,(c,s)=>render(c,s,st.style,st.t,st.useText));
 o.toBlob(b=>{if(tok!==shareTok||!sheet.isOpen()||!b)return;result={blob:b,name:'kurdistan-'+kind+'.png',kind};sheet.show(setUrl('result',b),kind,t(kind),switching)},'image/png')}
$('storyBtn').addEventListener('click',()=>{openSheet(t('story'));share('story',false)});
qsa('#sizes button').forEach(b=>b.addEventListener('click',()=>{if(b.getAttribute('aria-pressed')!=='true')share(/** @type {any} */(b).dataset.k,true)}));

/* GIF: frames are rendered here one at a time and encoded by gifEncoder() (src/export.js) */
$('gifBtn').addEventListener('click',async()=>{
 if(busy)return;busy=true;openSheet('GIF');
 let cancelled=false,enc=null;
 const end=()=>{busy=false;cancelRec=null;if(enc)enc.stop()};
 cancelRec=()=>{cancelled=true;end();sheet.hide()};
 try{
  const N=30,s=480,o=document.createElement('canvas');o.width=o.height=s;const oc=o.getContext('2d',{willReadFrequently:true});
  const grab=i=>{render(oc,s,st.style,i/N,st.useText);return oc.getImageData(0,0,s,s).data};
  /* palette from three frames spread over the loop */
  const tick=()=>new Promise(r=>setTimeout(r)),f=[];for(const i of [0,10,20]){f.push(new Uint32Array(grab(i).buffer));await tick()}
  const mix=new Uint8ClampedArray(s*s*4),m32=new Uint32Array(mix.buffer);for(let j=0;j<s*s;j++)m32[j]=f[j%3][j];
  enc=await gifEncoder(mix,Math.round(PERIOD*1000/N/(st.speed/100)));
  for(let i=0;i<N;i++){if(cancelled)return;await enc.add(grab(i),s,s);sheet.progress((i+1)/N)}
  if(cancelled)return;const bytes=await enc.finish();if(cancelled)return;
  end();ready(new Blob([bytes],{type:'image/gif'}),'kurdistan-profile.gif','gif');
 }catch(e){if(cancelled)return;end();sheet.fail(t('eGif'))}
});
function canRec(){return !!(cv.captureStream&&recType())}
/* video (issue #19): Video opens a set-up with the size, a still preview and the time it takes; Record records in real time.
   Story (1080 × 1920) puts the moving picture in the Story layout; Small (720) is lighter for slower phones. */
const VSIZES={square:[1080,1080],vertical:[1080,1920],small:[720,720]};
/* the recording lasts the clip's length, or two loops of the animation (at most 8 s); about a second more to seek and finish */
const vidDur=()=>st.kind==='video'?st.vLen:Math.min(8,2*PERIOD/(st.speed/100));
const vidEta=()=>Math.max(1,Math.round(vidDur()+1));
/* the canvas a non-square size records, and how to redraw it from the preview */
function recCanvas(size){const [W,H]=VSIZES[size]||VSIZES.square,o=document.createElement('canvas');o.width=W;o.height=H;const x=/** @type {CanvasRenderingContext2D} */(o.getContext('2d'));
 if(size==='vertical'){const bg=renderShare('story',()=>{}),L=layout('story',isRtl());
  return{o,draw:()=>{x.drawImage(bg,0,0);x.save();x.beginPath();x.arc(L.cx,L.cy,L.r,0,TAU);x.clip();x.drawImage(cv,L.cx-L.r,L.cy-L.r,2*L.r,2*L.r);x.restore()}}}
 return{o,draw:()=>x.drawImage(cv,0,0,W,H)}}
function syncVsize(){qsa('#vsizes button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===st.vsize)))}
/* the still preview in the set-up: the first frame at the chosen size */
function vidPreview(){paint();const r=recCanvas(st.vsize);r.draw();const p=document.createElement('canvas'),k=Math.min(1,480/r.o.height);p.width=Math.round(r.o.width*k);p.height=Math.round(r.o.height*k);
 /** @type {CanvasRenderingContext2D} */(p.getContext('2d')).drawImage(r.o,0,0,p.width,p.height);sheet.preview(p.toDataURL('image/jpeg',.85),st.vsize==='vertical')}
$('vidBtn').addEventListener('click',()=>{if(busy)return;sheet.setup(t('video'),t('eta').replace('{n}',String(vidEta())));syncVsize();vidPreview()});
qsa('#vsizes button').forEach(b=>b.addEventListener('click',()=>{const v=/** @type {any} */(b).dataset.v;if(!VSIZES[v])return;st.vsize=v;save();syncVsize();vidPreview()}));
$('ovRec').addEventListener('click',()=>{record()});
async function record(){
 if(busy)return;const type=recType(),isVid=st.kind==='video',size=st.vsize in VSIZES?st.vsize:'square';
 const rc=size==='square'?null:recCanvas(size);if(rc){rc.draw();recFrame=rc.draw}
 const stream=(rc?rc.o:cv).captureStream(30);
 if(isVid&&ensureAudio()){await actx.resume().catch(()=>{});mdest.stream.getAudioTracks().forEach(x=>stream.addTrack(x))}
 const endStream=()=>{recFrame=null;stream.getTracks().forEach(x=>{stream.removeTrack(x);if(x.kind==='video')x.stop()})};
 let rec;try{rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:size==='vertical'?10e6:size==='small'?4e6:8e6})}catch(e){endStream();openSheet(t('video'));sheet.done();sheet.message(t('eRec'));return}
 busy=true;openSheet(t('video'));sheet.message((isVid?t('recClip'):t('recording'))+(/mp4/.test(type)?'':' '+t('wCompat')));
 const parts=[];let stopped=false,cancelled=false,failed=false;rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
 const dur=vidDur(),end=st.vStart+dur;
 const stop=()=>{if(stopped)return;stopped=true;rec.stop();if(isVid){vid.play().catch(()=>{});syncPlay()}};
 cancelRec=()=>{cancelled=true;stop()};
 rec.onerror=()=>{failed=true;stop()};
 const begin=()=>{try{rec.start(250);return true}catch(e){stopped=true;endStream();busy=false;cancelRec=null;sheet.fail(t('eRecFail'));return false}};
 rec.onstop=async()=>{endStream();busy=false;cancelRec=null;if(cancelled){sheet.hide();return}
  const blob=new Blob(parts,{type:type.split(';')[0]});
  if(failed||!blob.size){sheet.fail(t('eRecFail'));return}
  const v=await inspectVideo(blob);ready(new Blob(parts,{type:v.mime}),'kurdistan-'+(size==='vertical'?'story':isVid?'video':'profile')+'.'+v.ext,'video');
  if(!v.compat)sheet.message(t('rVid')+' '+t('wCompat'))};
 if(isVid){vid.pause();vid.currentTime=st.vStart;await /** @type {Promise<void>} */(new Promise(r=>{vid.onseeked=()=>{vid.onseeked=null;r()};setTimeout(r,800)}));vid.onended=stop;if(!begin())return;await vid.play().catch(()=>{});syncPlay()}
 else{st.t=0;if(!begin())return}
 const t0=performance.now();
 const tick=()=>{if(stopped)return;const p=isVid?(vid.currentTime-st.vStart)/dur:(performance.now()-t0)/1000/dur;sheet.progress(p);if(p>=1||(isVid&&vid.currentTime>=end-.03))stop();else requestAnimationFrame(tick)};requestAnimationFrame(tick);
}

/* speed readout for testing on phones (issue #12): open the app with ?perf. Over the last 120 frames it shows the median
   time of one redraw, the frame rate, and the share of slow frames (more than 1.5 times the usual time between frames). */
const meter=new URLSearchParams(location.search).has('perf')?(()=>{
 const el=document.createElement('div');el.id='perf';el.setAttribute('aria-hidden','true');document.body.append(el);
 const ds=[],gs=[],med=a=>{const b=[...a].sort((x,y)=>x-y);return b[b.length>>1]||0};let prev=0,shown=0;
 return(now,ms)=>{if(prev)gs.push(now-prev);prev=now;if(ms>=0)ds.push(ms);if(gs.length>120)gs.shift();if(ds.length>120)ds.shift();
  if(now-shown<500)return;shown=now;const g=med(gs),slow=gs.filter(x=>x>g*1.5).length;
  el.textContent=`${st.style} · draw ${med(ds).toFixed(1)} ms · ${g?Math.round(1e3/g):0} fps · ${Math.round(100*slow/Math.max(1,gs.length))}% slow`}})():null;
let last=performance.now();
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function loop(now){const dt=Math.min(.1,(now-last)/1000);last=now;let dirty=false;
 if(st.anim&&(!reduce||busy)){st.t=(st.t+dt/PERIOD*st.speed/100)%1;dirty=true}
 if(st.kind==='video'){
  if(!busy&&!vid.paused&&(vid.currentTime>=st.vStart+st.vLen||vid.currentTime<st.vStart-.2||vid.ended)){vid.currentTime=st.vStart;if(vid.paused)vid.play().catch(()=>{})}
  if(!vid.paused)dirty=true;
  $('head').style.insetInlineStart=(100*vid.currentTime/vdur()).toFixed(3)+'%';
 }
 let ms=-1;if(dirty||need){const s=performance.now();paint();ms=performance.now()-s}
 if(meter)meter(now,ms);requestAnimationFrame(loop)}
requestAnimationFrame(loop);
vid.addEventListener('ended',()=>{if(!busy){vid.currentTime=st.vStart;vid.play().catch(()=>{})}});

/* app install, analytics, counter */
let deferred=null;
/* install: the browser's own prompt where it exists; on iPhone and iPad a short guide (issue #10) */
const installed=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const helpSeen=()=>{try{return localStorage.getItem('kf-install-help')==='1'}catch(e){return false}};
if(ios&&!installed()&&!helpSeen())$('install').hidden=false;
$('iosApp').hidden=!/Instagram|FBAN|FBAV/.test(navigator.userAgent);
$('iosHelp').addEventListener('close',()=>{try{localStorage.setItem('kf-install-help','1')}catch(e){}$('install').hidden=true});
$('privBtn').addEventListener('click',()=>$('privHelp').showModal());
addEventListener('appinstalled',()=>{$('install').hidden=true;deferred=null});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;if(!installed())$('install').hidden=false});
$('install').addEventListener('click',async()=>{if(!deferred){if(ios)$('iosHelp').showModal();return}deferred.prompt();await deferred.userChoice.catch(()=>null);deferred=null;$('install').hidden=true});
const hosted=/github\.io$/.test(location.hostname);
/* installed app: fetch the face files in the background once, so face centring also works offline (issue #9).
   They must go through the service worker to be cached: on a first launch (an iPhone home-screen app has its own
   storage) it takes over a moment after the page loads, so wait for it. */
if(hosted&&navigator.onLine&&matchMedia('(display-mode: standalone)').matches){
 const warm=()=>(window.requestIdleCallback||(f=>setTimeout(f,3000)))(()=>['lib/face-api.esm.js','lib/model/tiny_face_detector_model-weights_manifest.json','lib/model/tiny_face_detector_model.bin'].forEach(u=>fetch(u).catch(()=>{})));
 if(!('serviceWorker' in navigator)||navigator.serviceWorker.controller)warm();else navigator.serviceWorker.addEventListener('controllerchange',warm,{once:true});
}
/* service worker; a new version waits until the user chooses Reload (issue #8) */
if(hosted&&'serviceWorker' in navigator){
 let reloading=false;
 const offer=w=>{if(!w||!navigator.serviceWorker.controller)return;$('upd').hidden=false;$('updBtn').onclick=()=>{reloading=true;$('upd').hidden=true;w.postMessage('SKIP_WAITING')}};
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloading)location.reload()});
 navigator.serviceWorker.register('sw.js').then(reg=>{
  if(reg.waiting)offer(reg.waiting);
  reg.addEventListener('updatefound',()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed')offer(w)})});
  setInterval(()=>reg.update().catch(()=>{}),36e5);
 }).catch(()=>{});
}
const GC='kurdsflag';
if(hosted){const sc=document.createElement('script');sc.async=true;sc.src='https://gc.zgo.at/count.js';sc.dataset.goatcounter=`https://${GC}.goatcounter.com/count`;document.head.appendChild(sc)}
/* analytics (PRIVACY.md): GoatCounter page views, plus one event per saved file for the public counter; nothing else */
function track(name){try{if(window.goatcounter&&window.goatcounter.count)window.goatcounter.count({path:name,title:name,event:true})}catch(e){}}
let countN=0;
function showCount(){$('count').textContent=countN>=25?t('count').replace('{n}',countN.toLocaleString(isRtl()?'ar-IQ':'en')):''}
if(hosted)Promise.all(['save-png','save-gif','save-mp4','save-webm'].map(p=>fetch(`https://${GC}.goatcounter.com/counter/${p}.json`).then(r=>r.ok?r.json():{count:'0'}).then(j=>parseInt(String(j.count).replace(/\D/g,''))||0).catch(()=>0))).then(a=>{countN=a.reduce((x,y)=>x+y,0);showCount()});

/* keep my edit: the switch asks first; turning it off, Delete saved edit and Start over delete the saved edit (issue #23) */
$('keep').addEventListener('change',e=>{
 if(!e.target.checked){keepOff().then(()=>toast(t('keepGone')));return}
 e.target.checked=false;$('keepAsk').returnValue='';$('keepAsk').showModal();
});
$('keepAsk').addEventListener('close',()=>{if($('keepAsk').returnValue!=='yes')return;st.keep=true;save();syncKeep();keepNow()});
$('keepDel').addEventListener('click',()=>{$('keep').focus();keepOff().then(()=>toast(t('keepGone')))});
$('startOver').addEventListener('click',async()=>{
 await forget();pendingVid=null;$('kept').hidden=true;
 if(st.kind==='video')releaseVideo();stripStop();dropUrl(urls.media);urls.media=null;st.media=null;st.kind='';keepName='';
 Object.assign(st,{zoom:1,ox:0,oy:0,layers:[],moved:false});sel=-1;
 $('addPill').hidden=$('safe').hidden=false;$('chgPill').hidden=true;document.body.classList.remove('has');$('play').hidden=$('mute').hidden=true;$('media').textContent='';
 syncAll();syncExport();hist.reset();syncHist();draw();drawThumbs();
 $('addPill').focus();toast(t('keepGone'));
});
addEventListener('pagehide',()=>keepNow());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')keepNow()});

/* boot */
$('useText').checked=st.useText;$('txt').disabled=!st.useText;
setVal('size',st.size);setVal('alpha',st.alpha);setVal('speed',st.speed);
$('enh').checked=st.enhance;$('enhRow').hidden=!CAN_FILTER;syncMute();setStyle(st.style);setAnim(!!st.anim);syncReset();
applyLang(detectLang(saved));hist.reset();
/* a saved edit comes back only while Keep my edit is on; with it off, nothing may be left behind */
syncKeep();if(st.keep)restore();else deleteEdit();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{clearTextCaches();draw();drawThumbs()});
/* A font that loads later (Vazirmatn on a language switch) replaces text drawn with a fallback font. */
if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',()=>{clearTextCaches();draw();drawThumbs()});
}
