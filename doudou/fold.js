'use strict'
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const quiet=matchMedia('(prefers-reduced-motion: reduce)')
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const mq=matchMedia('(max-width:690px)')
const lastIndex=(arr,fn)=>{for(let i=arr.length-1;i>=0;i--)if(fn(arr[i],i))return i;return -1}
const storeGet=k=>{try{return localStorage.getItem(k)}catch{return null}}
const storeSet=(k,v)=>{try{localStorage.setItem(k,v)}catch{}}

let eng=document.documentElement.lang==='en'
const t=(zh,en)=>eng?en:zh
const slides=[
 ['生活方式场景','Lifestyle context'],
 ['产品应用','Product in use']
]
const slideLabel=i=>slides[i][eng?1:0]
const header=$('header'),menu=$('#menu'),lang=$('#language'),themeBtn=$('#themeToggle'),themeMeta=$('#theme-color-meta'),photos=$$('.photo')

// Edition-aware return links & navbar label alignment (index.html Paper Studio vs editorial.html Sun-Ad)
const isEditorialEdition=document.documentElement.dataset.edition==='editorial'||new URLSearchParams(location.search).get('from')==='editorial'||document.referrer.includes('editorial.html')
if(isEditorialEdition)document.documentElement.dataset.edition='editorial'
function syncPortfolioLinks(){
 const isHttp=location.protocol==='http:'||location.protocol==='https:'
 const inSubdir=isHttp&&/\/doudou\/(?:index\.html)?$/i.test(location.pathname)
 const base=inSubdir?'../':'https://m4a1xy-web.github.io/-/'
 const homeUrl=isEditorialEdition?base+'editorial.html':base
 const hashPrefix=homeUrl+'#'
 $$('[data-portfolio]').forEach(a=>{
  const k=a.dataset.portfolio
  if(k==='home')a.href=homeUrl
  else if(k==='works')a.href=hashPrefix+'/works'
  else if(k==='approach')a.href=hashPrefix+'/#approach'
  else if(k==='profile')a.href=hashPrefix+'/profile'
  else if(k==='archive')a.href=hashPrefix+'/archive'
  else if(k==='contact')a.href=hashPrefix+'/contact'
  else if(k==='next')a.href=hashPrefix+'/works/tsailan-dim-sum'
 })
 const contactNav=$('.nav-contact')
 if(contactNav&&isEditorialEdition){
  contactNav.textContent='联系'
  contactNav.dataset.zh='联系'
  contactNav.setAttribute('data-en','Contact')
 }
}
syncPortfolioLinks()

// Theme sync with main portfolio (localStorage "theme" + system preference)
const darkMq=matchMedia('(prefers-color-scheme: dark)')
function applyTheme(mode,persist=false){
 const next=mode==='dark'?'dark':'light'
 document.documentElement.dataset.theme=next
 if(themeMeta)themeMeta.content=next==='dark'?'#1c1815':'#f7f5ed'
 if(persist)storeSet('theme',next)
 updateThemeLabel()
}
function updateThemeLabel(){
 if(!themeBtn)return
 const isDark=document.documentElement.dataset.theme==='dark'
 themeBtn.setAttribute('aria-label',isDark?t('切换浅色模式','Switch to light mode'):t('切换深色模式','Switch to dark mode'))
 themeBtn.setAttribute('aria-pressed',String(isDark))
}
if(themeBtn)themeBtn.onclick=()=>applyTheme(document.documentElement.dataset.theme==='dark'?'light':'dark',true)
darkMq.addEventListener('change',e=>{if(!storeGet('theme'))applyTheme(e.matches?'dark':'light',false)})

// Per-character proximity wave on header nav links (Loopsii WeightHover spirit)
function buildWaveLinks(){
 $$('.wave-link').forEach(link=>{
  const text=link.textContent
  link.replaceChildren()
  for(const ch of text){
   const s=document.createElement('span')
   s.className='wave-ch'
   s.textContent=ch===' '?'\u00a0':ch
   link.append(s)
  }
 })
}
$$('.wave-link').forEach(link=>{
 link.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||quiet.matches)return
  const chars=link.querySelectorAll('.wave-ch')
  chars.forEach(ch=>{
   const r=ch.getBoundingClientRect()
   const dist=Math.abs(e.clientX-(r.left+r.width/2))
   ch.style.setProperty('--w',Math.max(0,1-dist/56).toFixed(3))
  })
 })
 link.addEventListener('pointerleave',()=>{
  link.querySelectorAll('.wave-ch').forEach(ch=>ch.style.setProperty('--w','0'))
 })
})

let slide=0,prevSlide=-1
function setMenu(open){
 header.classList.toggle('open',open)
 menu.setAttribute('aria-expanded',open)
}
menu.onclick=()=>setMenu(!header.classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))setMenu(false)})
function shot(n){
 const next=(n+photos.length)%photos.length
 if(next!==slide&&prevSlide>=0){
  photos.forEach(el=>el.classList.remove('leaving'))
  photos[slide].classList.add('leaving')
  setTimeout(()=>photos.forEach(el=>el.classList.remove('leaving')),1050)
 }
 prevSlide=slide;slide=next
 opening.classList.toggle('second',slide===1)
 photos.forEach((el,i)=>{el.inert=i!==slide;el.classList.toggle('current',i===slide)})
 $('#counter').textContent=(slide+1)+' / 2'
 $('#photo-name').textContent=slideLabel(slide)
}
$('#forward').onclick=()=>shot(slide+1)
$('#back').onclick=()=>shot(slide-1)
function swipe(el,fn,allowed=()=>true){
 let start
 el.addEventListener('pointerdown',e=>{if(e.isPrimary&&allowed())start=[e.clientX,e.clientY]})
 el.addEventListener('pointercancel',()=>start=null)
 el.addEventListener('pointerup',e=>{
  if(!start||!e.isPrimary)return
  const dx=start[0]-e.clientX,dy=start[1]-e.clientY
  start=null
  if(Math.abs(dx)<Math.max(32,1.4*Math.abs(dy)))return
  const cancel=event=>{event.preventDefault();event.stopImmediatePropagation()}
  el.addEventListener('click',cancel,{capture:true,once:true})
  setTimeout(()=>el.removeEventListener('click',cancel,true),420)
  fn(Math.sign(dx))
 })
}
swipe($('.land'),d=>shot(slide+d))

