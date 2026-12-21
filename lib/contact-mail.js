import { Sandbox } from '@vercel/sandbox'

// Le processus éphémère ne reçoit que le courrier à transmettre. Ni identifiants
// du stockage, ni code issu des champs du visiteur, ni destinataire modifiable.
const program = `
import { readFile } from 'node:fs/promises'
const body = await readFile('contact.json', 'utf8')
const site = 'https://www.elosiastudio.com/'
const response = await fetch('https://formsubmit.co/ajax/elosiastudio@gmail.com', {
  method:'POST', redirect:'error', signal:AbortSignal.timeout(145000),
  headers:{ Accept:'application/json', 'Content-Type':'application/json', Origin:new URL(site).origin, Referer:site },
  body
})
const result = await response.json().catch(() => null)
const accepted = response.ok && [true,'true'].includes(result?.success) &&
  !/activat|confirm your|verify your|captcha|spam/i.test(result?.message || '')
console.log(JSON.stringify({ status:response.status, accepted }))
`

export async function deliver({nom, email, projet, reference}) {
  const box = await Sandbox.create({
    region:'cdg1', persistent:false, timeout:165000,
    networkPolicy:{allow:['formsubmit.co']}
  })
  try {
    const body = JSON.stringify({
      nom, email, message:projet, reference,
      _subject:'Studio Elosia — Nouvelle demande de projet · ' + reference,
      _template:'table', _url:'https://www.elosiastudio.com/'
    })
    await box.writeFiles([
      {path:'send.mjs', content:Buffer.from(program)},
      {path:'contact.json', content:Buffer.from(body)}
    ])
    const command = await box.runCommand('node', ['send.mjs'])
    if (command.exitCode !== 0) throw new Error('Mail service unavailable')
    return JSON.parse(await command.stdout())
  } finally {
    await box.stop().catch(() => console.warn('Contact isolation timeout'))
  }
}
