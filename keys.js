// Play the trimmed Sound sample, with a lighter spring-back on release.
const keySound=(()=>{
  let context, buffer, bus
  const sample=new Audio('assets/click.wav')
  sample.preload='auto'
  const voices=new Set()
  function prime(){
    if(!window.AudioContext||location.protocol==='file:')return
    if(!context){
      context=new AudioContext()
      bus=context.createGain()
      bus.connect(context.destination)
      fetch(sample.src).then(r=>r.arrayBuffer()).then(data=>context.decodeAudioData(data))
        .then(decoded=>{buffer=decoded}).catch(()=>{}) // HTML audio still works offline.
    }
    if(context.state==='suspended')context.resume().catch(()=>{})
  }
  function silence(){
    if(bus)bus.gain.value=0
    for(const v of voices)v.pause()
    voices.clear()
  }
  function click(id,up=false,delay=0){
    if(muted)return
    const rate=({a:1,b:1.13,pad:.86})[id]||1.04
    const pitch=rate*(up?1.25:1)
    const level=(id==='pad' ? .54 : .69)*(up ? .45 : 1)
    if(buffer&&context.state==='running'){
      bus.gain.value=1
      const source=context.createBufferSource(), gain=context.createGain()
      source.buffer=buffer
      source.playbackRate.value=pitch
      gain.gain.value=level
      source.connect(gain).connect(bus)
      source.start(context.currentTime+delay/1000)
    }else{
      const v=sample.cloneNode()
      v.preservesPitch=false
      v.playbackRate=pitch
      v.volume=level
      voices.add(v)
      v.onended=()=>voices.delete(v)
      v.play().catch(()=>voices.delete(v))
    }
  }
  return {prime,click,silence}
})()

const activeKeys=new Map()
function keyDown(id,source){
  if(activeKeys.has(source))return
  activeKeys.set(source,{id,at:performance.now()})
  keySound.click(id)
  document.getElementById(id).classList.add('down')
  document.querySelector('nav .'+(id==='a'?'hold':id==='b'?'play':'pad'))?.classList.add('down')
}
function keyUp(source,silent=false){
  const key=activeKeys.get(source)
  if(!key)return
  const {id,at}=key
  activeKeys.delete(source)
  // Separate the two transients even on an unusually quick tap.
  if(!silent)keySound.click(id,true,Math.max(0,52-(performance.now()-at)))
  if([...activeKeys.values()].some(key=>key.id===id))return
  document.getElementById(id).classList.remove('down')
  document.querySelector('nav .'+(id==='a'?'hold':id==='b'?'play':'pad'))?.classList.remove('down')
}
function clearKeys(){
  for(const source of activeKeys.keys())keyUp(source,true)
}