// Buttery spring-lerped mouse depth parallax & hover scale on Hero stage (zero edge jump)
const land=$('.land')
if(land){
 let hx=0,hy=0,hs=1.015,thx=0,thy=0,ths=1.015,hRaf=0
 function tickHero(){
  hRaf=0
  hx+=(thx-hx)*.075;hy+=(thy-hy)*.075;hs+=(ths-hs)*.065
  land.style.setProperty('--hx',hx.toFixed(2)+'px')
  land.style.setProperty('--hy',hy.toFixed(2)+'px')
  land.style.setProperty('--hs',hs.toFixed(4))
  if(Math.abs(thx-hx)>.04||Math.abs(thy-hy)>.04||Math.abs(ths-hs)>.0003)hRaf=requestAnimationFrame(tickHero)
 }
 const kickHero=()=>{if(!hRaf)hRaf=requestAnimationFrame(tickHero)}
 land.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||quiet.matches)return
  const r=land.getBoundingClientRect()
  const nx=((e.clientX-r.left)/r.width-.5)*2
  const ny=((e.clientY-r.top)/r.height-.5)*2
  thx=-nx*7;thy=-ny*4.5;ths=1.042
  kickHero()
 })
 land.addEventListener('pointerleave',()=>{
  thx=0;thy=0;ths=1.015
  kickHero()
 })
}

const panelMeta=[
 {dim:'180 × 290 mm',titleZh:'01 正面 · 货架第一眼的识别层级',titleEn:'01 Front · Instant shelf hierarchy',zh:'品名下方依次是尺寸、总片数和分项数量。底部三枚图标分别说明除臭、导流吸收和 pH 指示。',en:'Size, total count and the split sit under the product name. Three symbols cover odour control, absorption and the pH indicator.'},
 {dim:'140 × 290 mm',titleZh:'02 规格面 · 细线分栏的说明秩序',titleEn:'02 Specs · Ruled technical clarity',zh:'材质、保存期限和注意事项移到侧面，用细线分栏，让留给正面的空间更充裕。',en:'Material, shelf life and precautions move to a side panel. Fine rules separate the rows without taking space from the front.'},
 {dim:'180 × 290 mm',titleZh:'03 背面 · 三层功能的可视化展开',titleEn:'03 Back · Visualising all three layers',zh:'三层结构图放在背面。压纹、局部放大和淡蓝色的指示区域，依次对应下方的三段说明。',en:'On the back, the embossed surface, enlarged detail and pale blue indicator follow the order of the three captions below.'},
 {dim:'140 × 290 mm',titleZh:'04 pH 色标面 · 独立对照的日常查阅',titleEn:'04 pH key · Dedicated colour reference',zh:'pH 监测垫的颜色对照表单独占一面。将颜色、文字和对应区间并排，方便日常观察时对照。',en:'A side of its own gives the pH key room. The colours sit next to their names and ranges for quick reference.'}
]
const panels=$$('.panel'),tabs=$$('.tabs button'),paper=$('.paper'),note=$('#panel-note'),panelTitle=$('#panel-title'),panelDim=$('#panel-dim'),panelCounter=$('#panel-counter')
let active=0
function press(el,on){el.setAttribute('aria-pressed',String(on))}
function enter(el,delay=0,y=16,duration=660){
 if(!quiet.matches)el.animate([{opacity:0,transform:'translateY('+y+'px)'},{opacity:1,transform:'translateY(0)'}],{duration,delay,fill:'backwards',easing:'cubic-bezier(.2,.68,.15,1)'})
}
function enterMask(el,delay=0){
 if(!quiet.matches)el.animate([{opacity:0,transform:'translateY(112%) rotate(2.4deg)'},{opacity:1,transform:'translateY(0) rotate(0deg)'}],{duration:780,delay,fill:'backwards',easing:'cubic-bezier(.16,.84,.24,1)'})
}
function choose(i,move=true){
 active=(i+4)%4
 const m=panelMeta[active]
 panels.forEach((el,j)=>{el.classList.toggle('selected',j===active);press(el,j===active);press(tabs[j],j===active)})
 if(panelTitle)panelTitle.textContent=t(m.titleZh,m.titleEn)
 if(panelDim)panelDim.textContent=m.dim
 if(panelCounter)panelCounter.textContent='0'+(active+1)+' / 04'
 note.textContent=t(m.zh,m.en)
 if(move){
  enterMask(note,0)
  if(panelTitle)enter(panelTitle,0,8,420)
 }
}
tabs.forEach((b,i)=>{
 b.onclick=()=>choose(i)
 panels[i].onclick=()=>choose(i)
 b.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault();choose((i+(e.key==='ArrowRight'?1:3))%4);tabs[active].focus()
 }
})
const prevPanel=$('#prevPanel'),nextPanel=$('#nextPanel')
if(prevPanel)prevPanel.onclick=()=>choose(active-1)
if(nextPanel)nextPanel.onclick=()=>choose(active+1)
swipe($('.fold-space'),d=>choose(active+d))

// 30-Pad Monthly Matrix hover highlight (25 plain daily vs 5 monogrammed pH)
const packMatrix=$('.pack-matrix')
if(packMatrix){
 $$('.matrix-row').forEach(btn=>{
  btn.addEventListener('pointerenter',()=>{packMatrix.dataset.hl=btn.dataset.hl})
  btn.addEventListener('pointerleave',()=>{delete packMatrix.dataset.hl})
  btn.addEventListener('click',()=>{
   packMatrix.dataset.hl=packMatrix.dataset.hl===btn.dataset.hl?'':btn.dataset.hl
   if(!packMatrix.dataset.hl)delete packMatrix.dataset.hl
  })
 })
}

