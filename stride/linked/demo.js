'use strict'
const get=id=>document.getElementById(id)
const clock=n=>{
 n=Math.round(n)
 return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].slice(n<3600?1:0).map((v,i)=>i?String(v).padStart(2,'0'):v).join(':')
}
function render({weights,bias,bounds}){
 let unit='mi'
 try{unit=localStorage.getItem('stride-unit')==='km'?'km':'mi'}catch{}
 get('track').innerHTML=Array.from({length:18},(_,i)=>'<rect x="'+(10+i*7)+'" y="-110" width="'+(380-i*14)+'" height="'+(478-i*14)+'" rx="'+(190-i*7)+'" fill="none" stroke="'+(i===5?'#d4fc58':'#6778ff')+'" stroke-width="'+(i===5?4:1.6)+'"/>').join('')
 const names=['Total distance','Longest run','Average speed','Heart rate','Cadence']
 const sliders=names.map((name,i)=>{
  const label=document.createElement('label'),out=document.createElement('output'),input=document.createElement('input')
  input.type='range'
  input.id=label.htmlFor='slider'+i
  input.min=bounds[0][i];input.max=bounds[2][i];input.step=[1,.1,.01,.1,.1][i]
  label.append(name,out);get('inputs').append(label,input)
  input.oninput=update
  return {input,out}
 })
 const buttons=document.querySelectorAll('[data-unit]')
 function update(){
  const ratio=unit==='mi'?1.609344:1
  let seconds=bias
  sliders.forEach(({input,out},i)=>{
   const n=Number(input.value)
   seconds+=weights[i]*n
   out.textContent=Number((i<3?n/ratio:n).toFixed(i===2?2:1))+' '+[unit,unit,unit+'/h','bpm','spm'][i]
   input.setAttribute('aria-valuetext',out.textContent)
  })
  get('finish').textContent=clock(seconds)
  get('split').textContent=clock(seconds*ratio/42.195)+' / '+unit
  buttons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.unit===unit))
 }
 buttons.forEach(b=>b.onclick=()=>{
  unit=b.dataset.unit
  try{localStorage.setItem('stride-unit',unit)}catch{}
  update()
 })
 get('reset').onclick=()=>{sliders.forEach(({input},i)=>input.value=bounds[1][i]);update()}
 get('reset').click();get('loading').hidden=true;get('lab').hidden=false
}
fetch('experiment.json').then(r=>r.json()).then(render).catch(()=>get('loading').textContent='Reload to retry model download.')
