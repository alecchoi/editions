'use strict'
const get=id=>document.getElementById(id)
const clock=n=>{
 n=Math.round(n)
 return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].slice(n<3600?1:0).map((v,i)=>i?String(v).padStart(2,'0'):v).join(':')
}
function render({races,sensor}){
 let unit='mi',idx=2
 try{if(localStorage.getItem('stride-unit')==='km')unit='km'}catch{}
 const buttons=document.querySelectorAll('.targets button')
 const units=document.querySelectorAll('[data-unit]')
 const val=id=>Number(get(id).value)
 const infer=(m,x)=>m.weights.reduce((v,w,i)=>v+w*x[i],m.bias)
 function display(id,out,text){
  get(out).textContent=text
  get(id).setAttribute('aria-valuetext',text)
 }
 function meters(id,labels,values,suffix){
  get(id).innerHTML=labels.map((l,i)=>'<div class="meter"><span>'+l+'</span><b>'+values[i].toFixed(1)+suffix+'</b></div><div class="bar"><i style="width:'+values[i]/Math.max(...values)*100+'%"></i></div>').join('')
 }
 get('track').innerHTML=Array.from({length:18},(_,i)=>'<rect x="'+(10+i*7)+'" y="-110" width="'+(380-i*14)+'" height="'+(478-i*14)+'" rx="'+(190-i*7)+'" fill="none" stroke="'+(i===5?'#d4fc58':'#6778ff')+'" stroke-width="'+(i===5?4:1.6)+'"/>').join('')
 function update(){
  const m=races[idx],factor=unit==='mi'?1.609344:1
  const miles=1.609344/factor
  const distance=v=>Number((v*miles).toFixed(1))+' '+unit
  const time=val('time'),typical=val('volume'),peak=val('peak')
  const x=[Math.log(time),Math.log(typical),Math.log(peak/typical),+get('tempo').checked,+get('speed').checked]
  const seconds=time*Math.pow(m.km/m.base,1.06)*Math.exp(infer(m,x))
  display('time','timeVal',clock(time))
  display('volume','vol',distance(typical))
  display('peak','max',distance(peak))
  get('finish').textContent=clock(seconds)
  get('split').textContent=clock(seconds/m.km*factor)+' / '+unit+' · '+Number((m.km/factor).toFixed(1))+' '+unit
  get('err').textContent=clock(m.scores[2])+' (min:sec)'
  get('race').textContent=buttons[idx].textContent
  get('sample').textContent=m.n+' runners for training · '+m.test+' different runners for testing. Lower error is better.'
  meters('bench',['Riegel formula','Race time only','Race + training'],m.scores,' s')
  get('gain').textContent='Including training reduced average error by '+(m.scores[1]-m.scores[2]).toFixed(1)+' seconds versus the race-only regression.'
  units.forEach(b=>b.setAttribute('aria-pressed',unit===b.dataset.unit))
  display('hr','bpm',val('hr')+' bpm')
  display('cad','spm',val('cad')+' steps/min')
  get('sensor').textContent=clock(infer(sensor,[val('hr'),val('cad')])/miles)+' / '+unit
  meters('scores',['Mean pace','Heart rate','HR + cadence'],sensor.scores.map(s=>s/miles),' s/'+unit)
  get('wearTest').textContent='Trained on the first '+sensor.n+' eligible runs and tested on the next '+sensor.test+'.'
 }
 function choose(i){
  const before=races[idx].base,base=races[i].base
  const t=get('time'),old=val('time')
  idx=i
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
  t.min=base===5?900:1900;t.max=base===5?2400:4800
  if(before!==base)t.value=Math.round(old*(base/before)**1.06/5)*5
  get('ref').textContent='Known '+base+'K time'
  update()
 }
 buttons.forEach((b,i)=>b.onclick=()=>choose(i))
 units.forEach(b=>b.onclick=()=>{
  unit=b.dataset.unit
  try{localStorage.setItem('stride-unit',unit)}catch{}
  update()
 })
 for(const input of document.querySelectorAll('input'))input.oninput=()=>{
  if(val('volume')>val('peak')){
   if(input.id==='volume')get('peak').value=val('volume')
   else get('volume').value=val('peak')
  }
  update()
 }
 ;['hr','cad'].forEach((id,j)=>{
  get(id).min=sensor.limits[0][j]
  get(id).max=sensor.limits[1][j]
  get(id).value=(sensor.limits[0][j]+sensor.limits[1][j])/2
 })
 get('reset').onclick=()=>{
  get('time').value=races[idx].base===5?1500:3125
  get('volume').value=30;get('peak').value=40
  get('tempo').checked=true;get('speed').checked=false;update()
 }
 choose(idx);get('reset').click()
 get('loading').hidden=true;get('lab').hidden=false
 if(location.hash==='#wear'||location.hash==='#report')get(location.hash.slice(1)).scrollIntoView()
}
fetch('./race.json').then(r=>r.json()).then(render).catch(()=>get('loading').textContent='Could not load the race model. Please reload.')
