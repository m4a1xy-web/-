(()=>{
'use strict';
const $=selector=>document.querySelector(selector), $$=selector=>[...document.querySelectorAll(selector)];
const root=document.documentElement, mast=$('#mast'), nav=$('#nav'), menu=$('#menu'), lang=$('#lang');
const calm=matchMedia('(prefers-reduced-motion: reduce)'), compact=matchMedia('(max-width:960px)');
const clamp=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
const gallery=JSON.parse($('#collection').textContent), order=Object.keys(gallery);
const viewer=$('#viewer'), pane=$('.stage'), slide=$('.stage img'), zoom=$('.zoom');
const zhTitle=document.title;
const edition=root.dataset.edition==='editorial';
const home=(location.protocol==='file:'?'https://m4a1xy-web.github.io/-/':'../')+(edition?'editorial.html':'');
const chapters=$('#chapters'),chapterSlot=$('#chapterSlot');
const remember=(key,value)=>{try{localStorage.setItem(key,value)}catch{}};
for(const link of $$('[data-route],.home,.all')){
  link.href=home+(link.dataset.route||(link.classList.contains('all')?'#/works':''));
}
if(edition){
  const contact=$('[data-route="#/contact"] span');
  contact.textContent='联系';
  contact.dataset.en='Contact';
}
let en=root.lang==='en',index=0,source;
function expand(open){
  if(open===root.classList.contains('menu-open'))return;
  if(open){
    chapterSlot.style.height=chapterSlot.offsetHeight+'px';
    nav.append(chapters);
  }else{
    chapterSlot.append(chapters);
    chapterSlot.style.height='';
  }
  root.classList.toggle('menu-open',open);
  menu.setAttribute('aria-expanded',open);
  syncProof();
}
menu.addEventListener('click',()=>expand(!root.classList.contains('menu-open')));
nav.addEventListener('click',()=>expand(false));
document.addEventListener('pointerdown',e=>{if(!mast.contains(e.target)) expand(false)});
document.addEventListener('focusin',e=>{if(!mast.contains(e.target)) expand(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&root.classList.contains('menu-open')){expand(false);menu.focus()}
  if(!viewer.open)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(index+(e.key==='ArrowLeft'?-1:1))}
});
compact.addEventListener('change',()=>expand(false));
function applyTheme(dark){
  root.classList.toggle('dark',dark);
  $('#theme').setAttribute('aria-pressed',dark);
  document.querySelector('meta[name=theme-color]').content=dark?'#60120d':'#b81910';
}
applyTheme(root.classList.contains('dark'));
$('#theme').onclick=()=>{
  const dark=!root.classList.contains('dark');
  applyTheme(dark);
  remember('theme',dark?'dark':'light');
};
const pairings=[];
for(const [key,name] of [['en',null],['label','aria-label'],['alt','alt']]){
  for(const el of $$('[data-'+key+']')){
    const original=name?el.getAttribute(name):el.textContent;
    pairings.push(useEnglish=>{
      let value=useEnglish?el.dataset[key]:original;
      if(name)el.setAttribute(name,value);else el.textContent=value;
    });
  }
}
function applyLanguage(){
  root.lang=en?'en':'zh-CN';
  document.title=en?'Chua Lam’s Dim Sum · Campaign & channel design — Xiaoyi Chen':zhTitle;
  for(const set of pairings)set(en);
  lang.textContent=en?'中':'EN';
}
applyLanguage();
lang.onclick=()=>{
  const anchor=$$('main section,footer').reverse().find(el=>el.getBoundingClientRect().top<=mast.offsetHeight+1);
  const offset=anchor?.getBoundingClientRect().top;
  en=!en;
  applyLanguage();
  remember('language',en?'en':'zh');
  if(anchor)window.scrollBy({top:anchor.getBoundingClientRect().top-offset,behavior:'instant'});
  renderProof();layout();
};
// The two photographs share one registered frame, even when the rail moves.
const slider=$('#compare'), proof=slider.parentNode, autoCompare=$('#autoCompare');
let playing=!calm.matches, position=slider.valueAsNumber, from=position, to=91;
let proofFrame=0, previousTime=0, elapsed=0;
function renderProof(){
  // Draw fractional positions smoothly, keeping the native keyboard step at 1%.
  const v=Math.round(position);
  proof.style.setProperty('--position',position+'%');
  if(slider.valueAsNumber!==v)slider.valueAsNumber=v;
  const text=en?v+'% photograph, '+(100-v)+'% display':'原图 '+v+'%，电子屏 '+(100-v)+'%';
  if(slider.getAttribute('aria-valuetext')!==text)slider.setAttribute('aria-valuetext',text);
}
function sweep(now){
  if(previousTime)elapsed+=Math.min(80,now-previousTime);
  previousTime=now;
  const duration=4600*Math.sqrt(Math.abs(to-from)/82);
  const t=clamp(elapsed/duration);
  position=from+(to-from)*(.5-.5*Math.cos(Math.PI*t));
  renderProof();
  if(t===1){from=to;to=to===91?9:91;elapsed=-480}
  proofFrame=requestAnimationFrame(sweep);
}
function syncProof(){
  const rect=proof.getBoundingClientRect();
  const visible=Math.min(rect.bottom,innerHeight)-Math.max(rect.top,mast.offsetHeight);
  const running=playing&&!document.hidden&&!viewer.open&&!root.classList.contains('menu-open')&&
    visible>Math.min(rect.height,innerHeight-mast.offsetHeight)*.4;
  if(running&&!proofFrame)proofFrame=requestAnimationFrame(sweep);
  if(!running&&proofFrame){
    cancelAnimationFrame(proofFrame);
    previousTime=proofFrame=0;
  }
}
function setPlaying(value){
  playing=value;
  autoCompare.classList.toggle('paused',!playing);
  autoCompare.title=en?(playing?'Pause automatic comparison':'Play automatic comparison'):
    (playing?'暂停自动对比':'开始自动对比');
  autoCompare.setAttribute('aria-label',autoCompare.title);
  syncProof();
}
autoCompare.hidden=false;
autoCompare.onclick=()=>setPlaying(!playing);
function takeControl(){if(playing)setPlaying(false)}
slider.addEventListener('pointerdown',takeControl);
slider.addEventListener('focus',takeControl);
slider.addEventListener('input',()=>{
  takeControl();
  from=position=slider.valueAsNumber;
  to=from<50?91:9;
  elapsed=0;
  renderProof();
});
calm.addEventListener('change',()=>{if(calm.matches)setPlaying(false)});
lang.addEventListener('click',()=>setPlaying(playing));
renderProof();
setPlaying(playing);
// Native dialog traps focus. The gallery scrolls at original size while zoomed.
function setZoom(value,point){
  const old=slide.getBoundingClientRect();
  const x=point?clamp((point.clientX-old.left)/old.width):.5;
  const y=point?clamp((point.clientY-old.top)/old.height):0;
  pane.classList.toggle('zoomed',value);
  zoom.setAttribute('aria-pressed',value);
  if(value){
    pane.scrollLeft=x*slide.clientWidth-(point?point.clientX-pane.getBoundingClientRect().left:pane.clientWidth/2);
    pane.scrollTop=y*slide.clientHeight-(point?point.clientY-pane.getBoundingClientRect().top:0);
  }else pane.scrollTo(0,0);
}
function show(n){
  index=(n+order.length)%order.length;
  const item=gallery[order[index]];
  slide.src='media/'+item.id+'.webp';
  slide.alt=item[en?'en':'zh'];
  slide.style.setProperty('--pixels',item.w+'px');
  $('#caption').textContent=slide.alt;
  $('.count').textContent=String(index+1)+' / '+order.length;
  setZoom(false);
}
for(const trigger of $$('[data-open]')){
  trigger.onclick=()=>{
    source=trigger;viewer.showModal();show(order.indexOf(trigger.dataset.open));
    update();
  };
}
viewer.addEventListener('close',()=>{
  source?.focus({preventScroll:true});setZoom(false);update();
});
$('.close').onclick=()=>viewer.close();
$('.prev').onclick=()=>show(index-1);
$('.next').onclick=()=>show(index+1);
zoom.onclick=()=>setZoom(!pane.classList.contains('zoomed'));
let start,skipTap=false;
pane.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null;skipTap=false},{passive:true});
pane.addEventListener('touchend',e=>{
  if(!start||pane.classList.contains('zoomed'))return;
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
  start=null;
  if(Math.abs(dx)>55&&Math.abs(dx)>1.4*Math.abs(dy)){
    show(index+(dx>0?-1:1));skipTap=true;setTimeout(()=>skipTap=false,400);
  }
},{passive:true});
pane.onclick=e=>{
  if(skipTap)return;
  if(e.target===pane)viewer.close();else setZoom(!pane.classList.contains('zoomed'),e);
};

