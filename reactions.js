// Exposure sheets. Each beat is [drawing, milliseconds, tilt, size, horizontal drift, vertical drift].
// Only the drawings and timing are shared with the exported stickers. The stage belongs to the game.
const cuts = {
  gift: [
    ['alert',210,4,.85],['coil',280,-5,.8,0,5],['coil',90,0,.76,0,7],
    ['paws',100,-4,.96],['paws',330,0,.92],['shy',420,3,.86],
    ['wink',140,-6,.94],['wink',680,-3,.92],['shy',370,3,.87]
  ],
  cuddle: [
    ['offer',520,0,.84],['squeeze',180,-3,.94],['squeeze',160,3,.93],
    ['left',650,-4,.89,-2],['squeeze',160,0,.91],['right',720,4,.89,2],
    ['left',600,-3,.88,-2],['doze',700,3,.86,0,2],
    ['yawn',810,-4,.92],['doze',350,0,.84,0,4],['sleep',1300,-2,.88,0,4]
  ],
  dream: [['sleep',940,-2,.88,0,4],['sleep',1050,0,.86,0,5]],
  cling: [['squeeze',310,-4,.92],['cling',820,2,.88],['side',780,0,.85]],
  wake: [['doze',420,4,.86],['shock',230,-6,.94],['side',1100,0,.89]],
  dizzy: [
    ['shock',230,0,.92],['dizzy',150,-9,.85,-4],['dizzy',150,9,.85,4],
    ['dizzy',180,-8,.86,-3],['dizzy',210,7,.86,3],['dizzy',410,-4,.88],
    ['blank',920,0,.84,0,6]
  ],
  tease: [['shock',280,-4,.88],['coil',320,0,.86],['smug',160,6,.89],['smug',160,2,.9],['smug',850,5,.88]],
  flop: [['blank',820,0,.84,0,6]],
  spring: [['coil',240,0,.82,0,6],['paws',380,5,.92],['wink',510,-5,.87]],
  snore: [['doze',720,3,.85],['yawn',810,-4,.9],['doze',350,0,.84,0,4],['sleep',1200,-2,.88,0,4]],
  tickle: [['squeeze',190,0,.91],['right',440,5,.87,2],['left',690,-4,.86,-2]]
}
const portraits = {}
// Boundaries follow the transparent gutters of each sheet, not an exact 3x3 grid.
function sheet(file, names, xs, ys){
  const image=new Image()
  image.src='assets/pixel/'+file+'.png'
  names.forEach((name,i)=>{
    const row=Math.floor(i/3), col=i%3, x=xs[row], top=ys[row]
    portraits[name]={image,rect:[x[col],top,x[col+1]-x[col],ys[row+1]-top]}
  })
}
const regular=[0,418,836,1254]
sheet('heart',['alert','coil','paws','wink','shy','shock','dizzy','blank','smug'],
  [[0,418,830,1254],regular,[0,418,825,1254]],[0,412,830,1254])
sheet('star',['offer','left','right','squeeze','doze','yawn','sleep','cling','side'],
  [regular,[0,418,826,1254],[0,418,823,1254]],[0,413,825,1254])

function paintSticker(canvas,[name,,angle=0,size=.9,x=0,y=0],still=false){
  const {image,rect}=portraits[name]
  const ctx=canvas.getContext('2d'), width=canvas.width
  ctx.clearRect(0,0,width,width)
  ctx.save()
  ctx.translate(width*(.5+x/100),width*(.5+y/100))
  ctx.rotate(still?0:angle*Math.PI/180)
  const scale=width*(still?.86:size)/Math.max(rect[2],rect[3])
  ctx.scale(scale,scale)
  ctx.drawImage(image,...rect,-rect[2]/2,-rect[3]/2,rect[2],rect[3])
  ctx.restore()
}
