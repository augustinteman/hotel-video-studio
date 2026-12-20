import { QueueClient } from '@vercel/queue'

const queue = new QueueClient()
const origin = 'https://www.elosiastudio.com'

export default queue.handleNodeCallback(async ({nom,email,projet}, meta) => {
  console.info('Projet en traitement', meta.deliveryCount)
  const response = await fetch('https://formsubmit.co/ajax/elosiastudio@gmail.com', {
    method:'POST', redirect:'error', signal:AbortSignal.timeout(150000),
    headers:{Accept:'application/json', Origin:origin, Referer:origin+'/'},
    body:new URLSearchParams({
      nom, email, message:projet, reference:meta.messageId,
      _subject:'Studio Elosia — Nouvelle demande de projet', _template:'table',
      _url:origin+'/'
    })
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || ![true,'true'].includes(result?.success) ||
      /activat|confirm your|verify your|captcha|spam/i.test(result?.message || '')) {
    throw new Error('Transmission non confirmée (' + response.status + ')')
  }
  console.info('Projet transmis')
}, {
  visibilityTimeoutSeconds:210,
  retry: (error, meta) => {
    console.warn('Transmission différée', error.name, meta.deliveryCount)
    return {afterSeconds: Math.min(3600, 60 * 2 ** meta.deliveryCount)}
  }
})