// Layers magnifying lens (smooth RAF spring glide — zero jump on mouse enter/leave) + accordion
const diagram=$('.diagram'),layerKeys=$$('.layer-index button')
const layerAnchors=[[46,16],[90,40],[45,61]]
let layer=0,lx=46,ly=16,tlx=46,tly=16,lensRaf=0,lensPeeking=false
function applyLens(x,y){
 diagram.style.setProperty('--left',x.toFixed(2)+'%')
 diagram.style.setProperty('--top',y.toFixed(2)+'%')
 diagram.style.setProperty('--lx',(50-1350*(155+14.69*x)/1792).toFixed(2)+'%')
 diagram.style.setProperty('--ly',(50-1350*(887+13.62*y)/1792).toFixed(2)+'%')
}
function tickLens(){
 lensRaf=0
 const k=quiet.matches?1:(lensPeeking?.18:.09)
 lx+=(tlx-lx)*k;ly+=(tly-ly)*k
 applyLens(lx,ly)
 if(!quiet.matches&&(Math.abs(tlx-lx)>.03||Math.abs(tly-ly)>.03))lensRaf=requestAnimationFrame(tickLens)
}
const kickLens=()=>{if(!lensRaf)lensRaf=requestAnimationFrame(tickLens)}
function restoreLens(){
 lensPeeking=false
 diagram.classList.toggle('rest',layer<0)
 ;[tlx,tly]=layerAnchors[Math.max(0,layer)]
 kickLens()
}
const surface=$('.diagram-stage')
surface.onpointermove=e=>{
 if(e.pointerType!=='mouse'||quiet.matches)return
 const r=surface.getBoundingClientRect()
 lensPeeking=true
 diagram.classList.remove('rest')
 tlx=clamp((e.clientX-r.left)/r.width)*100
 tly=clamp((e.clientY-r.top)/r.height)*100
 kickLens()
}
surface.onpointerleave=restoreLens
applyLens(lx,ly)
let phSplash=()=>{}
function detail(i){
 layer=i===layer?-1:i
 layerKeys.forEach((el,j)=>el.setAttribute('aria-expanded',String(layer===j)))
 restoreLens()
 if(layer>=0)enter(layerKeys[i].nextElementSibling,0,8,450)
 if(layer===2)phSplash()
}
layerKeys.forEach((b,i)=>b.onclick=()=>detail(i))

