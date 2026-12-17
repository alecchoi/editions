// Presentation only. The model scripts own all inputs, predictions and scores.
(() => {
  const lab = document.querySelector('#lab')
  const finish = document.querySelector('#finish')
  const track = document.querySelector('#track')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const lanes = Array.from({length:5}, (_,i) =>
    '<rect x="'+(6+i*5)+'" y="'+(6+i*5)+'" width="'+(184-i*10)+'" height="'+(90-i*10)+'" rx="'+(45-i*5)+'" pathLength="100"/>')
  function layout(){
    if(lab.hidden) return
    ready.disconnect()
    track.setAttribute('viewBox','0 0 196 102')
    track.innerHTML = lanes.join('') + lanes[2].replace('<rect','<rect class="lap"')
    const lap = track.lastElementChild
    const dial = document.createElement('i')
    dial.className='dial'
    dial.setAttribute('aria-hidden','true')
    document.querySelector('.forecast small').prepend(dial)
    const ranges = [...lab.querySelectorAll('.top input[type=range]')]
    // A decorative lap represents the mean position of the training sliders.
    function draw(){
      dial.style.setProperty('--seconds',6*Number(finish.textContent.split(':').pop())+'deg')
      const fraction = ranges.reduce((sum,r)=>sum+(+r.value-Number(r.min || 0))/(Number(r.max || 100)-Number(r.min || 0)),0)/ranges.length
      lap.style.strokeDasharray = (100*fraction)+' 100'
    }
    draw()
    lab.addEventListener('input',draw)
    lab.addEventListener('click',draw)
    let previous = finish.textContent
    let flip
    new MutationObserver(()=>{
      draw()
      if(previous===finish.textContent) return
      previous=finish.textContent
      if(reduced.matches || !finish.animate) return
      flip?.cancel()
      flip=finish.animate([{transform:'translateY(-.06em) rotateX(20deg)'},{transform:'none'}],
        {duration:220,easing:'ease-out'})
    }).observe(finish,{childList:true,characterData:true,subtree:true})
    if(!('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting){
        entry.target.classList.add('printed')
        observer.unobserve(entry.target)
      }
    })
    document.querySelectorAll('.grids,.scatter,.history,#wear').forEach(section=>observer.observe(section))
  }
  const ready = new MutationObserver(layout)
  ready.observe(lab,{attributes:true,attributeFilter:['hidden']})
  layout()
})()
