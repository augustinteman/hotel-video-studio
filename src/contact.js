// Les deux pages de contact envoient le même formulaire au studio.
export function setupContact(form) {
  const button = form.querySelector('button[type="submit"]')
  const label = button.querySelector('[data-label]')
  const status = form.querySelector('[role="status"]')
  const fields = ['nom','email','projet'].map(name => form.elements[name])
  let sending = false
  let sent = false
  // Même identifiant en cas de réponse perdue ou de nouvelle tentative.
  let submissionId
  function notify(message, state) {
    delete status.dataset.reason
    status.dataset.state = state
    status.textContent = message
    if (message && form.getBoundingClientRect().bottom > 0 && form.getBoundingClientRect().top < innerHeight) status.scrollIntoView({block:'nearest',behavior:'instant'})
  }
  function edit() {
    if (sending) return
    sent = false
    submissionId = undefined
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
    submissionId ||= crypto.randomUUID()
    const body = JSON.stringify({ ...Object.fromEntries(new FormData(form)), submissionId })
    sending = true
    form.setAttribute('aria-busy','true')
    button.disabled = true
    fields.forEach(field => { field.readOnly = true })
    label.textContent = 'Enregistrement…'
    notify('', '')
    const slow = setTimeout(() => {
      notify('Enregistrement en cours. Gardez cette page ouverte encore un instant.', 'pending')
    }, 2500)
    try {
      let receipt
      for (let attempt = 0; attempt < 2; attempt++) {
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), 6500)
        try {
          const response = await fetch('/api/contact', {
            method:'POST', keepalive:true, headers:{'Content-Type':'application/json',Accept:'application/json'},
            body, signal:controller.signal, redirect:'error',
            referrer:location.origin+'/', referrerPolicy:'same-origin'
          })
          if (response.status === 429) {
            notify('Trop de tentatives. Réessayez dans quelques minutes ou écrivez-nous à elosiastudio@gmail.com.', 'error')
            return
          }
          if (response.status === 400) {
            notify('Vérifiez votre nom, votre adresse e-mail et la description de votre projet.', 'error')
            return
          }
          if (response.status !== 202) throw new Error('Enregistrement non confirmé')
          const result = await response.json()
          if (result.saved !== true || !/^[A-F0-9]{10}$/.test(result.reference)) throw new Error('Reçu manquant')
          receipt = result.reference
          break
        } catch (error) {
          if (attempt || !navigator.onLine) throw error
          await new Promise(resolve => setTimeout(resolve, 350))
        } finally {
          clearTimeout(timer)
        }
      }
      sent = true
      form.reset()
      delete project.dataset.suggestion
      notify('Merci, votre demande est enregistrée. Vous pouvez fermer cette page. Nous vous répondrons par e-mail. Réf. ' + receipt, 'success')
    } catch {
      notify('Enregistrement non confirmé. Votre texte est conservé sur cette page. Réessayez ou écrivez-nous à ', 'error')
      const link = document.createElement('a')
      link.href = 'mailto:elosiastudio@gmail.com'
      link.textContent = 'elosiastudio@gmail.com'
      link.style.textDecoration = 'underline'
      status.append(link, '.')
    } finally {
      clearTimeout(slow)
      form.removeAttribute('aria-busy')
      fields.forEach(field => { field.readOnly = false })
      sending = false
      button.disabled = sent
      label.textContent = sent ? 'Demande enregistrée' : 'Envoyer ma demande'
    }
  })
  edit()
}
