import { Capacitor, registerPlugin, SystemBars } from '@capacitor/core'

export const native = Capacitor.isNativePlatform()
export const webOrigin = 'https://secret-santaclaus.vercel.app'
const ThemeBars = native ? registerPlugin('ThemeBars') : null

export async function setNativeTheme(light) {
  if (!native) return
  const style = light ? 'LIGHT' : 'DARK'
  await SystemBars.setStyle({ style }).catch(() => {})
  await ThemeBars?.setTheme({ light }).catch(() => {})
}

export function isShareCanceled(err) {
  return err?.name === 'AbortError' || /\bcancel(?:l)?ed\b/i.test(err?.message ?? '')
}

export function revealLink(id) {
  return new URL('/reveal/' + encodeURIComponent(id), native ? webOrigin : window.location.origin)
    .href
}

export function tap() {
  if (native)
    import('@capacitor/haptics')
      .then(({ Haptics, ImpactStyle }) => Haptics.impact({ style: ImpactStyle.Light }))
      .catch(() => {})
}

export async function sendLink(url) {
  const title = 'Your Secret Santa draw'
  if (native) {
    const { Share } = await import('@capacitor/share')
    await Share.share({ title, url })
  } else await navigator.share({ title, url })
}

export async function savePdf(pdf, name) {
  const clean = name.replace(/[^\p{L}\p{M}\p{N}-]+/gu, '_')
  const stem = Array.from(clean).slice(0, 60).join('').replace(/^[-_]+|[-_]+$/g, '')
  const filename = (stem || 'Group') + '-Secret-Santa.pdf'
  if (!native) return pdf.save(filename, { returnPromise: true })
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([
    import('@capacitor/filesystem'),
    import('@capacitor/share'),
  ])
  const data = pdf.output('datauristring').split(',')[1]
  const { uri } = await Filesystem.writeFile({
    directory: Directory.Cache,
    path: 'cards/' + filename,
    data,
    recursive: true,
  })
  await Share.share({ title: filename, files: [uri] })
}

export function exchangePath(url) {
  try {
    const link = new URL(url)
    if (link.origin === webOrigin && /^\/(reveal|share)\/[\w-]+$/.test(link.pathname))
      return link.pathname
  } catch {
    /* A pasted link can be incomplete. */
  }
  return null
}
