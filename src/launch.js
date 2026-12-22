// Only counters reach D1. The ephemeral call ID stays on the signaling socket.
export function count(env, site, event) {
  const sql = event === 'attempt'
    ? "INSERT INTO daily(day,site,attempts) VALUES(date('now'),?,1) ON CONFLICT(day,site) DO UPDATE SET attempts=attempts+1"
    : "INSERT INTO daily(day,site,streams,relayed) VALUES(date('now'),?,1,?) ON CONFLICT(day,site) DO UPDATE SET streams=streams+1,relayed=relayed+excluded.relayed"
  const args = event === 'attempt' ? [site] : [site, Number(event === 'relay')]
  return env.COUNTS.prepare(sql).bind(...args).run().catch(() => console.warn('Daily count unavailable'))
}

// Atomic across rooms. This limits new credentials, not the amount a relay can carry.
export async function relayServers(env, site) {
  if (!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN || !env.COUNTS) return []
  const limit = site === 'production' ? Number(env.RELAY_DAILY_LIMIT) : 4
  if (!Number.isSafeInteger(limit) || limit <= 0) return []
  try {
    const grant = await env.COUNTS.prepare(
      "INSERT INTO daily(day,site,grants) VALUES(date('now'),?,1) ON CONFLICT(day,site) DO UPDATE SET grants=grants+1 WHERE grants<? RETURNING grants"
    ).bind(site, limit).first()
    if (!grant) return []
    const result = await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/' + env.TURN_KEY_ID + '/credentials/generate-ice-servers', {
      method: 'POST', signal: AbortSignal.timeout(4000),
      headers: { Authorization: 'Bearer ' + env.TURN_KEY_API_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ttl: 3600 })
    })
    if (!result.ok) return []
    const { iceServers } = await result.json()
    // Use the managed TURN routes only. STUN stays available independently.
    return iceServers.flatMap(({ urls, username, credential }) => {
      const routes = [urls].flat().filter(url => /^turns?:turn\.cloudflare\.com:(3478|5349|443|80)(\?|$)/.test(url))
      return routes.length && username && credential ? [{ urls:routes, username, credential }] : []
    })
  } catch {
    return []
  }
}
