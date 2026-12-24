const $ = s => document.querySelector(s)
const club = $('#club'), pocket = $('#pocket'), machine = $('#machine'), screenEl = $('#screen')
const body = document.body, audio = $('audio'), dialog = $('dialog')
const hiss=new Audio('assets/hiss.wav')
hiss.preload='auto'
hiss.volume=.62
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let state = 'club', muted = false
try { muted = localStorage.geminiMuted === 'true' } catch {}
function soundUI(){
  body.classList.toggle('muted',muted)
  $('#sound').setAttribute('aria-pressed',String(!muted))
  audio.muted = hiss.muted = muted
  if(muted)keySound.silence()
  $('#mobileAudio').setAttribute('aria-pressed',String(!muted))
}
soundUI()
$('#sound').onclick = () => {
  muted = !muted
  soundUI()
  if(!muted){keySound.prime();keySound.click("sound")}
  try { localStorage.geminiMuted = muted } catch {}
}
function meow(){
  if (muted) return
  audio.volume = .53
  audio.currentTime = 0
  audio.play().catch(()=>{})
}
const tween = (node,frames,duration,delay=0,easing='ease-in-out') =>
  node.animate(frames,{duration:reduced.matches?1:duration,delay:reduced.matches?0:delay,easing,fill:'both'})
