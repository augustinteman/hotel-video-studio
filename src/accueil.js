const form = document.querySelector('form')
document.querySelectorAll('.cmp a').forEach(link => {
  link.onclick = () => {
    const field = form.elements.projet
    if (!field.value || field.value === field.dataset.suggestion) {
      const offer = link.closest('.card').querySelector('h3').textContent
      field.dataset.suggestion = field.value = 'Je souhaite en savoir plus sur l’offre « ' + offer + ' ».\n'
    }
  }
})
form.onsubmit = event => {
  event.preventDefault()
  const data = new FormData(form)
  const body = data.get('projet') + '\n\n' + data.get('nom') + '\n' + data.get('email')
  location.href = 'mailto:elosiastudio@gmail.com?subject=Projet%20Studio%20Elosia&body=' + encodeURIComponent(body)
}
form.querySelector('button').disabled = false
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('in')
      reveal.unobserve(entry.target)
    }
  })
  document.querySelectorAll('.rv').forEach(element => reveal.observe(element))
  document.documentElement.classList.add('rv-on')
  if (matchMedia('(hover: none)').matches) {
    const highlight = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.target.classList.toggle('lit',entry.isIntersecting))
    }, {rootMargin:'-30% 0px -30% 0px'})
    document.querySelectorAll('.prob .card, .paths .gl, .cmp .card, .promises .card').forEach(card => highlight.observe(card))
  }
}

// Découpe verticale des titres. Les bandes ne sont présentes que pendant le mouvement.
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)')
const titles = [...document.querySelectorAll('main h1, main h2')]
const masthead = document.querySelector('header')
const slices = new Map()
const clamp = value => Math.max(0, Math.min(1, value))

function restoreTitle(title) {
  slices.get(title)?.layer.remove()
  slices.delete(title)
  title.style.removeProperty('opacity')
}

function splitTitle(title, box) {
  const parent = title.parentElement
  const origin = parent.getBoundingClientRect()
  const layer = document.createElement('div')
  layer.className = 'title-bands'
  layer.setAttribute('aria-hidden', 'true')
  layer.style.left = (box.left - origin.left) + 'px'
  layer.style.top = (box.top - origin.top) + 'px'
  layer.style.width = box.width + 'px'
  layer.style.height = box.height + 'px'

  const template = document.createElement('div')
  template.className = title.className + ' band-text'
  template.style.width = box.width + 'px'
  for (const child of title.childNodes) template.append(child.cloneNode(true))

  // Même largeur de coupe et même décalage d’une bande à l’autre que dans la version du 18 décembre.
  const step = Math.max(6, Math.round(26 * Math.min(innerWidth / 1440, innerHeight / 900)))
  const label = title.textContent
  let seed = label.length * 7 + label.charCodeAt(0)
  const parts = []
  for (let x = 0; x < box.width; x += step) {
    const mask = document.createElement('div')
    mask.style.left = x + 'px'
    mask.style.width = step + 'px'
    const part = template.cloneNode(true)
    part.style.left = -x + 'px'
    mask.append(part)
    layer.append(mask)
    seed = (seed * 9301 + 49297) % 233280
    parts.push({ part, delay: seed / 233280 })
  }
  parent.append(layer)
  title.style.opacity = '0'
  const state = { layer, parts }
  slices.set(title, state)
  return state
}

let frame = 0
let opening = null
let lastMove = -Infinity
let motionStart = -Infinity
function drawTitles(now) {
  frame = 0
  if (motionPreference.matches) return
  // Si le défilement s'arrête sur un titre, on achève sa recomposition.
  const settle = clamp((now - lastMove - 115) / 280)
  const strength = clamp((now - motionStart + 10) / 85) * (1 - settle) ** 2
  if (opening === null && settle === 1) {
    for (const title of slices.keys()) restoreTitle(title)
    return
  }
  const headerBottom = masthead.getBoundingClientRect().bottom
  const boxes = titles.map(title => title.getBoundingClientRect())
  for (const [i, title] of titles.entries()) {
    const box = boxes[i]
    if (!box.width || box.top >= innerHeight || box.bottom <= headerBottom) {
      if (slices.has(title)) restoreTitle(title)
      continue
    }
    const above = (box.bottom - headerBottom) / (box.height + 16)
    const below = (innerHeight - box.top) / (box.height + Math.min(100, innerHeight * .11))
    const intro = i === 0 && opening !== null
    const progress = intro ? (now - opening) / 590 : Math.min(above, below)
    if (progress >= 1 || (!intro && settle === 1)) {
      if (slices.has(title)) restoreTitle(title)
      continue
    }
    const direction = !intro && above < below ? -1 : 1
    const {parts} = slices.get(title) || splitTitle(title, box)
    const stagger = intro ? 260 / 590 : .4
    for (const {part, delay} of parts) {
      const t = clamp((progress - delay * stagger) / (1 - stagger))
      const y = direction * (box.height + 6) * (1 - t) ** 2 * (intro ? 1 : strength)
      part.style.transform = 'translate3d(0,' + y.toFixed(2) + 'px,0)'
    }
  }
  if (opening !== null && now - opening >= 590) opening = null
  if (opening !== null || (slices.size && settle < 1)) scheduleTitles()
}

function scheduleTitles() {
  if (!frame && !motionPreference.matches) frame = requestAnimationFrame(drawTitles)
}
function resetTitles() {
  for (const title of slices.keys()) restoreTitle(title)
  scheduleTitles()
}
motionPreference.addEventListener('change', () => {
  opening = null
  resetTitles()
})
addEventListener('scroll', () => {
  const now = performance.now()
  if (now - lastMove > 115) {
    const remaining = (1 - clamp((now - lastMove - 115) / 280)) ** 2
    motionStart = now - remaining * 85
  }
  lastMove = now
  opening = null
  scheduleTitles()
}, { passive:true })
addEventListener('resize', resetTitles)
addEventListener('pageshow', resetTitles)
document.fonts.ready.then(resetTitles)
if (!motionPreference.matches && !location.hash && scrollY === 0) opening = performance.now()
scheduleTitles()
