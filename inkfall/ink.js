const canvas=document.querySelector('canvas'), c=canvas.getContext('2d')
const lines=[...document.querySelectorAll('section,p')]
const calm=matchMedia('(prefers-reduced-motion: reduce)')
const source=Array.from({length:5},(_,i)=>{const a=new Image();a.src='ink'+i+'.webp';return a})
const min=Math.min,max=Math.max,pi=Math.PI,clamp=x=>max(0,min(1,x))
const ramp=(x,a,b)=>(1-Math.cos(pi*clamp((x-a)/(b-a))))*.5
let W,H,S,p=0,dirty=true,last=0,seed=279
function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
// A coarse capillary map controls the spread of each ink wash.
const make=(w,h)=>{const x=document.createElement('canvas');x.width=w;x.height=h;return x}
const plate=make(500,275), brush=plate.getContext('2d',{willReadFrequently:true})
for(let freq of [10,24,51,98,191,390]){
 const field=make(freq,freq),f=field.getContext('2d')
 const im=f.createImageData(freq,freq)
 for(let j=0;j<im.data.length;j+=4){
  im.data[j]=random()*255;im.data[j+3]=255
 }
 f.putImageData(im,0,0)
 brush.globalAlpha=1/Math.pow(freq/10,.6)
 brush.drawImage(field,0,0,500,275)
}
const pattern=brush.getImageData(0,0,500,275).data,mask=brush.createImageData(500,275)
const layer=make(1200,660), g=layer.getContext('2d')
function wash(index,t,h,bleed,alpha=1,reflect=false){
 if(bleed<=0||alpha<=0)return
 let img=source[index]
 if(bleed<1){
  for(let i=3;i<pattern.length;i+=4){
   const f=(i-3)/4/137500
   mask.data[i]=255*clamp(7*(bleed*1.25-pattern[i-3]/450-.55*f))
  }
  brush.putImageData(mask,0,0)
  g.globalCompositeOperation='copy';g.drawImage(img,0,0,1200,660)
  g.globalCompositeOperation='destination-in';g.drawImage(plate,0,0,1200,660)
  img=layer
 }
 c.save();c.globalAlpha=alpha
 if(reflect){c.translate(0,H*t);c.scale(1,-1);t=0}
 c.drawImage(img,0,t*H,W,h*H);c.restore()
}
const sun=make(500,500), pigment=sun.getContext('2d')
const russet=pigment.createImageData(500,500)
for(let i=0;i<500*500;i++){
 const y=Math.floor(i/500)-250, x=i%500-250
 const grain=pattern[4*(i%137500)]/255-.45
 const light=grain*22+random()*15
 russet.data[i*4]=180+light
 russet.data[i*4+1]=48+light
 russet.data[i*4+2]=27+light
 russet.data[i*4+3]=255*clamp((231-Math.hypot(y,x)+grain*12)/4)
}
pigment.putImageData(russet,0,0)
const birds=Array.from({length:10},()=>[random()*.16,random()*.08,random()*7])
const reeds=Array.from({length:185},()=>[random()-.5,random(),random()*.1])
function lake(x,y,k,t){
 c.save();c.translate(x,y)
 c.scale(k,k)
 c.fillStyle='#242524'
 c.fill(new Path2D('M-65 -13 Q-36 0 68 -11 Q50 2 38 1 L-42 2Q-53 1-65 -13 M8 -4Q9 -31 17 -31Q23 -34 26 -6Z M8 -31L17 -38 30 -32Z'))
 c.lineWidth=1.5;c.strokeStyle='#242524'
 c.stroke(new Path2D('M13 -24L-12 9 M17 -21L6 -18L14 -13'))
 c.fillStyle='#9e3422';c.fillRect(14,-26,6,8)
 c.restore()
 for(let [a,b,z] of reeds){
  c.globalAlpha=.35*(1-b)
  c.fillRect(x+(a*.28+Math.sin(7*b+t)*.016)*W,y+b*.16*H,z*W,1)
 }
 c.globalAlpha=1
}
function draw(ms){
 requestAnimationFrame(draw)
 if(!dirty&&(calm.matches||ms-last<50))return
 last=ms;dirty=false
 let t=calm.matches?0:ms*.00065
 const current=clamp(scrollY/(document.documentElement.scrollHeight-H))
 p=calm.matches?Math.round(current*2)/2:current
 const end=ramp(p,.52,.86), climb=ramp(p,0,.51),fade=1-ramp(p,.41,.69)
 const a=min(1,W/H),r=min(W,H)
 c.setTransform(S,0,0,S,0,0)
 c.clearRect(0,0,W,H)
 c.fillStyle='#bf4029'
 const radius=r*(.134-.013*end)
 c.drawImage(sun,W*(.755-.44*end+.055*(1-a))-radius,H*(.39-.22*climb+.365*end)-radius,radius*2,radius*2)
 c.globalCompositeOperation='multiply'
 wash(0,.27-.42*climb,.69,1,1-climb)
 wash(1,.34-.47*climb,.8,1,1-climb)
 wash(2,.52-.65*climb-.35*end,.86,1-ramp(p,.44,.68),fade)
 wash(3,.66-.78*climb-.36*end,.86,1-ramp(p,.51,.72),1-ramp(p,.54,.75))
 wash(0,.49-.13*end,.4,ramp(p,.53,.78),.54)
 wash(4,.64-.26*end,.405,ramp(p,.40,.84))
 wash(4,1.28-.28*end,.398,ramp(p,.71,.98),.34,true)
 c.globalCompositeOperation='source-over'
 c.fillStyle='#272927'
 for(let [x,y,z] of birds){
  c.save();c.translate(W*(.52+x+(a<.84?.24:.16)*p+.024*Math.sin(t*.38+z*.2)),H*((a<.84?.12:.255)+y-.31*climb+.315*end+.01*Math.sin(z+t)))
  const scale=r/780*(.51+z*.08)
  c.scale(scale,scale);c.rotate(.3*Math.sin(z+t*.14));const wing=Math.sin(t*2+z)*4
  c.beginPath();c.moveTo(-14,-4+wing);c.quadraticCurveTo(-3,-6,0,0);c.quadraticCurveTo(6,-6,13,-4+wing);c.quadraticCurveTo(3,-2,0,2);c.fill();c.restore()
 }
 if(p>.61)lake(W*(.87-.32*ramp(p,.64,1)),H*(1.17-.405*ramp(p,.64,.92)) +Math.sin(t)*1.5,r/802,t)
 document.querySelector('.seal').style.opacity=1-ramp(p,.1,.27)+ramp(p,.76,.9)
 const alpha=[1-ramp(p,.04,.22),ramp(p,.30,.42)*(1-ramp(p,.52,.66)),ramp(p,.71,.87)]
 lines.forEach((el,i)=>{
  el.style.opacity=alpha[i];el.style.transform='translateY('+([-.23*p,.24*(.47-p),.2*(1-p)][i]*H)+'px)'
  el.style.filter=alpha[i]>0&&alpha[i]<1?'blur('+(1-alpha[i])*10+'px)':'none'
 })
}
function measure(){
 W=innerWidth;H=innerHeight;S=min(devicePixelRatio,2)
 canvas.width=W*S;canvas.height=H*S;dirty=true
}
measure();addEventListener('resize',measure)
addEventListener('scroll',()=>dirty=true,{passive:true})
Promise.all(source.map(i=>i.decode())).then(()=>requestAnimationFrame(draw))
