const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('')
export const randomKey = () => hex(crypto.getRandomValues(new Uint8Array(16)))
export const validKey = key => typeof key === 'string' && /^[a-f0-9]{32}$/.test(key)
export async function fingerprint(secret) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))
  return hex(new Uint8Array(digest)).slice(0, 32)
}
