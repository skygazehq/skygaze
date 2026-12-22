import { validKey } from './identity.js'

// iOS copies cookies into a new Home Screen app, but not localStorage.
// Only a short-lived, single-use phone ticket goes in the cookie.
const secure = location.protocol === 'https:'
const name = secure ? '__Host-ok-install' : 'ok-install-dev'
const attributes = '; Path=/; SameSite=Strict' + (secure ? '; Secure' : '')

export function readInstall() {
  try {
    const item = document.cookie.split('; ').find(part => part.startsWith(name + '='))
    if (!item) return
    const parts = item.slice(name.length + 1).split('.')
    if (parts.length === 2 && parts.every(validKey)) return { id: parts[0], code: parts[1] }
  } catch { /* A browser that blocks cookies can still pair by QR. */ }
}

export function saveInstall(id, code, lifetime) {
  if (!validKey(id) || !validKey(code) || !Number.isFinite(lifetime) || lifetime <= 0) return
  try {
    document.cookie = name + '=' + id + '.' + code + attributes + '; Max-Age=' + Math.floor(lifetime / 1000)
  } catch { /* Keep the browser pairing even if cookies are blocked. */ }
}

export function clearInstall(id) {
  if (readInstall()?.id !== id) return
  try {
    document.cookie = name + '=' + attributes + '; Max-Age=0'
  } catch { /* Revocation is enforced by the server. */ }
}