// Header, cover transition and photography. Keep native scrolling and fragment navigation.
const cover=$('.cover'), opening=$('.opening'),lift=$('.lift'),sign=$('.sign'),latin=$('.latin'), lead=$('.lead'), crumbs=$$('.crumbs i');
const links=$$('#chapters a'), destinations=links.map(a=>$(a.hash));
const steam=$('#steam'),ctx=steam.getContext('2d'), light=document.createElement('canvas');
let viewport=0, width=0,run=0,bar=0,progress=0,refresh=0,request=0,heroOn=false,last=0,clock=0;
let tx=0,ty=0,dx=0,dy=0,sz=0,originX=0,originY=0,lastCloud=-1;
function layout(){
  viewport=cover.offsetHeight;width=cover.offsetWidth;run=opening.offsetHeight-viewport;
  bar=mast.offsetHeight;
  sz=lift.offsetWidth;originX=lift.offsetLeft+sz*.5;originY=lift.offsetTop+sz*.39;
  if(ctx){
    const scale=Math.min(1,720/Math.max(viewport,width));
    light.width=steam.width=Math.round(width*scale);light.height=steam.height=Math.round(viewport*scale);
    const c=light.getContext('2d');
    c.scale(steam.width/width,steam.height/viewport);
    c.translate(originX,originY);c.scale(width,viewport);
    const g=c.createRadialGradient(0,-.12,.03,0,-.17,.88);
    g.addColorStop(0,'#ff812bd6');g.addColorStop(.33,'#fa3f16a8');g.addColorStop(.66,'#b40f0680');g.addColorStop(1,'#5d0506a0');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);
    lastCloud=-1;
  }
  update();
}
// Water vapour follows the moving bun. A small turbulent density field is rendered at 20 fps.
const fog=document.createElement('canvas'), fw=144,fh=100;
fog.width=fw;fog.height=fh;
const fogCtx=fog.getContext('2d'), mist=fogCtx?.createImageData(fw,fh);
const grid=new Float32Array(128*128);
let seed=811;
for(let i=0;i<grid.length;i++){seed=seed*16807%2147483647;grid[i]=seed/2147483647}
function noise(x,y){
  const xx=Math.floor(x),yy=Math.floor(y),u=x-xx,v=y-yy,s=u*u*(3-2*u),t=v*v*(3-2*v);
  const a=(xx&127),b=((xx+1)&127),c=(yy&127)*128,d=((yy+1)&127)*128;
  return (grid[a+c]*(1-s)+grid[b+c]*s)*(1-t)+(grid[a+d]*(1-s)+grid[b+d]*s)*t;
}
function vapour(time){
  for(let i=0;i<fh;i++){
    const h=i/fh, y=h*2.4+time*.63;
    const fade=Math.sin(h*Math.PI)*74;
    for(let j=0;j<fw;j++){
      const x=j/fw, k=(i*fw+j)*4;
      const curl=noise(x*4.3+time*.25,y)*1.5+noise(x*9,y*2)*.35;
      const u=x*10+curl*2.3-h*.72;
      const f=noise(u,y+20)*.68+noise(u*2,y*2.5)*.23+noise(u*4,y*4)*.09;
      const env=Math.max(0,1-Math.pow((x-.5)*(2.25+h*1.25),2));
      mist.data[k]=255;mist.data[k+1]=245;mist.data[k+2]=212;
      mist.data[k+3]=Math.max(0,(f-.35)*2)*env*fade;
    }
  }
  fogCtx.putImageData(mist,0,0);
}
function draw(now){
  request=0;
  if(!heroOn)return;
  const del=last?Math.min(now-last,55):16;
  last=now;
  if(!calm.matches)clock+=del*.001;
  const p=progress, ease=p*p*(3-2*p), w=Math.min(width,viewport), drift=calm.matches?0:1;
  dx+=(tx-dx)*(1-Math.exp(-del/280));
  dy+=(ty-dy)*(1-Math.exp(-del/280));
  const x=(dx*.014+Math.sin(clock*.95)*.003)*w*drift+ease*width*.075;
  const y=(dy*.012+Math.sin(clock*1.22)*.006)*w*drift-ease*viewport*.25;
  const rot=drift*(Math.sin(clock*.93)*.85+dx*1.7)-ease*5;
  lift.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+rot+'deg)';
  if(ctx&&(lastCloud<0||now-lastCloud>49)){
    lastCloud=now;
    ctx.clearRect(0,0,steam.width,steam.height);
    ctx.globalAlpha=root.classList.contains('dark') ? .48 : 1;
    ctx.drawImage(light,0,0);
    if(mist){
      vapour(clock);
      const scale=steam.width/width;
      ctx.globalAlpha=1;
      ctx.drawImage(fog,(originX+x-sz*.59)*scale,(originY+y-sz*.84)*scale,sz*1.12*scale,sz*.81*scale);
    }
  }
  crumbs.forEach((c,i)=>{
    const a=(dx+Math.sin(i+clock*.69))*(i%3+1)*.006*w*drift;
    const b=(dy+Math.cos(clock*.76+i))*.012*w*drift+p*p*(.17+i*.019)*viewport;
    c.style.translate=a+'px '+b+'px';
    c.style.rotate=(Math.sin(clock+i)*6*drift+p*125)+'deg';
  });
  if(!calm.matches)request=requestAnimationFrame(draw);
}
function update(){
  refresh=0;
  syncProof();
  const y=Math.max(0,window.scrollY);
  // Keep the mast in the cover's colour until the paper actually reaches it.
  mast.classList.toggle('over',y<viewport+run-bar);
  mast.classList.toggle('raised',y>viewport*.22);
  let current=-1;
  destinations.forEach((s,i)=>{if(s.getBoundingClientRect().top<=Math.max(bar+4,innerHeight*.28))current=i});
  if($('footer').getBoundingClientRect().top<innerHeight*.45)current=-1;
  links.forEach((a,i)=>{if(i===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
  progress=calm.matches?0:clamp(y/Math.max(1,run+.62*viewport));
  const p=progress;
  sign.style.transform='translateX('+(-p*11)+'%)';
  latin.style.transform='translateY('+p*14+'%)';
  lead.style.transform='translateY('+p*36+'%)';
  sign.style.opacity=1-clamp((p-.03)*3.6);
  latin.style.opacity=1-clamp((p-.4)*2.4);
  lead.style.opacity=1-clamp(p*2.4);
  lead.inert=p>.416;
  heroOn=y<viewport+run&&!document.hidden&&!viewer.open;
  if(heroOn&&!request){last=0;request=requestAnimationFrame(draw)}
}
function onScroll(){if(!refresh)refresh=requestAnimationFrame(update)}
cover.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||calm.matches)return;
  tx=2*e.clientX/width-1;ty=2*e.clientY/viewport-1;
},{passive:true});
cover.addEventListener('pointerleave',()=>{tx=0;ty=0});
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',layout);
document.addEventListener('visibilitychange',update);
window.addEventListener('pageshow',layout);
$('#theme').addEventListener('click',layout);
calm.addEventListener('change',layout);
layout();
document.fonts.ready.then(layout);
if('IntersectionObserver'in window){
  const enter=new IntersectionObserver(entries=>{
    for(const item of entries){
      if(!item.isIntersecting)continue;
      const el=item.target;
      enter.unobserve(el);
      if(calm.matches||item.boundingClientRect.bottom<0)continue;
      el.classList.add('arrive');
      el.addEventListener('animationend',()=>el.classList.remove('arrive'),{once:true});
    }
  },{rootMargin:'0px 0px -3% 0px'});
  $$('[data-enter]').forEach(el=>enter.observe(el));
}
})();
