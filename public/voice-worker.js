// pico2wave.js (Apache 2.0), SVOX Pico © 2008–2009 SVOX AG and
// © 2009 The Android Open Source Project. See /pico2wave-license.txt.
importScripts('/pico2wave.js')

self.onmessage = ({ data: { id, message } }) => {
  // Accept plain speech only. Never interpret message text as flags or markup.
  const text = message.slice(0, 240).replace(/[<>\x00-\x1f]/g, ' ').trim()
  if (!text) return self.postMessage({ id })
  Pico2wave({
    arguments: ['--wave=voice.wav', '--lang=en-US', '--', text],
    print: () => {},
    printErr: () => {}
  }).then(module => {
    const wav = module.FS.readFile('voice.wav')
    self.postMessage({ id, wav }, [wav.buffer])
  })
}