const pose = (...frames) => frames.map(transform=>({transform}))
function burst(node,x,y,count,hearts=false){
  if(reduced.matches) return
  for(let n=0;n<count;n++){
    const p=document.createElement('i')
    const angle=Math.random()*Math.PI*2, radius=(.15+Math.random()*.45)*node.clientHeight
    const size=hearts?node.clientHeight*.08:6+Math.random()*15
    p.style.cssText='left:'+x+'px;top:'+y+'px;width:'+size+'px;height:'+size+'px'
    const color=['#ff659e','#fff','#ebff12','#94f8ff'][n%4]
    if(hearts){
      p.textContent='♥'
      p.style.cssText+=';font-size:'+size+'px;color:'+['#fff','#ff5688','#ffb3da'][n%3]+';text-shadow:0 2px #612675'
    } else p.style.background=color
    node.append(p)
    let dx=radius*Math.cos(angle), dy=radius*Math.sin(angle)
    if(hearts){dx=(n%2?1:-1)*(.3+Math.random()*.23)*node.clientWidth;dy=-Math.random()*node.clientHeight*.7}
    tween(p,[{transform:'scale(0)'},{opacity:1,offset:.45},{transform:'translate('+dx+'px,'+dy+'px) rotate(24deg)',opacity:0}],550+Math.random()*480,n*9,'ease-out').finished.then(()=>p.remove())
  }
}
for(const src of ['poses','play']){
  const preload=new Image()
  preload.src='assets/pixel/'+src+'.png'
}
async function enter(){
  if(state!=='club'||dialog.open)return
  state='entering'
  if(!muted)keySound.prime()
  meow()
  const r=$('#ring').getBoundingClientRect()
  const x=r.x+r.width/2,y=r.y+r.height/2
  club.style.setProperty('--cx',x+'px')
  club.style.setProperty('--cy',y+'px')
  club.inert=true
  body.classList.add('inside')
  const from='translate('+(x-innerWidth/2)+'px,'+(y-innerHeight/2)+'px) scale(.065) rotate(-18deg)'
  tween(club,[{opacity:1,transform:'scale(1)'},{transform:'scale(.965)',offset:.26},{transform:'scale(4) rotate(-9deg)',opacity:0}],620)
  tween($('#enter'),[{opacity:1},{opacity:0}],160)
  burst($('#fx'),x,y,36)
  tween(machine,[{transform:from,opacity:0},{transform:from,opacity:1,offset:.12},{transform:'scale(1.045) rotateY(9deg) rotate(2deg)',offset:.78},{transform:'none'}],930,165,'cubic-bezier(.32,.06,.24,1)')
  tween($('#boot'),[{opacity:1},{opacity:1,background:'#201342',offset:.74},{opacity:1,background:'#fff',offset:.86},{opacity:0}],1120)
  tween($('nav'),[{opacity:0},{opacity:1}],240,1280)
  await tween($('#arrival'),pose('translateY(120%)','translateY(87%)','translateY(87%) rotate(4deg)','translateY(-6%)','translateY(4%) scale(1.08,.91)','translateY(-2%)','none'),830,980).finished
  club.hidden=true
  pocket.inert=false
  state='pocket'
  scheduleIdle()
}
async function back(){
  if(state!=='pocket')return
  clearKeys()
  reset(); clearPokes(); touchId=null; taps=0
  state='returning'
  for(const el of [club,machine,$('nav'),$('#enter'),$('#boot'),$('#arrival')]) el.getAnimations().forEach(a=>a.cancel())
  pocket.inert=true
  club.hidden=false
  $('#enter').hidden=false
  const r=$('#ring').getBoundingClientRect()
  tween(machine,[{transform:'none'},{opacity:0,transform:'translate('+(r.x+r.width/2-innerWidth/2)+'px,'+(r.y+r.height/2-innerHeight/2)+'px) scale(.055) rotate(-18deg)'}],540)
  tween($('nav'),[{opacity:1},{opacity:0}],180)
  await tween(club,[{transform:'scale(1.8)',opacity:0},{transform:'none',opacity:1}],540).finished
  body.classList.remove('inside')
  for(const el of [club,machine,$('nav')]) el.getAnimations().forEach(a=>a.cancel())
  $('nav').hidden=false
  club.inert=false
  state='club'
}
const motion=$('#motion'), fly=$('#fly'), prop=$('#prop'), balloon=$('#balloon')
const cat=$('#cat'), sprite=$('#sprite')
fly.innerHTML='<svg viewBox="0 0 24 24"><path fill="#ffde24" stroke="#38174c" stroke-width="2" d="M1 4h6v3h3v3h4V7h3V4h6v10h-4v6h-5v-3h-4v3H5v-6H1z"/><path stroke="#38174c" stroke-width="3" d="M12 8v10"/><path fill="white" d="M3 6h3v3H3zm15 0h3v3h-3z"/></svg>'
const arrow='<svg viewBox="0 0 32 32"><path fill="white" stroke="#221432" stroke-width="2" d="M3 2v24l6-6 5 10 6-3-5-10h10z"/></svg>'
let action, held=false, pokeCount=0, lastPoke=0, pendingTouch
const timers=new Set()
function after(ms,fn){
  const id=setTimeout(()=>{timers.delete(id);fn()},ms)
  timers.add(id)
}
function move(frames,time){
  const current=getComputedStyle(motion).transform
  action?.cancel()
  action=tween(motion,pose(current,...frames),time)
}
function reset(keepPad=false){
  if(!keepPad)chase.clear()
  held=false
  hiss.pause()
  timers.forEach(id=>clearTimeout(id))
  timers.clear()
  clearTimeout(pendingTouch)
  action?.cancel()
  for(const node of [fly,prop,$('#hearts')]) node.getAnimations().forEach(a=>a.cancel())
  fly.style.display='none'
  prop.replaceChildren()
  balloon.replaceChildren()
  screenEl.querySelectorAll('i').forEach(n=>n.remove())
  pocket.classList.remove('hug','pressed')
  stopCut()
  for(const key of ['pose','scene','pop'])delete pocket.dataset[key]
}
function clearPokes(){pokeCount=lastPoke=0}
const playPoses=new Set(['hiss','giggle','air','land'])
function frame(scene,index,word='',color=''){
  pocket.dataset.scene=scene
  if(index==null) delete pocket.dataset.pose
  else{
    pocket.dataset.pose=index
    const cols=playPoses.has(scene)?2:3
    const step=100/(cols-1)
    sprite.style.backgroundPosition=(index%cols*step)+'% '+(Math.floor(index/cols)*step)+'%'
  }
  balloon.textContent=word
  if(color){
    pocket.dataset.pop=''
    pocket.style.setProperty('--pop',color)
  }else delete pocket.dataset.pop
}
function place(node,x,y){
  node.style.left=x+'%'
  node.style.top=y+'%'
}
// Count from the end of the interaction. Alternate autonomous scenes while left alone.
const idleDelay=8000
function scheduleIdle(rest=false){
  if(document.hidden||state!=='pocket'||reduced.matches)return
  after(idleDelay,()=>{
    if(touchId!=null||held||activeKeys.size){scheduleIdle(rest);return}
    if(rest)cut('snore',()=>settle())
    else butterfly()
  })
}
function settle(rest=false){
  reset()
  scheduleIdle(rest)
}
function butterfly(){
  if(state!=='pocket'||document.hidden||held||reduced.matches)return
  reset()
  frame('notice',5,'!')
  move(['translate(-11%,6%) scale(.79)'],360)
  fly.style.display='block'
  const perch=50+2*screenEl.clientHeight/screenEl.clientWidth
  tween(fly,[[0,104,55],[.09,78,28],[.2,64,21],[.32,82,47],[.44,78,43],
    [.50,89,22],[.6,74,16],[.68,63,9],[.75,perch,16],[.94,perch,16],[1,105,1]]
    .map(([offset,x,y])=>({offset,left:x+'%',top:y+'%'})),6800)
  after(1350,()=>{
    frame('stalk',6)
    move(['translate(-12%,7%) scale(.82)','translate(-8%,9%) scale(.82) rotate(-4deg)','translate(-9%,7%) scale(.82)'],1250)
  })
  after(2880,()=>move(['translate(9%,-7%) rotate(8deg)'],220))
  after(3090,()=>{
    frame('flop',7,'噗！','#49dcff')
    move(['translate(5%,15%) scale(.95,.88)','translate(4%,12%) scale(.92)'],310)
  })
  after(3640,()=>frame('flop',7))
  after(4400,()=>{
    frame('deadpan',8)
    move(['translateY(5%) scale(.84)'],240)
  })
  after(5240,()=>{balloon.textContent='…'})
  after(6490,()=>{fly.style.display='none';cut('flop',()=>settle(true))})
}
const sticker=$('#sticker')
let take=0, lastTap=-Infinity, taps=0, rubTimer
function stopCut(){
  take++
  clearTimeout(rubTimer)
  delete pocket.dataset.cut
  delete pocket.dataset.face
  pocket.style.removeProperty('--lean')
  sticker.getAnimations().forEach(a=>a.cancel())
}
const impacts={paws:'#ff488d',shock:'#24dcff',wink:'#fb71ab',dizzy:'#31cbe5',squeeze:'#e6a5ff'}
function cut(name,done=settle){
  const id=++take
  pocket.dataset.cut=name
  action?.cancel()
  let i=0
  function expose(){
    if(id!==take)return
    const beat=cuts[name][i++]
    if(!beat){done();return}
    const [face,ms]=beat
    const old=pocket.dataset.face
    pocket.dataset.face=face
    frame(name,null,face==='sleep'?'Z z':face==='blank'?'…':'',impacts[face])
    const draw=()=>{if(id===take&&pocket.dataset.face===face)paintSticker(sticker,beat,reduced.matches)}
    const image=portraits[face].image
    if(image.naturalWidth)draw()
    else image.decode().then(draw).catch(()=>{if(id===take)settle()})
    if(old!==face&&impacts[face]){
      tween(sticker,pose('scale(.86)','scale(1.025)','none'),150)
      if(face==='wink'&&name==='gift')burst(screenEl,screenEl.clientWidth/2,screenEl.clientHeight*.66,7,true)
    }
    after(ms,expose)
  }
  expose()
}
function dream(){
  if(held)cut('dream',dream)
}
const holdThreshold=380
function hug(){
  if(state!=='pocket'||held)return
  reset();clearPokes()
  held=true
  pocket.classList.add('pressed')
  frame('wind',0,'!')
  move(['translateY(5%) scale(.94,.91)','translateY(4%) scale(.93)'],300)
  after(holdThreshold,()=>{
    if(!held)return
    taps=0
    cut('cuddle',dream)
  })
}
function release(){
  if(!held)return
  held=false
  pocket.classList.remove('pressed')
  clearTimeout(rubTimer)
  pocket.style.removeProperty('--lean')
  if(pocket.dataset.scene==='pet'){
    move(['translateY(6%) scale(.91)'],360)
    after(610,settle)
    return
  }
  if(pocket.dataset.cut){
    // Interrupt the current beat immediately; waking up is different from a short cuddle.
    const face=pocket.dataset.face
    cut(['doze','yawn','sleep'].includes(face)?'wake':'cling')
    return
  }
  const now=performance.now()
  taps=now-lastTap<950?taps+1:1
  lastTap=now
  if(taps>=3){
    taps=0
    cut('dizzy')
  }else if(taps===2)cut('spring')
  else cut('gift')
}
function poke(x,y){
  if(held||state!=='pocket')return
  reset()
  const now=performance.now()
  pokeCount=now-lastPoke<1750?pokeCount+1:1
  lastPoke=now
  const side=x<50?1:-1
  taps=0
  prop.innerHTML=arrow
  prop.style.scale=side===1?'-1 1':'1'
  place(prop,Math.max(10,Math.min(90,x)),Math.max(15,y))
  if(pokeCount<3){
    frame('poke',pokeCount===1?2:3,pokeCount===1?'?':'💢')
    move(['translateX('+side*4+'%) rotate('+side*7+'deg)','rotate('+side*-3+'deg)','none'],370)
    tween(prop,pose('scale(.75)','scale(1.15)','scale(.95)'),260)
    after(570,()=>prop.replaceChildren())
    after(1120,settle)
  }else{
    clearPokes()
    audio.pause()
    if(!muted){
      hiss.currentTime=0
      hiss.play().catch(()=>{})
    }
    frame('hiss',0,'哈！','#ff913b')
    move(['translateY(8%) scale(1.08) rotate(-4deg)','rotate(3deg)','none'],340)
    tween(prop,[{left:x+'%',top:y+'%'},{left:x<50?'6%':'94%',top:'79%'}],170)
    after(680,()=>{
      frame('proud',4,'✦')
      move(['translateY(3%) scale(.88)'],220)
      tween(prop,[{left:x<50?'6%':'94%',top:'79%'},{left:'50%',top:'57%'}],220)
    })
    after(1550,()=>{prop.replaceChildren();cut('tease')})
  }
}
function pet(){
  reset();clearPokes();taps=0
  held=true
  frame('pet',1)
  move(['translateY(14%) scale(1.06)','translateY(12%) scale(1.02)'],470)
}
function tickle(x){
  reset();clearPokes();taps=0
  const sign=x<50?1:-1
  frame('giggle',1,'痒！')
  move([6,-4,5,-3,4,0].map((tilt,i)=>
    'translateY('+(i%2?13:9)+'%) rotate('+tilt*sign+'deg) scale(.91)'),750)
  after(920,()=>{
    frame('recover',1,'…')
    move(['translateY(7%) scale(.92)'],240)
  })
  after(1550,settle)
}
let lastJump=-Infinity
function play(){
  if(state!=='pocket'||held)return
  reset();clearPokes();taps=0
  const now=performance.now(), again=now-lastJump<850
  lastJump=now
  frame('jump',0)
  move(['translateY(10%) scale(.87,.74)'],125)
  after(130,()=>{
    frame('air',2,again?'!!':'喵！')
    if(!again)meow()
    move([again?'translateY(-17%) scale(.72) rotate(17deg)':'translateY(-12%) scale(.79) rotate(-7deg)',
      'translateY(-8%) scale(.83) rotate(4deg)'],380)
  })
  after(520,()=>{
    frame('land',3,'…')
    move(['translateY(11%) scale(.93,.76)','translateY(2%) scale(.89)','translateY(6%) scale(.86)'],380)
  })
  after(1260,()=>again?cut('flop'):settle())
}
let touchId=null
document.querySelectorAll('.hold,#cat').forEach(el=>{
  el.onpointerdown=e=>{
    if(e.button!==0||touchId!=null||held||state!=='pocket')return
    e.preventDefault()
    if(el!==cat)keyDown('a',e.pointerId)
    touchId=e.pointerId
    el.setPointerCapture(e.pointerId)
    const rect=screenEl.getBoundingClientRect()
    const x=100*(e.clientX-rect.left)/rect.width,y=100*(e.clientY-rect.top)/rect.height
    const heart=el===cat&&pocket.dataset.cut==='gift'&&['wink','shy'].includes(pocket.dataset.face)&&y>50&&x>28&&x<72
    if(heart){
      reset()
      burst(screenEl,screenEl.clientWidth*x/100,screenEl.clientHeight*y/100,8,true)
      cut('tease')
    }else if(el===cat&&y>=57){
      tickle(x)
    }else if(el===cat){
      pendingTouch=setTimeout(pet,300)
    }else hug()
    const finish=event=>{
      if(event.pointerId!==touchId)return
      keyUp(event.pointerId,event.type!=='pointerup')
      touchId=null
      clearTimeout(pendingTouch)
      if(held)release()
      else if(!heart&&event.type==='pointerup'&&el===cat&&y<57)poke(x,y)
    }
    let origin=e.clientX
    el.onpointermove=event=>{
      if(event.pointerId!==touchId||!held||!['cuddle','dream','snore','tickle'].includes(pocket.dataset.cut))return
      const dx=event.clientX-origin
      if(Math.abs(dx)<14)return
      origin=event.clientX
      // Let each stroke interrupt the autonomous sequence, even when she's dozing.
      take++
      clearTimeout(rubTimer)
      const face=dx<0?'left':'right'
      pocket.dataset.cut='cuddle'
      pocket.dataset.face=face
      pocket.style.setProperty('--lean',dx<0?'-4%':'4%')
      frame('cuddle',null,'♡')
      paintSticker(sticker,[face,0,dx<0?-4:4,.86],reduced.matches)
      rubTimer=setTimeout(()=>{
        pocket.style.removeProperty('--lean')
        cut('tickle',()=>cut('snore',dream))
      },850)
    }
    el.onlostpointercapture=el.onpointerup=el.onpointercancel=finish
  }
  el.onclick=e=>{
    if(e.detail||held)return
    if(el===cat){tickle(50);return}
    keySound.click('a');hug();release()
  }
})
document.querySelectorAll('.play').forEach(el=>{
  const id='b'
  el.onpointerdown=e=>{
    if(e.button!==0||state!=='pocket'||touchId!=null)return
    e.preventDefault()
    el.setPointerCapture(e.pointerId)
    keyDown(id,e.pointerId)
    play()
  }
  el.onpointerup=e=>keyUp(e.pointerId)
  el.onpointercancel=el.onlostpointercapture=e=>keyUp(e.pointerId,true)
  el.onclick=e=>{
    if(!e.detail){keySound.click(id);play()}
  }
})
$('#doll').onclick=$('#enter').onclick=enter
$('#mobileBack').onclick=$('#home').onclick=()=>{if(state==='pocket')keySound.click('back');back()}
$('#mobileAudio').onclick=$('#sound').onclick
$('#art').onclick=()=>dialog.showModal()
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
window.onkeydown=e=>{
  if(dialog.open||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.key==='Escape')back()
  if(state==='club'&&e.key==='Enter'&&e.target===body)enter()
  if(state!=='pocket')return
  if(e.key.startsWith('Arrow')){
    e.preventDefault()
    chase.press(e.key.slice(5),e.code)
    return
  }
  const id=e.code==='KeyA'||(e.code==='Space'&&e.target===body)?'a':
    e.code==='KeyB'?'b':null
  if(!id||activeKeys.has(e.code)||(id==='a'&&held))return
  e.preventDefault()
  keyDown(id,e.code)
  if(id==='a')hug()
  else play()
}
window.onkeyup=e=>{
  if(e.key.startsWith('Arrow')){chase.release(e.code);return}
  const id=activeKeys.get(e.code)?.id
  keyUp(e.code)
  if(id==='a')release()
}
window.onblur=()=>{chase.cancel();clearKeys();touchId=null;clearTimeout(pendingTouch);release()}
document.onvisibilitychange=()=>{
  if(state!=='pocket')return
  clearKeys()
  reset();clearPokes();touchId=null
  scheduleIdle()
}
window.onpointermove=e=>{
  if(state!=='club'||reduced.matches||e.pointerType!=='mouse')return
  body.style.setProperty('--mx',(e.clientX/innerWidth-.5)*18+'px')
  body.style.setProperty('--my',(e.clientY/innerHeight-.5)*12+'px')
}
