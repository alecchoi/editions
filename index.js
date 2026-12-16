'use strict'
// GitHub Pages serves HTML with a ten-minute cache lifetime. Revalidate a
// cached visit against the canonical index without blocking its first paint.
function watchIndex() {
  if (!/^https?:$/.test(location.protocol)) return
  const root = new URL('./', location.href)
  if (location.pathname !== root.pathname || new URLSearchParams(location.search).has('v')) {
    history.replaceState(history.state, '', root.pathname + location.hash)
  }
  // Snapshot before select() changes the active cover. No release counter to
  // maintain when adding a title, removing one, or reordering the collection.
  const signature = doc => JSON.stringify(
    [...doc.querySelectorAll('link[rel="stylesheet"], script[src], nav a[data-site]')]
      .map(el => [el.getAttribute('href') || el.getAttribute('src'), el.dataset.site, el.textContent])
  )
  const current = signature(document)
  let pending = false
  async function check() {
    if (pending || document.hidden) return
    pending = true
    try {
      const response = await fetch(root, {cache:'no-cache'})
      if (!response.ok || response.redirected) return
      const next = document.createElement('template')
      next.innerHTML = await response.text()
      if (next.content.querySelector('nav a[data-site]') && signature(next.content) !== current) {
        location.reload()
      }
    } catch {
      // Keep the working copy if connectivity drops.
    } finally {
      pending = false
    }
  }
  const navigation = performance.getEntriesByType('navigation')[0]
  if (!navigation?.transferSize && navigation?.type !== 'reload') check()
  window.addEventListener('pageshow', event => { if (event.persisted) check() })
  document.addEventListener('visibilitychange', check)
  window.addEventListener('online', check)
}
watchIndex()

const links = [...document.querySelectorAll('nav a')]
const covers = [...document.querySelectorAll('article')]
const sleeve = document.querySelector('#sleeves')
const stack = document.querySelector('.stack')
const info = document.querySelector('dialog')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const byHash = () => Math.max(0, links.findIndex(a => a.dataset.site === location.hash.slice(1)))
let active = -1
function select(index, initial = false) {
  index = (index + links.length) % links.length
  if (active === index) return
  const forward = index === (active + 1) % links.length
  const link = links[index]
  const title = link.textContent
  const start = covers.map(el => getComputedStyle(el).transform)
  covers.forEach((card, i) => {
    const pos = (i - index + links.length) % links.length
    card.dataset.pos = pos < 4 ? pos : 'back'
    links[i].classList.toggle('current', i === index)
    card.getAnimations().forEach(a => a.cancel())
    if (reduce.matches || pos >= 4) return
    const to = getComputedStyle(card).transform
    const frames = initial
      ? [{transform:'translateY(12%) rotate(-12deg) scale(.93)',opacity:0},{transform:to,opacity:1}]
      : [{transform:start[i]}, {transform:to}]
    if (!initial && !pos) {
      frames.splice(1,0,{transform:'translate('+(forward ? '15%, -6%) rotate(13deg)' : '-15%, -5%) rotate(-10deg)')+' scale(1.025)',offset:.28})
    }
    card.animate(frames,{duration:initial?800:630,delay:initial?(3-pos)*60:0,fill:'backwards',easing:'cubic-bezier(.22,.75,.22,1)'})
  })
  active = index
  sleeve.href = link.href
  sleeve.setAttribute('aria-label','Visit '+title)
}
select(byHash(),true)
window.addEventListener('hashchange',()=>select(byHash()))
links.forEach((a,i)=>{
  a.addEventListener('pointerenter',e=>{ if(e.pointerType==='mouse')select(i) })
  a.addEventListener('focus',()=>select(i))
  a.addEventListener('pointerdown',()=>select(i))
})
document.querySelector('#info').onclick = () => info.showModal()
document.querySelector('#close').onclick = () => info.close()
info.onclick = e => {
  const box=info.getBoundingClientRect()
  if(e.target === info && (e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom)) info.close()
}
sleeve.onpointermove = e=>{
  if(reduce.matches || e.pointerType!=='mouse')return
  const rect=sleeve.getBoundingClientRect()
  stack.style.setProperty('--x',(0.5-(e.clientY-rect.top)/rect.height)*14+'deg')
  stack.style.setProperty('--y',((e.clientX-rect.left)/rect.width-.5)*16+'deg')
}
sleeve.onpointerleave = ()=>{ stack.style.removeProperty('--x');stack.style.removeProperty('--y') }

// Keep the last visited title visible below the covers when returning.
function revealTitle(){
  if(!location.hash)return
  const link=links[byHash()]
  if(link.getBoundingClientRect().bottom>innerHeight)link.scrollIntoView({block:'end'})
}
window.addEventListener('load',revealTitle)
