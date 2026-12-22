// Cloudflare serves the original app and accepts signaling from these Netlify pages.
export const signalHost = 'pocketview-cam.jonslimak.workers.dev'
export const webOrigins = new Set([
  'https://skygaze.co',
  'https://ok.new',
  'https://pocketview--norm4l-nor93-20260316083624.netlify.app'
])