// Interactive 2D Physics pH Droplet Lab with smooth color interpolation + breakpoint-resume auto-cycle
const phStates={
 acid:{val:5.4,rgb:[216,99,45],darkRgb:[234,122,69],chipZh:'酸性偏高',chipEn:'Acidic',zh:'呈橘红 / 琥珀色，建议增加日常饮水量。',en:'Amber-orange tone — encourage more daily water intake.'},
 ideal:{val:6.8,rgb:[154,179,36],darkRgb:[184,207,58],chipZh:'理想范围',chipEn:'Ideal',zh:'呈柔和黄绿色，维持日常饮水与观察即可。',en:'Soft yellow-green tone — healthy everyday balance.'},
 alk:{val:8.1,rgb:[46,125,107],darkRgb:[68,166,143],chipZh:'碱性偏高',chipEn:'Alkaline',zh:'呈蓝 / 深绿色，建议留意排尿与饮食情况。',en:'Deep teal-blue tone — keep an eye on urinary habits.'}
}
const phOrder=['acid','ideal','alk']
let phKey='ideal'
const phLab=$('.ph-lab'),phNote=$('#ph-lab-note'),phReadout=$('.ph-dish-readout'),phChip=$('#ph-status-chip'),phPlayBtn=$('#phPlayToggle'),phPills=$$('.ph-pills button')
let phDisplayVal=6.8,phTargetVal=6.8,phPaused=false
function updatePhCopy(animate=false){
 const st=phStates[phKey]
 if(phChip)phChip.textContent=t(st.chipZh,st.chipEn)
 if(phNote){
  phNote.textContent=t(st.zh,st.en)
  if(animate)enter(phNote,0,6,380)
 }
 if(phPlayBtn){
  phPlayBtn.setAttribute('aria-pressed',String(phPaused))
  phPlayBtn.setAttribute('aria-label',phPaused?t('继续自动切换','Resume auto cycle'):t('暂停自动切换','Pause auto cycle'))
 }
}
;(function initPhDish(){
 const cv=$('.ph-dish')
 if(!cv)return
 const ctx=cv.getContext('2d')
 const W=280,H=280,CX=140,CY=140,R=116
 const CYCLE_MS=5200
 const beads=[],drops=[],ripples=[]
 let curRgb=[154,179,36]
 // Seed 20 hydrated gel beads of varied sizes (translucent spheres + soft hexagons)
 for(let i=0;i<20;i++){
  const a=Math.random()*Math.PI*2,rad=12+Math.random()*62
  beads.push({
   x:CX+Math.cos(a)*rad,y:CY+10+Math.sin(a)*rad*.6,
   vx:(Math.random()-.5)*1.4,vy:(Math.random()-.5)*1.2,
   r:6.2+Math.random()*7.8,rot:Math.random()*Math.PI*2,vr:(Math.random()-.5)*.045,
   kind:i%5===0?'hex':'orb',tier:i%5===0?2:(i%4===0?1:0),phase:Math.random()*Math.PI*2
  })
 }
 function triggerDrop(impulse=1){
  // Spawn a fresh incoming liquid drop falling from top center into the pad dish
  drops.push({x:CX+(Math.random()-.5)*18,y:CY-R+12,vy:2.6,r:7.5,alive:true})
  ripples.push({x:CX,y:CY+8,r:8,maxR:R*.94,a:.72})
  beads.forEach((b,i)=>{
   b.vy-=2.8*impulse+Math.random()*4.2*impulse
   b.vx+=(Math.random()-.5)*4.6*impulse
   b.vr=(Math.random()-.5)*.14
   if(i%4===0)b.y=Math.min(b.y,CY+6)
  })
 }
 let visible=false,hovering=false,raf=0,elapsed=0,lastTs=0
 function setPh(k,resetTimer=true,animateText=true){
  phKey=k
  phTargetVal=phStates[k].val
  if(phLab)phLab.dataset.state=k
  phPills.forEach(b=>press(b,b.dataset.ph===k))
  if(resetTimer)elapsed=0
  updatePhCopy(animateText)
  triggerDrop(1)
  if(visible&&!raf){lastTs=performance.now();raf=requestAnimationFrame(draw)}
 }
 phSplash=()=>triggerDrop(.85)
 phPills.forEach(b=>b.onclick=()=>setPh(b.dataset.ph,true,true))
 if(phPlayBtn)phPlayBtn.onclick=()=>{
  phPaused=!phPaused
  updatePhCopy(false)
  if(visible&&!raf){lastTs=performance.now();raf=requestAnimationFrame(draw)}
 }
 if(phLab){
  phLab.addEventListener('pointerenter',()=>{hovering=true})
  phLab.addEventListener('pointerleave',()=>{hovering=false})
 }
 cv.addEventListener('pointermove',e=>{
  if(quiet.matches)return
  const r=cv.getBoundingClientRect()
  const mx=(e.clientX-r.left)/r.width*W,my=(e.clientY-r.top)/r.height*H
  for(const b of beads){
   const dx=b.x-mx,dy=b.y-my,d=Math.hypot(dx,dy)
   if(d<50&&d>1){
    const f=(50-d)/50*1.4
    b.vx+=dx/d*f;b.vy+=dy/d*f-.3
   }
  }
 })
 cv.addEventListener('click',()=>{
  const next=phOrder[(phOrder.indexOf(phKey)+1)%3]
  setPh(next,true,true)
 })
 function rgbStr(c,a=1){return `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`}
 function mixRgb(a,b,k){return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]}

 function draw(ts){
  raf=0
  if(!visible)return
  const now=ts||performance.now()
  const dt=Math.min(50,Math.max(0,now-(lastTs||now)))
  lastTs=now
  const isDark=document.documentElement.dataset.theme==='dark'
  const st=phStates[phKey]
  const targetRgb=isDark?st.darkRgb:st.rgb

  // Auto-cycle timer with breakpoint resume (pauses smoothly while hovering/stirring or manually paused)
  if(!quiet.matches&&!phPaused&&!hovering){
   elapsed+=dt
   if(elapsed>=CYCLE_MS){
    elapsed=0
    const next=phOrder[(phOrder.indexOf(phKey)+1)%3]
    setPh(next,false,true)
   }
  }

  // Smooth RGB pigment lerp + numeric readout roll
  const kCol=quiet.matches?1:.08,kVal=quiet.matches?1:.14
  curRgb=mixRgb(curRgb,targetRgb,kCol)
  phDisplayVal+=(phTargetVal-phDisplayVal)*kVal
  if(phReadout)phReadout.textContent=phDisplayVal.toFixed(1)

  ctx.clearRect(0,0,W,H)
  const prog=clamp(elapsed/CYCLE_MS)

  // Outer recessed bezel shadow
  ctx.save()
  ctx.beginPath();ctx.arc(CX,CY,R+3,0,Math.PI*2)
  ctx.fillStyle=isDark?'rgba(0,0,0,.38)':'rgba(62,50,40,.06)'
  ctx.fill()

  // Clipped dish interior
  ctx.beginPath();ctx.arc(CX,CY,R,0,Math.PI*2);ctx.clip()

  // Deep radial backlit liquid substrate
  const bg=ctx.createRadialGradient(CX,CY+22,10,CX,CY,R)
  bg.addColorStop(0,rgbStr(curRgb,isDark?.34:.28))
  bg.addColorStop(.62,isDark?'rgba(38,32,27,.92)':'rgba(248,245,238,.95)')
  bg.addColorStop(1,isDark?'rgba(24,20,17,.98)':'rgba(232,225,213,.98)')
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)

  // Subtle embossed honeycomb micro-pattern (echoing Doudou pad surface!)
  ctx.strokeStyle=isDark?'rgba(239,233,222,.055)':'rgba(62,50,40,.06)'
  ctx.lineWidth=1
  const hexR=13,dxH=hexR*1.5,dyH=hexR*Math.sqrt(3)
  for(let gx=CX-R-hexR,col=0;gx<CX+R+hexR;gx+=dxH,col++){
   for(let gy=CY-R-hexR;gy<CY+R+hexR;gy+=dyH){
    const oy=col%2?dyH*.5:0
    ctx.beginPath()
    for(let k=0;k<6;k++){
     const ang=k*Math.PI/3
     const hx=gx+Math.cos(ang)*(hexR-.8),hy=gy+oy+Math.sin(ang)*(hexR-.8)
     k?ctx.lineTo(hx,hy):ctx.moveTo(hx,hy)
    }
    ctx.closePath();ctx.stroke()
   }
  }

  // Incoming falling drops
  for(let i=drops.length-1;i>=0;i--){
   const d=drops[i]
   d.vy+=.36;d.y+=d.vy
   if(d.y>=CY+16){
    ripples.push({x:d.x,y:d.y,r:6,maxR:R*.86,a:.62})
    drops.splice(i,1);continue
   }
   ctx.save()
   ctx.translate(d.x,d.y)
   ctx.beginPath()
   ctx.moveTo(0,-d.r*1.55)
   ctx.bezierCurveTo(d.r,0,d.r,d.r,0,d.r)
   ctx.bezierCurveTo(-d.r,d.r,-d.r,0,0,-d.r*1.55)
   ctx.fillStyle=rgbStr(curRgb,.9)
   ctx.fill()
   ctx.restore()
  }

  // Expanding watercolor absorption ripples
  for(let i=ripples.length-1;i>=0;i--){
   const rp=ripples[i]
   rp.r+=(rp.maxR-rp.r)*.075+1.1
   rp.a*=.94
   if(rp.a<.02){ripples.splice(i,1);continue}
   ctx.beginPath();ctx.arc(rp.x,rp.y,rp.r,0,Math.PI*2)
   ctx.strokeStyle=rgbStr(curRgb,rp.a)
   ctx.lineWidth=1.8;ctx.stroke()
  }

  // Physics step: gentle buoyancy + low gravity + smooth circle collisions so beads stay subtly alive
  if(!quiet.matches){
   const tSec=now*.0015
   for(let i=0;i<beads.length;i++){
    const b=beads[i]
    b.vy+=.13+Math.sin(tSec+b.phase)*.022
    b.vx+=Math.cos(tSec*.8+b.phase)*.016
    b.vx*=.984;b.vy*=.984
    b.x+=b.vx;b.y+=b.vy;b.rot+=b.vr
    const dx=b.x-CX,dy=b.y-CY,d=Math.hypot(dx,dy),lim=R-b.r-7
    if(d>lim&&d>0){
     const nx=dx/d,ny=dy/d
     b.x=CX+nx*lim;b.y=CY+ny*lim
     const vn=b.vx*nx+b.vy*ny
     if(vn>0){b.vx-=1.35*vn*nx;b.vy-=1.35*vn*ny}
    }
   }
   for(let i=0;i<beads.length;i++){
    for(let j=i+1;j<beads.length;j++){
     const a=beads[i],b=beads[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),minD=a.r+b.r+1.6
     if(d<minD&&d>.01){
      const nx=dx/d,ny=dy/d,ov=(minD-d)*.5
      a.x-=nx*ov;a.y-=ny*ov;b.x+=nx*ov;b.y+=ny*ov
      const dvx=b.vx-a.vx,dvy=b.vy-a.vy,vn=dvx*nx+dvy*ny
      if(vn<0){
       const imp=-.64*vn
       a.vx-=imp*nx;a.vy-=imp*ny;b.vx+=imp*nx;b.vy+=imp*ny
      }
     }
    }
   }
  }

  // Draw shaded glass-like hydrogel beads & embossed hexes
  for(const b of beads){
   ctx.save()
   // Soft drop shadow onto dish floor
   ctx.beginPath();ctx.arc(b.x+1.5,b.y+3,b.r*.92,0,Math.PI*2)
   ctx.fillStyle=isDark?'rgba(0,0,0,.32)':'rgba(62,50,40,.11)'
   ctx.fill()

   ctx.translate(b.x,b.y)
   const baseC=b.tier===0?curRgb:(b.tier===1?mixRgb(curRgb,isDark?[239,233,222]:[255,252,246],.48):(isDark?[228,220,208]:[252,249,243]))
   const hiC=mixRgb(baseC,[255,255,255],.62)
   const loC=mixRgb(baseC,isDark?[16,13,11]:[62,50,40],.26)
   const g=ctx.createRadialGradient(-b.r*.32,-b.r*.34,b.r*.1,0,0,b.r*1.12)
   g.addColorStop(0,rgbStr(hiC,.95))
   g.addColorStop(.52,rgbStr(baseC,.88))
   g.addColorStop(1,rgbStr(loC,.9))

   if(b.kind==='hex'){
    ctx.rotate(b.rot)
    ctx.beginPath()
    for(let k=0;k<6;k++){
     const ang=k*Math.PI/3
     const hx=Math.cos(ang)*b.r,hy=Math.sin(ang)*b.r
     k?ctx.lineTo(hx,hy):ctx.moveTo(hx,hy)
    }
    ctx.closePath();ctx.fillStyle=g;ctx.fill()
    ctx.strokeStyle=rgbStr(hiC,.42);ctx.lineWidth=.8;ctx.stroke()
   }else{
    ctx.beginPath();ctx.arc(0,0,b.r,0,Math.PI*2);ctx.fillStyle=g;ctx.fill()
    // Crisp glass specular crescent
    ctx.beginPath();ctx.arc(-b.r*.3,-b.r*.32,b.r*.26,0,Math.PI*2)
    ctx.fillStyle='rgba(255,255,255,.55)';ctx.fill()
   }
   ctx.restore()
  }

  // Subtle curved top-left glass meniscus sheen
  const sheen=ctx.createLinearGradient(CX-R,CY-R,CX+R*.35,CY+R*.35)
  sheen.addColorStop(0,isDark?'rgba(255,255,255,.11)':'rgba(255,255,255,.42)')
  sheen.addColorStop(.38,'rgba(255,255,255,0)')
  ctx.fillStyle=sheen;ctx.fillRect(0,0,W,H)
  ctx.restore()

  // Precision 60-tick dial perimeter
  ctx.beginPath();ctx.arc(CX,CY,R,0,Math.PI*2)
  ctx.strokeStyle=isDark?'rgba(239,233,222,.16)':'rgba(62,50,40,.16)'
  ctx.lineWidth=1.2;ctx.stroke()
  for(let k=0;k<60;k++){
   const ang=k*Math.PI/30-Math.PI/2,major=k%5===0
   const inner=R-(major?8.5:4)
   ctx.beginPath()
   ctx.moveTo(CX+Math.cos(ang)*inner,CY+Math.sin(ang)*inner)
   ctx.lineTo(CX+Math.cos(ang)*(R-1),CY+Math.sin(ang)*(R-1))
   ctx.strokeStyle=isDark?(major?'rgba(239,233,222,.34)':'rgba(239,233,222,.14)'):(major?'rgba(62,50,40,.32)':'rgba(62,50,40,.13)')
   ctx.lineWidth=major?1.4:.85;ctx.stroke()
  }

  // Sweeping auto-cycle progress arc + leading luminous dot
  if(!quiet.matches){
   const startA=-Math.PI/2,endA=startA+prog*Math.PI*2
   ctx.beginPath();ctx.arc(CX,CY,R+3.5,startA,endA)
   ctx.strokeStyle=rgbStr(curRgb,.92)
   ctx.lineWidth=2.6;ctx.lineCap='round';ctx.stroke()
   const tipX=CX+Math.cos(endA)*(R+3.5),tipY=CY+Math.sin(endA)*(R+3.5)
   ctx.beginPath();ctx.arc(tipX,tipY,4,0,Math.PI*2)
   ctx.fillStyle=rgbStr(curRgb,1);ctx.fill()
   ctx.beginPath();ctx.arc(tipX,tipY,1.6,0,Math.PI*2)
   ctx.fillStyle='#ffffff';ctx.fill()
  }

  if(!quiet.matches)raf=requestAnimationFrame(draw)
 }
 new IntersectionObserver(([e])=>{
  visible=e.isIntersecting
  if(visible&&!raf){lastTs=performance.now();raf=requestAnimationFrame(draw)}
 }).observe(cv)
})()

