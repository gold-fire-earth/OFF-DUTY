// Direction inputs own a single chase. The app's scene timers are cancelled by A/B,
// touching the doll, leaving the console or hiding the tab.
const chase=(()=>{
  const pad=$('#pad'),lure=$('#lure'),guard=$('#guard')
  const directions=['Up','Right','Down','Left']
  const looks={
    Left:  {pose:0,x:10,y:38,lean:-11,tilt:-6},
    Right: {pose:1,x:90,y:38,lean:11,tilt:6},
    Up:    {pose:2,x:51,y:10,lean:0,tilt:0},
    Down:  {pose:3,x:51,y:86,lean:0,tilt:0}
  }
  const art=new Image()
  art.src='assets/pixel/chase.png'
  let source=null, pointer=null, direction=null, turns=[], aim=null, phase=''
  let lastKey=null
  function clear(){
    if(source!==null)keyUp(source,true)
    source=pointer=direction=aim=lastKey=null
    phase=''
    turns=[]
    delete pad.dataset.direction
    delete pocket.dataset.chasing
    lure.hidden=true
    guard.hidden=true
    guard.getAnimations().forEach(a=>a.cancel())
    lure.getAnimations().forEach(a=>a.cancel())
  }
  clear()
  function cancel(){
    if(phase)settle()
  }
  function show(scene,index,word='',pop=''){
    phase=scene
    pocket.dataset.chasing=scene
    frame(scene,index,word,pop)
  }
  function point(dir){
    const {x,y}=looks[dir]
    lure.hidden=false
    place(lure,x,y)
  }
  function track(dir){
    const d=looks[dir]
    show('watch',d.pose)
    const base=dir==='Down'?-5:dir==='Up'?7:6
    move(['translate('+d.lean+'%,'+base+'%) rotate('+d.tilt+'deg) scale(.82)'],170)
  }
  function stalk(){
    if(phase!=='watch')return
    const dir=direction
    aim=dir
    point(dir)
    show('lock',looks[dir].pose)
    move(['translate('+looks[dir].lean+'%,10%) scale(.72)'],220)
    after(390,()=>{
      show('coil',0,dir==='Right'?'':'!')
      move(['translateY(12%) scale(.68,.59)','translateY(10%) rotate(-4deg) scale(.69)',
        'translateY(12%) rotate(3deg) scale(.68,.6)'],470)
    })
    after(910,()=>{
      const left=dir==='Left',x=left?-21:dir==='Right'?21:0
      const tilt=dir==='Up'?-24:dir==='Down'?42:0
      show('pounce',left?5:4)
      move(['translate('+x+'%,'+(dir==='Up'?-17:dir==='Down'?12:-6)+'%) rotate('+tilt+'deg) scale(.7)'],240)
    })
    after(1150,()=>{
      if(direction!==aim){
        show('miss',7,'？','#5cdcff')
        move(['translateY(11%) scale(.75)'],200)
        after(640,()=>{lure.hidden=true;show('miss',7,'…')})
      }else{
        show('prize',6,'✦','#ff83c1')
        move(['translateY(9%) scale(.81)','translateY(4%) scale(.89)'],320)
        place(lure,49,63)
        after(440,()=>{show('prize',6);place(lure,49,62)})
      }
      after(1450,finish)
    })
  }
  function finish(){
    if(source!==null){
      turns=[]
      lure.hidden=true
      track(direction)
      after(900,stalk)
    }else settle()
  }
  function protest(){
    reset(true)
    lure.hidden=true
    turns=[]
    show('protest',8,'💢','#ff568b')
    move(['scale(.85) rotate(-4deg)'],170)
    after(440,()=>{
      // The overlay has no hit area. The owner can always interrupt the joke.
      guard.hidden=false
      pocket.dataset.chasing='guard'
      balloon.textContent='不许动！'
      const rect=guard.getBoundingClientRect(), s=screenEl.getBoundingClientRect()
      const dx=s.left+s.width/2-rect.left-rect.width/2
      const dy=s.top+s.height/2-rect.top-rect.height/2
      tween(guard,pose('translate('+dx+'px,'+dy+'px) scale(1.15)',
        'translateY(5%) scale(1.03,.92)','none'),350,0,'ease-out')
      after(1490,()=>{
        tween(guard,pose('none','translate('+dx+'px,'+dy+'px) scale(.7)'),310)
        after(320,()=>{guard.hidden=true;show('protest',8,'…')})
      })
    })
    after(2960,settle)
  }
  function press(dir,id){
    if(state!=='pocket'||held||touchId!==null||!looks[dir])return
    if(id===source&&dir===direction)return
    if(source!==null)keyUp(source)
    keyDown('pad',id)
    source=id
    lastKey=dir
    pad.dataset.direction=dir
    if(phase==='protest'){
      if(!guard.hidden){
        balloon.textContent='喵！！'
        tween(guard,[{rotate:'0deg'},{rotate:'-7deg'},{rotate:'6deg'},{rotate:'0deg'}],260)
      }
      return
    }
    if(phase==='spin')return
    const now=performance.now()
    turns=turns.filter(t=>now-t.at<2700)
    if(!turns.length||turns.at(-1).dir!==dir)turns.push({dir,at:now})
    direction=dir
    const recent=turns.slice(-5).map(t=>directions.indexOf(t.dir))
    const circular=recent.length===5&&[1,3].some(step=>recent.slice(1).every((d,i)=>(d-recent[i]+4)%4===step))
    if(circular){
      reset(true)
      phase='spin'
      lure.hidden=true
      delete pocket.dataset.chasing
      turns=[]
      cut('dizzy')
      return
    }
    if(turns.length>=7){protest();return}
    if(phase==='coil'||phase==='pounce'){
      point(dir)
      return
    }
    const following=turns.length>=2||phase==='lock'
    reset(true)
    clearPokes()
    lure.hidden=true
    track(dir)
    if(following)stalk()
    else after(420,()=>{if(source!==null)stalk()})
  }
  function release(id,silent=false){
    if(source!==id)return
    keyUp(source,silent)
    source=null
    delete pad.dataset.direction
    if(phase==='watch')after(800,()=>{if(phase==='watch')settle()})
  }
  function at(e,initial){
    const r=pad.getBoundingClientRect()
    const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5
    if(Math.hypot(x,y)<.12)return initial?(lastKey||'Up'):null
    return Math.abs(x)>Math.abs(y)?(x<0?'Left':'Right'):(y<0?'Up':'Down')
  }
  pad.onpointerdown=e=>{
    if(e.button!==0||pointer!==null||held||touchId!==null)return
    e.preventDefault()
    pointer=e.pointerId
    pad.setPointerCapture(pointer)
    press(at(e,true),pointer)
  }
  pad.onpointermove=e=>{
    if(e.pointerId!==pointer)return
    const dir=at(e,false)
    if(dir)press(dir,pointer)
  }
  pad.onpointerup=pad.onlostpointercapture=pad.onpointercancel=e=>{
    if(e.pointerId!==pointer)return
    pointer=null
    release(e.pointerId,e.type!=='pointerup')
  }
  function invite(){
    press('Up','invite')
    release('invite')
    if(phase==='watch')stalk()
  }
  pad.onclick=e=>{if(!e.detail)invite()}
  $('nav .pad').onclick=invite
  return {clear,cancel,press,release}
})()
