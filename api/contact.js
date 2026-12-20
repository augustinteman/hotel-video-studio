import { createHash } from 'node:crypto'
import { send } from '@vercel/queue'
import { put, head } from '@vercel/blob'
import { createHmac, randomBytes } from 'node:crypto'

const origin = 'https://www.elosiastudio.com'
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
  const allowed = [origin, 'https://elosiastudio.com']
  if (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL) {
    allowed.push('https://' + process.env.VERCEL_URL)
  }
  const site = req.headers['sec-fetch-site']
  if (site && site !== 'same-origin') return fail(403)
  // Les requêtes JSON du formulaire peuvent arriver sans en-tête Origin.
  // Exiger alors la provenance locale et le référent exact du site.
  if (req.headers.origin !== undefined) {
    if (!allowed.includes(req.headers.origin)) return fail(403)
  } else {
    if (site !== 'same-origin' || !allowed.some(url => req.headers.referer === url + '/')) return fail(403)
  }
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') return fail(415)
  if (Number(req.headers['content-length']) > 16384) return fail(413)
  let data
  try {
    data = req.body
    if (typeof data === 'string') data = JSON.parse(data)
  } catch { return fail(400) }
  if (!data || typeof data !== 'object' || Array.isArray(data) || data._honey ||
      Object.keys(data).some(k => k !== '_honey' && k !== 'submissionId' && !Object.hasOwn(limits, k))) return fail(400)
  for (const [field, max] of Object.entries(limits)) {
    const value = data[field]
    if (typeof value !== 'string' || value.length > max || !value.trim() ||
        /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value)) return fail(400)
  }
  const email = data.email.trim()
  if (/[\r\n<>]/.test(data.nom) || /[\r\n]/.test(data.email) || !emailPattern.test(email)) return fail(400)
  if (!allowRequest(req, res)) return fail(429)

  // Les onglets ouverts avant la mise à jour font encore l'envoi eux-mêmes.
  if (req.headers['x-project-id']) return fail(503, 'refresh')
  if (!Object.hasOwn(data, 'submissionId')) return res.status(200).json({validated:true})
  if (typeof data.submissionId !== 'string' ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(data.submissionId)) return fail(400)

  const fields = { nom:data.nom.trim(), email, projet:data.projet.trim() }
  const id = createHash('sha256').update(JSON.stringify([data.submissionId,fields])).digest('hex')
  const reference = id.slice(0,10).toUpperCase()
  const folder = process.env.VERCEL_ENV === 'production' ? 'demandes' : 'tests'
  const path = folder + '/' + id + '.json'
  const record = { reference, ...fields, createdAt:new Date().toISOString(), status:'pending' }
  try {
    await put(path, JSON.stringify(record), {
      access:'private', contentType:'application/json', ttlDays:30,
      addRandomSuffix:false, allowOverwrite:false, abortSignal:AbortSignal.timeout(4500)
    })
  } catch {
    // Une tentative précédente avec les mêmes données a pu réussir sans réponse.
    try {
      const existing = await head(path, { abortSignal:AbortSignal.timeout(1500) })
      if (existing.pathname !== path) return fail(503,'storage')
    } catch { return fail(503,'storage') }
  }
  try {
    // La file ne transporte qu'un identifiant, jamais de coordonnées.
    await send('demandes-studio-v2', { id }, {
      region:'cdg1', idempotencyKey:id, retentionSeconds:1800, delaySeconds:25
    })
  } catch { return fail(503,'queue') }
  return res.status(202).json({saved:true, reference})
}