// Video chapters with safe metadata-ready seek
const video=$('video'),play=$('.play'),chapters=$$('.chapters button')
let pendingSeek=null
function seekChapter(sec){
 if(pendingSeek){video.removeEventListener('loadedmetadata',pendingSeek);pendingSeek=null}
 const go=()=>{try{video.currentTime=sec}catch{}video.play().catch(()=>video.focus())}
 if(video.readyState>=1)go()
 else{pendingSeek=()=>{pendingSeek=null;go()};video.addEventListener('loadedmetadata',pendingSeek,{once:true});video.load()}
}
play.onclick=()=>video.play().catch(()=>video.focus())
video.onplaying=()=>play.hidden=true
video.onended=()=>play.hidden=false
video.ontimeupdate=()=>{
 const pos=lastIndex(chapters,b=>Number(b.dataset.time)<=video.currentTime+.04)
 chapters.forEach((b,i)=>i===pos?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))
}
chapters.forEach(b=>b.onclick=()=>seekChapter(Number(b.dataset.time)))
video.ontimeupdate()
new IntersectionObserver(([e])=>{if(!e.isIntersecting)video.pause()}).observe(video)

document.addEventListener('keydown',e=>{
 if(e.key==='Escape')setMenu(false)
 if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return
 const move=e.key==='ArrowLeft'?-1:1
 if(scrollY<innerHeight*.4&&!e.target.closest('video,.tabs'))shot(slide+move)
})

function applyLang(persist=false){
 lang.textContent=eng?'中文':'EN'
 lang.setAttribute('aria-label',t('Switch to English','切换中文'))
 document.documentElement.lang=eng?'en':'zh-CN'
 document.title=t('Doudou 逗宠 · 宠物尿垫包装设计 — 陈晓奕','Doudou · Pet Pad Packaging Design — Xiaoyi Chen')
 $$('[data-en]').forEach(el=>{el.dataset.zh??=el.textContent;el.textContent=t(el.dataset.zh,el.dataset.en)})
 $$('[data-aria-en]').forEach(el=>{el.dataset.ariaZh??=el.getAttribute('aria-label')||'';el.setAttribute('aria-label',t(el.dataset.ariaZh,el.dataset.ariaEn))})
 buildWaveLinks()
 updateThemeLabel()
 updatePhCopy()
 if(persist)storeSet('language',eng?'en':'zh')
 shot(slide);choose(active,false);schedule()
}
lang.onclick=()=>{eng=!eng;applyLang(true)}
addEventListener('storage',e=>{
 if(e.key==='theme'&&(e.newValue==='dark'||e.newValue==='light'))applyTheme(e.newValue,false)
 if(e.key==='language'&&(e.newValue==='en'||e.newValue==='zh')){eng=e.newValue==='en';applyLang(false)}
})

