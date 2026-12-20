// Les deux pages de contact envoient le même formulaire au studio.
export function setupContact(form) {
  const button = form.querySelector('button[type="submit"]')
  const label = button.querySelector('[data-label]')
  const status = form.querySelector('[role="status"]')
  const fields = ['nom','email','projet'].map(name => form.elements[name])
  let sending = false
  let sent = false
  function notify(message, state) {
    delete status.dataset.reason
    status.dataset.state = state
    status.textContent = message
    if (message && form.getBoundingClientRect().bottom > 0 && form.getBoundingClientRect().top < innerHeight) status.scrollIntoView({block:'nearest',behavior:'instant'})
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
    const timer = setTimeout(() => controller.abort(), 125000)
    const slow = setTimeout(() => {
      status.textContent = 'Vérification en cours. Merci de garder cette page ouverte.'
    }, 5000)
    let diagnostic = 'réseau'
    try {
      const response = await fetch('/api/contact', {
        method:'POST', keepalive:true, headers:{'Content-Type':'application/json',Accept:'application/json'},
        body:JSON.stringify(data), signal:controller.signal, redirect:'error',
        referrer:location.origin+'/', referrerPolicy:'same-origin'
      })
      diagnostic = 'validation ' + response.status
      if (response.status === 429) {
        notify('Plusieurs demandes ont déjà été envoyées. Réessayez dans quelques minutes ou contactez-nous directement par e-mail.', 'error')
      } else if (response.status === 400) {
        notify('Vérifiez votre nom, votre adresse e-mail et la description de votre projet.', 'error')
      } else {
        if (!response.ok || (await response.json()).validated !== true) throw new Error('Validation')
        // Mode AJAX documenté par FormSubmit. Seuls les trois champs affichés et
        // les options fixes du studio sont envoyés, sans cookie ni URL de navigation.
        diagnostic = 'connexion'
        const pending = fetch('https://formsubmit.co/ajax/elosiastudio@gmail.com', {
          method:'POST', keepalive:true, credentials:'omit', referrerPolicy:'origin', redirect:'error',
          signal:controller.signal, headers:{Accept:'application/json'},
          body:new URLSearchParams({
            nom:data.nom.trim(), email:data.email.trim(), message:data.projet.trim(),
            _subject:'Studio Elosia — Nouvelle demande de projet', _template:'table',
            _url:'https://www.elosiastudio.com/'
          })
        })
        clearTimeout(slow)
        label.textContent = 'Envoi lancé'
        status.dataset.state = 'pending'
        status.textContent = 'keepalive' in Request.prototype
          ? 'Vous pouvez fermer cet onglet. L’envoi se poursuit en arrière-plan. Pour voir la confirmation, restez sur cette page.'
          : 'Envoi en cours. Gardez cette page ouverte jusqu’à la confirmation.'
        const receipt = await pending
        diagnostic = 'transmission ' + receipt.status
        const result = await receipt.json().catch(() => null)
        const detail = String(result?.message ?? '')
        if (/activat|confirm your|verify your/i.test(detail)) diagnostic = 'activation'
        else if (/captcha|spam/i.test(detail)) diagnostic = 'filtrage'
        if (!receipt.ok || ![true,'true'].includes(result?.success) ||
            diagnostic === 'activation' || diagnostic === 'filtrage') throw new Error('Unconfirmed')
        sent = true
        form.reset()
        delete project.dataset.suggestion
        notify('Votre demande a été envoyée au studio. Vous pouvez fermer cette page. Nous vous répondrons par e-mail.', 'success')
      }
    } catch {
      // Ne pas relancer automatiquement un envoi qui pourrait être parvenu au studio.
      notify('Nous n’avons pas reçu de confirmation. Votre demande peut déjà être arrivée. Pour éviter un doublon, contactez-nous au ', 'error')
      const phone = document.createElement('a')
      phone.href = 'tel:+33782745768'
      phone.textContent = '07 82 74 57 68'
      phone.style.textDecoration = 'underline'
      status.append(phone, ' ou à elosiastudio@gmail.com.')
      status.dataset.reason = diagnostic
      if (form.getBoundingClientRect().bottom > 0) status.scrollIntoView({block:'nearest',behavior:'instant'})
    } finally {
      clearTimeout(slow)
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
