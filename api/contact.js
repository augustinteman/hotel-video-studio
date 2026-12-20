import { createHmac, randomBytes } from 'node:crypto'

const origin = 'https://www.elosiastudio.com'
const endpoint = 'https://formsubmit.co/ajax/elosiastudio@gmail.com'
const limits = { nom:120, email:254, projet:1600 }
const emailPattern = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i

// Compteur éphémère par instance, sans enregistrer l'adresse IP ni le message.
const key = randomBytes(32)
const counts = new Map()
const windowMs = 10 * 60 * 1000
let resetAt = 0
function allowRequest(req, res) {
  const ip = req.headers['x-forwarded-for']?.split(',')[0].trim()
  if (!ip) return true
  const now = Date.now()
  if (now >= resetAt) {
    counts.clear()
    resetAt = now + windowMs
  }
  const id = createHmac('sha256', key).update(ip).digest('hex')
  const count = counts.get(id) || 0
  if (count >= 5 || (!count && counts.size >= 10000)) {
    res.setHeader('Retry-After', String(Math.ceil((resetAt - now) / 1000)))
    return false
  }
  counts.set(id, count + 1)
  return true
}

export default async function handler(req, res) {
  // Les journaux n'incluent ni la saisie du client, ni la réponse brute du prestataire.
  function fail(status, code = 'request') {
    if (req.method === 'POST') console.warn('Contact', status, code)
    return res.status(status).json({success:false, code})
  }
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return fail(405)
  }
  if (![origin,'https://elosiastudio.com'].includes(req.headers.origin) ||
      (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')) return fail(403)
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') return fail(415)
  if (Number(req.headers['content-length']) > 16384) return fail(413)
  let data
  try {
    data = req.body
    if (typeof data === 'string') data = JSON.parse(data)
  } catch { return fail(400) }
  if (!data || typeof data !== 'object' || Array.isArray(data) || data._honey ||
      Object.keys(data).some(k => k !== '_honey' && !Object.hasOwn(limits, k))) return fail(400)
  for (const [field, max] of Object.entries(limits)) {
    const value = data[field]
    if (typeof value !== 'string' || value.length > max || !value.trim() ||
        /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value)) return fail(400)
  }
  const nom = data.nom.trim()
  const email = data.email.trim()
  const projet = data.projet.trim()
  if (/[\r\n<>]/.test(data.nom) || /[\r\n]/.test(data.email) || !emailPattern.test(email)) return fail(400)
  if (!allowRequest(req, res)) return fail(429)

  // Le serveur fixe le destinataire, l'objet et les champs transmis au prestataire.
  try {
    const result = await fetch(endpoint, {
      method:'POST', redirect:'error', signal:AbortSignal.timeout(16000),
      headers:{'Content-Type':'application/json', Accept:'application/json', Referer:origin+'/', Origin:origin},
      body:JSON.stringify({
        nom, email, message:projet,
        _subject:'Studio Elosia — Nouvelle demande de projet',
        _template:'table', _replyto:email
      })
    })
    const reply = await result.json().catch(() => null)
    if (!result.ok || !reply) return fail(502, 'service_' + result.status)
    const message = String(reply.message ?? '')
    if (/activat|confirm your|verify your/i.test(message)) return fail(502, 'activation')
    if (/captcha|spam/i.test(message)) return fail(502, 'filter')
    if (![true,'true'].includes(reply.success)) return fail(502, 'rejected')
    return res.status(200).json({success:true})
  } catch (error) {
    return fail(502, error.name === 'TimeoutError' ? 'timeout' : 'connection')
  }
}
