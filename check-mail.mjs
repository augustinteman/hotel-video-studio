import { list, get } from '@vercel/blob'
import { notify } from './api/notify.js'
import assert from 'node:assert/strict'
if (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'fix/notification-studio') {
  const prior = await list({prefix:'tests/23bfc7d989',limit:1})
  const path = prior.blobs[0].pathname
  const read = async () => new Response((await get(path,{access:'private', useCache:false})).stream).json()
  const record = await read()
  if(record.reference !== '23BFC7D989' || record.email !== 'elosiastudio@gmail.com') throw new Error('Invalid test')
  console.log('CONTACT_START', record.reference, record.status)
  const id = path.slice(6,-5)
  await notify({id},{deliveryCount:1})
  const sent = await read()
  assert.equal(sent.status,'accepted')
  await notify({id},{deliveryCount:2})
  assert.equal((await read()).acceptedAt,sent.acceptedAt)
  console.log('CONTACT_DELIVERY_OK',sent.reference,sent.status)
}