// Sunlit ambient particle breeze + 3D mouse-reactive tilt on dual floating bags
const opening=$('#opening'),count=$('.count-scene'),bagFront=$('.bag-front'),bagBack=$('.bag-back'),numbers=$$('.count'),cinema=$('.cinema'),filmSec=$('#film')

;(function initPackageFX(){
 const cv=$('.dust-canvas')
 if(!cv||!count)return
 const ctx=cv.getContext('2d')
 let cw=0,ch=0,vis=false,raf=0
 let tx=0,ty=0,cx=0,cy=0,mvx=0,mvy=0,pmx=0,pmy=0
 const pts=Array.from({length:34},(_,i)=>({
  x:Math.random(),y:Math.random(),r:1.2+Math.random()*2.5,
  vx:(Math.random()-.5)*.00022,vy:-.00012-Math.random()*.00025,
  a:.16+Math.random()*.32,ph:i%9===0?1:(i%11===0?2:(i%13===0?3:0)),
  ox:0,oy:0
 }))
 function resize(){
  const dpr=Math.min(devicePixelRatio||1,2)
  cw=count.clientWidth;ch=count.clientHeight
  cv.width=Math.max(1,Math.round(cw*dpr));cv.height=Math.max(1,Math.round(ch*dpr))
  ctx.setTransform(dpr,0,0,dpr,0,0)
 }
 resize();addEventListener('resize',resize)
 count.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||quiet.matches)return
  const r=count.getBoundingClientRect()
  const nx=((e.clientX-r.left)/r.width-.5)*2
  const ny=((e.clientY-r.top)/r.height-.5)*2
  tx=nx;ty=ny
  mvx=Math.max(-12,Math.min(12,(e.clientX-pmx)*.25))
  mvy=Math.max(-12,Math.min(12,(e.clientY-pmy)*.25))
  pmx=e.clientX;pmy=e.clientY
 })
 count.addEventListener('pointerleave',()=>{tx=0;ty=0;mvx=0;mvy=0})
 function tick(){
  raf=0
  if(!vis)return
  // Smooth spring lerp for 3D mouse tilt on dual bags
  cx+=(tx-cx)*.09;cy+=(ty-cy)*.09
  mvx*=.9;mvy*=.9
  if(!quiet.matches&&!mq.matches){
   if(bagFront){
    bagFront.style.setProperty('--rx',(-cy*5.5).toFixed(2)+'deg')
    bagFront.style.setProperty('--ry',(cx*7.5).toFixed(2)+'deg')
    bagFront.style.setProperty('--mx',(cx*-8).toFixed(1)+'px')
   }
   if(bagBack){
    bagBack.style.setProperty('--rx',(-cy*4.2).toFixed(2)+'deg')
    bagBack.style.setProperty('--ry',(cx*6.2).toFixed(2)+'deg')
    bagBack.style.setProperty('--mx',(cx*6).toFixed(1)+'px')
   }
  }
  const isDark=document.documentElement.dataset.theme==='dark'
  ctx.clearRect(0,0,cw,ch)
  for(const p of pts){
   if(!quiet.matches){
    p.x=(p.x+p.vx+mvx*.00008+1)%1
    p.y=(p.y+p.vy+mvy*.00008+1)%1
   }
   const px=p.x*cw,py=p.y*ch
   ctx.beginPath();ctx.arc(px,py,p.r,0,Math.PI*2)
   if(p.ph===1)ctx.fillStyle=isDark?'rgba(234,122,69,.38)':'rgba(216,99,45,.28)'
   else if(p.ph===2)ctx.fillStyle=isDark?'rgba(184,207,58,.36)':'rgba(154,179,36,.28)'
   else if(p.ph===3)ctx.fillStyle=isDark?'rgba(68,166,143,.36)':'rgba(46,125,107,.28)'
   else ctx.fillStyle=isDark?`rgba(244,226,202,${p.a})`:`rgba(255,250,238,${p.a+.22})`
   ctx.fill()
  }
  if(!quiet.matches)raf=requestAnimationFrame(tick)
 }
 new IntersectionObserver(([e])=>{
  vis=e.isIntersecting
  if(vis&&!raf)raf=requestAnimationFrame(tick)
 }).observe(count)
})()

// Animated rolling counters (25 & 5) on entry (Loopsii Counter spirit)
const countNums=$$('[data-count]')
let counted=false
new IntersectionObserver(entries=>{
 if(counted||quiet.matches)return
 if(entries.some(e=>e.isIntersecting)){
  counted=true
  countNums.forEach((el,idx)=>{
   const target=Number(el.dataset.count),t0=performance.now()+idx*140,dur=900
   const step=now=>{
    const p=clamp((now-t0)/dur)
    const val=Math.round((1-Math.pow(1-p,3))*target)
    el.textContent=String(val)
    if(p<1)requestAnimationFrame(step)
   }
   requestAnimationFrame(step)
  })
 }
},{threshold:.35}).observe(count)

