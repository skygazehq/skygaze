import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { count, relayServers } from './src/launch.js'

function counters() {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync('schema.sql', 'utf8'))
  const COUNTS = {
    prepare: sql => ({
      bind: (...args) => ({
        run: async () => db.prepare(sql).run(...args),
        first: async () => db.prepare(sql).get(...args)
      })
    })
  }
  return { db, env:{ COUNTS, RELAY_DAILY_LIMIT:'2', TURN_KEY_ID:'example', TURN_KEY_API_TOKEN:'test' } }
}

test('statistics are daily totals with no user records', async () => {
  const { db, env } = counters()
  for (const event of ['attempt','attempt','direct','relay']) await count(env,'production',event)
  await count(env,'preview','attempt')
  const rows = db.prepare('SELECT * FROM daily ORDER BY site').all()
  assert.equal(rows.length, 2)
  const { day, ...total } = rows[1]
  assert.deepEqual(total, {site:'production', attempts:2, streams:2, relayed:1, grants:0})
})

test('no key, unavailable accounting, or zero allowance denies relay access', async t => {
  const {env} = counters()
  const fetch = t.mock.method(globalThis,'fetch', async () => Response.error())
  for (const override of [{TURN_KEY_ID:''},{TURN_KEY_API_TOKEN:''},{COUNTS:null},{RELAY_DAILY_LIMIT:'0'}]) {
    assert.deepEqual(await relayServers({...env,...override},'production'),[])
  }
  assert.equal(fetch.mock.callCount(),0)
})

test('server keys stay private, blocked ports are filtered, and concurrent requests respect the daily limit', async t => {
  const {db,env} = counters()
  const fetch = t.mock.method(globalThis,'fetch',async (url, options) => {
    assert.equal(JSON.parse(options.body).ttl,3600)
    assert.equal(options.headers.Authorization,'Bearer test')
    return Response.json({ iceServers:[
      {urls:['stun:stun.cloudflare.com:3478']},
      {urls:['turn:turn.cloudflare.com:53?transport=udp','turns:turn.cloudflare.com:443?transport=tcp'],
       username:'temporary',credential:'short-lived', extra:'private'}
    ] })
  })
  const results = await Promise.all(Array.from({length:5},()=>relayServers(env,'production')))
  assert.equal(fetch.mock.callCount(),2)
  assert.equal(results.filter(items=>items.length).length,2)
  assert.deepEqual(results[0],[{urls:['turns:turn.cloudflare.com:443?transport=tcp'],username:'temporary',credential:'short-lived'}])
  assert.equal(db.prepare('SELECT grants FROM daily').get().grants,2)
})
