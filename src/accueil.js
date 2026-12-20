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