// Generative Dithered Pixel-Mosaic Wave in Footer (Loopsii Outro spirit!)
;(function initFooterMosaic(){
 const cv=$('.mosaic-canvas'),ft=$('footer')
 if(!cv||!ft)return
 const ctx=cv.getContext('2d')
 let cw=0,ch=0,cols=0,rows=0,cell=14,seeds=[],vis=false,raf=0,mx=-999,my=-999,reveal=0
 function rebuild(){
  const dpr=Math.min(devicePixelRatio||1,2)
  cw=cv.clientWidth;ch=cv.clientHeight
  cv.width=Math.max(1,Math.round(cw*dpr));cv.height=Math.max(1,Math.round(ch*dpr))
  ctx.setTransform(dpr,0,0,dpr,0,0)
  cell=cw<690?12:15
  cols=Math.ceil(cw/cell);rows=Math.ceil(ch/cell)
  seeds=new Float32Array(cols*rows)
  for(let i=0;i<seeds.length;i++)seeds[i]=Math.random()
 }
 rebuild();addEventListener('resize',rebuild)
 ft.addEventListener('pointermove',e=>{
  const r=cv.getBoundingClientRect()
  mx=e.clientX-r.left;my=e.clientY-r.top
  if(vis&&!raf)raf=requestAnimationFrame(draw)
 })
 ft.addEventListener('pointerleave',()=>{mx=-999;my=-999})
 function draw(now){
  raf=0
  if(!vis)return
  const isDark=document.documentElement.dataset.theme==='dark'
  const r=ft.getBoundingClientRect()
  const targetRev=quiet.matches?1:clamp((innerHeight-r.top)/(innerHeight*.42))
  reveal+=(targetRev-reveal)*.12
  ctx.clearRect(0,0,cw,ch)
  const tSec=(now||0)*.0014
  for(let y=0;y<rows;y++){
   const ny=1-y/Math.max(1,rows-1) // 1 at top border, 0 deeper into footer
   for(let x=0;x<cols;x++){
    const sd=seeds[y*cols+x]
    const px=x*cell,py=y*cell
    const dist=Math.hypot(px+cell*.5-mx,py+cell*.5-my)
    const wave=dist<130?(1-dist/130):0
    const shimmer=Math.sin(tSec+x*.28+y*.42)*.06
    const density=(ny*.82+shimmer+wave*.42)*reveal
    if(sd>density)continue
    const sz=Math.max(2,cell-(wave>0?2:3))
    const pad=(cell-sz)*.5
    if(wave>.22||sd<.055){
     const pick=Math.floor(sd*1000)%3
     ctx.fillStyle=pick===0?(isDark?'rgba(234,122,69,.72)':'rgba(216,99,45,.58)'):(pick===1?(isDark?'rgba(184,207,58,.68)':'rgba(154,179,36,.58)'):(isDark?'rgba(68,166,143,.72)':'rgba(46,125,107,.58)'))
    }else{
     ctx.fillStyle=isDark?`rgba(28,24,21,${(.32+ny*.56).toFixed(2)})`:`rgba(248,246,239,${(.38+ny*.58).toFixed(2)})`
    }
    ctx.fillRect(px+pad,py+pad,sz,sz)
   }
  }
  if(!quiet.matches)raf=requestAnimationFrame(draw)
 }
 new IntersectionObserver(([e])=>{
  vis=e.isIntersecting
  if(vis&&!raf)raf=requestAnimationFrame(draw)
 },{rootMargin:'80px 0px'}).observe(ft)
})()

// Scroll choreography: pill nav morph, dark film nav inversion, scroll progress, 3D folds, dual bags counter-parallax
let frame=0,lastY=0,holdY=0
function folds(r,h,still){
 const travel=still?1:ease((h-r.top)/(h*.31+r.height*.48))
 const amp=1-travel
 if(amp===0&&paper.dataset.flat==='yes')return
 paper.dataset.flat=amp===0?'yes':'no'
 let x=0,z=0,offset=0
 const widths=[.28125,.21875,.28125,.21875],angles=[-27,70,-60,56],coords=[]
 for(let i=0;i<4;i++){
  const a=angles[i]*amp,rad=a*Math.PI/180,w=r.width*widths[i]
  coords.push([x-offset,z,a]);offset+=w
  x+=Math.cos(rad)*w;z-=Math.sin(rad)*w
 }
 paper.style.setProperty('--dx',(r.width-x)/2+'px')
 panels.forEach((el,i)=>{
  const [dx,dz,a]=coords[i]
  el.style.transform='translate3d('+dx+'px,0,'+dz+'px) rotateY('+a+'deg)'
  el.style.setProperty('--shade',Math.abs(a)/360)
 })
}
function render(){
 frame=0
 const y=window.scrollY,h=innerHeight,still=quiet.matches
 const maxScroll=Math.max(1,document.documentElement.scrollHeight-h)
 header.style.setProperty('--progress',clamp(y/maxScroll).toFixed(4))
 const first=opening.getBoundingClientRect(),r=count.parentNode.getBoundingClientRect(),c=count.getBoundingClientRect(),s=paper.getBoundingClientRect(),v=cinema.getBoundingClientRect(),f=filmSec.getBoundingClientRect()
 if((y-lastY)*(lastY-holdY)<0)holdY=lastY
 if(Math.abs(y-holdY)>22||y<h*.5)header.classList.toggle('away',!still&&innerWidth<=900&&y>h*.62&&y>lastY)
 lastY=y
 header.classList.toggle('compact',y>48)
 header.classList.toggle('on-film',f.top<=44&&f.bottom>=44)
 if(first.bottom>0){
  const q=still?0:clamp(y/first.height)
  opening.style.setProperty('--zoom',1+q*.09)
  opening.style.setProperty('--sun',q*-68+'px')
  opening.style.setProperty('--lead',q*first.height*.24+'px')
 }
 if(r.top<h&&r.bottom>0){
  const p=still ? .5 : clamp((h*.7-r.top)/(h*.7+Math.max(0,r.height-c.height)))
  const phase=(.5-ease(p))*(mq.matches ? .45 : 1)
  count.style.setProperty('--light',(-phase*21)+'vw')
  if(bagFront){
   bagFront.style.setProperty('--tilt',(-2.4+phase*-6.2)+'deg')
   bagFront.style.setProperty('--rise',(3.5+phase*9.5)+'%')
  }
  if(bagBack){
   bagBack.style.setProperty('--tilt',(2.2+phase*5.6)+'deg')
   bagBack.style.setProperty('--rise',(-4.2-phase*8.8)+'%')
  }
  numbers.forEach((n,i)=>n.style.setProperty('--count-shift',(i?1:-1)*phase*44+'%'))
 }
 if(s.top<h&&s.bottom>0)folds(s,h,still)
 if(v.top<h&&v.bottom>0){
  const p=still?0:1-ease((h-v.top)/(h*.76))
  cinema.style.transform='scale('+(1-.075*p)+')'
 }
}
function schedule(){if(!frame)frame=requestAnimationFrame(render)}
addEventListener('scroll',schedule,{passive:true})
addEventListener('resize',()=>{setMenu(false);schedule()})
quiet.addEventListener('change',schedule)

