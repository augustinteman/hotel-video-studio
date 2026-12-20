// Les deux pages de contact envoient le même formulaire au studio.
export function setupContact(form) {
  const button = form.querySelector('button[type="submit"]')
  const label = button.querySelector('[data-label]')
  const status = form.querySelector('[role="status"]')
  const fields = ['nom','email','projet'].map(name => form.elements[name])
  let sending = false
  let sent = false
  function notify(message, state) {
    status.dataset.state = state
    status.textContent = message
  }
  function edit() {
    if (sending) return
    sent = false
    button.disabled = false
    label.textContent = 'Envoyer ma demande'
    notify('', '')
  }
  form.addEventListener('input', event => {
    event.target.setCustomValidity('')
    edit()
  })
  form.addEventListener('reset', edit)
  const project = form.elements.projet
  document.querySelectorAll('.cmp a').forEach(link => {
    link.addEventListener('click', () => {
      if (!sending && (!project.value || project.value === project.dataset.suggestion)) {
        const offer = link.closest('.card').querySelector('h3').textContent
        project.dataset.suggestion = project.value = 'Je souhaite en savoir plus sur l’offre « ' + offer + ' ».\n'
        project.dispatchEvent(new Event('input',{bubbles:true}))
      }
    })
  })
  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (sending || sent) return
    for (const field of fields) {
      if (!field.value.trim()) field.setCustomValidity('Merci de remplir ce champ.')
    }
    if (!form.reportValidity()) return
    const data = Object.fromEntries(new FormData(form))
    sending = true
    form.setAttribute('aria-busy','true')
    button.disabled = true
    fields.forEach(field => { field.readOnly = true })
    label.textContent = 'Envoi en cours…'
    notify('', '')
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 22000)
    let diagnostic = 'réseau'
    try {
      const response = await fetch('/api/contact', {
        method:'POST', headers:{'Content-Type':'application/json',Accept:'application/json'},
        body:JSON.stringify(data), signal:controller.signal, redirect:'error',
        referrer:location.origin+'/', referrerPolicy:'same-origin'
      })
      const confirmation = await response.json().catch(() => null)
      diagnostic = String(response.status)
      if (/^(activation|filter|rejected|timeout|connection|service_\d{3})$/.test(confirmation?.code)) {
        diagnostic += ' / ' + confirmation.code
      }
      if (response.status === 429) {
        notify('Plusieurs demandes ont déjà été envoyées. Réessayez dans quelques minutes ou contactez-nous directement par e-mail.', 'error')
      } else if (response.status === 400) {
        notify('Vérifiez votre nom, votre adresse e-mail et la description de votre projet.', 'error')
      } else {
        if (!response.ok || confirmation?.success !== true) throw new Error('Unconfirmed')
        sent = true
        form.reset()
        delete project.dataset.suggestion
        notify('Merci, votre demande a été envoyée au studio. Nous vous répondrons par e-mail.', 'success')
      }
    } catch {
      notify('Envoi non confirmé. Votre texte est conservé ici. Réessayez ou écrivez-nous à elosiastudio@gmail.com. (Réf. ' + diagnostic + ')', 'error')
    } finally {
      clearTimeout(timer)
      form.removeAttribute('aria-busy')
      fields.forEach(field => { field.readOnly = false })
      sending = false
      button.disabled = sent
      label.textContent = sent ? 'Demande envoyée' : 'Envoyer ma demande'
    }
  })
  edit()
}