// Masked heading reveals + staggered element reveals
$$('[data-mask-reveal]').forEach(h2=>{
 const kids=Array.from(h2.childNodes)
 const wrap=document.createElement('span')
 wrap.className='mask-line'
 const inner=document.createElement('span')
 inner.className='mask-inner'
 if(h2.hasAttribute('data-en')){
  inner.setAttribute('data-en',h2.getAttribute('data-en'))
  h2.removeAttribute('data-en')
 }
 kids.forEach(k=>inner.append(k))
 wrap.append(inner)
 h2.append(wrap)
})
const io=new IntersectionObserver(rows=>{
 let delay=0
 for(let row of rows)if(row.isIntersecting){
  if(row.target.hasAttribute('data-mask-reveal')){
   const inner=row.target.querySelector('.mask-inner')
   if(inner)enterMask(inner,delay)
  }else{
   enter(row.target,delay,22,820)
  }
  delay=Math.min(230,delay+72)
  io.unobserve(row.target)
 }
},{rootMargin:'0px 0px -4% 0px'})
$$('[data-mask-reveal],[data-reveal],figure,.pets,.film-head,.diagram,.chapters button,.next').forEach(el=>io.observe(el))
if(!quiet.matches){
 $('.land').animate([{opacity:.45,transform:'scale(.975)'},{opacity:1,transform:'scale(1)'}],{duration:1150,easing:'cubic-bezier(.16,.75,.21,1)'})
 $$('.sign,h1,.lead p,.ph-beads,.edition,.dive').forEach((e,i)=>enter(e,80+i*65,18,860))
}

// Portfolio purple gyro cursor (exact match to main site & editorial edition)
(function initGyroCursor(){
 const root=$('.gyro-cursor'),point=$('.gyro-cursor__point'),head=$('.gyro-cursor__head'),ripples=$('.gyro-cursor__ripples')
 if(!root||!point||!head||!ripples)return
 const doc=document.documentElement
 const fine=matchMedia('(any-hover: hover) and (any-pointer: fine)')
 const nativeSel='input, textarea, select, video, [contenteditable], [data-cursor=native]'
 const hoverSel='a, button, [role=button], [role=link], summary, .ph-dish'
 const wrapDeg=(a,b)=>a+((b-a+540)%360+360)%360-180
 const anims=new Set()
 let raf=0,idleTimer,visible=false,pressed=false,hovering=false,dialogOpen=false
 let px=0,py=0,lastMove=0,lastTick=0,angle=0,targetAngle=0,vel=0,stretch=0,speed=0
 const kick=()=>{if(!raf&&visible&&!document.hidden)raf=requestAnimationFrame(step)}
 const hide=()=>{
  visible=false;pressed=false;hovering=false;lastMove=0
  root.dataset.visible='false';root.dataset.pressed='false';root.dataset.hover='false';root.dataset.angle='0'
  head.style.transform='none'
  doc.removeAttribute('data-gyroscope-cursor')
  cancelAnimationFrame(raf);raf=0;clearTimeout(idleTimer)
  anims.forEach(a=>a.cancel());anims.clear();ripples.replaceChildren()
  angle=0;targetAngle=0;vel=0;stretch=0;speed=0
 }
 function step(now){
  raf=0
  if(!visible)return
  const dt=Math.min((now-lastTick)/1e3||1/60,1/30)
  lastTick=now
  if(quiet.matches){angle=0;vel=0;stretch=0}
  else{
   const diff=targetAngle-angle
   vel+=(diff*260-vel*22)*dt;angle+=vel*dt
   const targetStretch=now-lastMove<70?Math.min(speed/2,1)*.28:0
   stretch+=(targetStretch-stretch)*(1-Math.exp(-dt*18))
  }
  const sc=quiet.matches?1:(hovering?1.12:1)*(pressed?.88:1)
  point.style.transform='translate3d('+px+'px,'+py+'px,0)'
  head.style.transform='rotate('+angle+'deg) rotate(45deg) scale('+(1+stretch)*sc+','+(sc/Math.sqrt(1+stretch))+') rotate(-45deg)'
  root.dataset.angle=String(Math.round(angle))
  root.dataset.hover=String(hovering)
  root.dataset.pressed=String(pressed)
  if(!quiet.matches&&(Math.abs(targetAngle-angle)>.03||Math.abs(vel)>.1||stretch>.001))kick()
 }
 const onMove=e=>{
  const el=e.target instanceof Element?e.target:null
  if(e.pointerType!=='mouse'||!fine.matches||dialogOpen||document.hidden||el?.closest('dialog[open], '+nativeSel)){hide();return}
  if(!(e.buttons&1))pressed=false
  const now=performance.now(),dx=e.clientX-px,dy=e.clientY-py
  if(visible&&lastMove&&Math.hypot(dx,dy)>.5&&!quiet.matches){
   targetAngle=wrapDeg(angle,Math.atan2(dy,dx)*180/Math.PI+135)
   speed=Math.hypot(dx,dy)/Math.max(now-lastMove,8)
  }
  px=e.clientX;py=e.clientY;lastMove=now
  hovering=!!el?.closest(hoverSel)
  if(!visible){lastTick=now;point.style.transform='translate3d('+px+'px,'+py+'px,0)'}
  visible=true;root.dataset.visible='true';doc.setAttribute('data-gyroscope-cursor','')
  clearTimeout(idleTimer)
  if(!quiet.matches)idleTimer=setTimeout(()=>{targetAngle=wrapDeg(angle,0);kick()},450)
  kick()
 }
 const onDown=e=>{
  onMove(e)
  if(!visible||e.button!==0)return
  pressed=true;kick()
  if(quiet.matches)return
  const r=document.createElement('span')
  r.className='gyro-cursor__ripple';r.style.left=px+'px';r.style.top=py+'px'
  ripples.append(r)
  const a=r.animate([{transform:'translate(-50%,-50%) scale(.3)',opacity:.55},{transform:'translate(-50%,-50%) scale(1.7)',opacity:0}],{duration:430,easing:'cubic-bezier(.2,.7,.2,1)'})
  anims.add(a);a.finished.catch(()=>{}).then(()=>{anims.delete(a);r.remove()})
 }
 const onUp=()=>{pressed=false;kick()}
 const obs=new MutationObserver(()=>{dialogOpen=!!document.querySelector('dialog[open]');if(dialogOpen&&visible)hide()})
 dialogOpen=!!document.querySelector('dialog[open]')
 obs.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']})
 document.addEventListener('pointermove',onMove,{passive:true})
 document.addEventListener('pointerdown',onDown,{passive:true})
 document.addEventListener('pointerup',onUp,{passive:true})
 document.addEventListener('pointerout',e=>{if(!e.relatedTarget)hide()},{passive:true})
 document.addEventListener('pointercancel',hide,{passive:true})
 document.addEventListener('keydown',e=>{if(e.key==='Tab')hide()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()})
 addEventListener('blur',hide)
 addEventListener('resize',hide)
 fine.addEventListener('change',hide)
 quiet.addEventListener('change',hide)
})()

applyTheme(document.documentElement.dataset.theme==='dark'?'dark':'light',false)
applyLang(false)
render()
