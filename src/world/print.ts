// Print the currently laid-out HTML once, when the sheet leaves the stack.
// Read the browser's line breaks, colours and type rather than keeping a
// second copy of the projects (or a set of screenshots for each language).
export function printSheet(face: HTMLElement, aspect: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = Math.round(canvas.width * aspect)
  const c = canvas.getContext('2d')!
  const transform = face.style.transform
  face.style.transform = 'none'
  const box = face.getBoundingClientRect()
  const w = box.width, h = box.height
  c.scale(canvas.width / w, canvas.height / h)
  const style = getComputedStyle(face)
  const ink = style.color
  c.fillStyle = style.getPropertyValue('--paper').trim()
  c.fillRect(0, 0, w, h)

  const art = face.querySelector<HTMLElement>('.sheet__art')!
  const img = art.querySelector('img')!
  const rect = art.getBoundingClientRect()
  const aw = rect.width, ah = rect.height
  c.save()
  c.translate(rect.left - box.left, rect.top - box.top)
  c.beginPath()
  c.roundRect(0, 0, aw, ah, w * .01)
  c.clip()
  c.fillStyle = style.getPropertyValue('--art').trim()
  c.fillRect(0, 0, aw, ah)
  const wash = c.createLinearGradient(0, 0, aw, ah)
  wash.addColorStop(0, '#fff4')
  wash.addColorStop(.7, 'transparent')
  wash.addColorStop(1, '#25173225')
  c.fillStyle = wash
  c.fillRect(0, 0, aw, ah)
  c.lineWidth = .0017 * w
  c.strokeStyle = '#211d3026'
  for (let r = w * .04; r < Math.hypot(aw, ah) / 2; r += w * .0415) {
    c.beginPath()
    c.arc(aw / 2, ah / 2, r, 0, 2 * Math.PI)
    c.stroke()
  }
  c.save()
  c.translate(aw * .5, ah * .85)
  c.scale(aw * .47, ah * .13)
  const shade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  shade.addColorStop(0, '#11101e8c')
  shade.addColorStop(1, '#11101e00')
  c.fillStyle = shade
  c.fillRect(-1, -1, 2, 2)
  c.restore()
  const size = Math.min(aw, ah)
  if (img.naturalWidth) c.drawImage(img, (aw - size) / 2, (ah - size) / 2, size, size)
  c.restore()

  c.fillStyle = ink
  c.textBaseline = 'middle'
  const range = document.createRange()
  for (const el of face.querySelectorAll<HTMLElement>('header span, h3, p')) {
    const css = getComputedStyle(el)
    c.font = css.fontWeight + ' ' + css.fontSize + ' ' + css.fontFamily
    c.letterSpacing = css.letterSpacing
    const node = (el.querySelector('a') ?? el).firstChild!
    const text = node.textContent!
    let start = 0
    // Draw whole lines to keep kerning intact. A new rect marks a wrap.
    for (const word of text.matchAll(/\S+/g)) {
      range.setStart(node, start)
      range.setEnd(node, word.index + word[0].length)
      if (range.getClientRects().length === 1) continue
      draw(start, word.index)
      start = word.index
    }
    const last = draw(start, text.length)
    function draw(a: number, b: number) {
      range.setStart(node, a)
      range.setEnd(node, b)
      const r = range.getBoundingClientRect()
      const line = text.slice(a, b).trimEnd()
      c.fillText(css.textTransform === 'uppercase' ? line.toUpperCase() : line,
        r.left - box.left, r.top - box.top + r.height / 2)
      return r
    }
    if (el.querySelector('a')) {
      const length = w * .039
      const x = last.right - box.left + w * .024, y = last.top - box.top + last.height * .63
      c.lineWidth = w * .0035
      c.strokeStyle = ink
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + length, y - length)
      c.moveTo(x, y - length)
      c.lineTo(x + length, y - length)
      c.lineTo(x + length, y)
      c.stroke()
    }
  }
  for (const el of face.querySelectorAll('header, p')) {
    const r = el.getBoundingClientRect()
    const header = el.tagName === 'HEADER'
    if (!header && getComputedStyle(el).borderTopWidth === '0px') continue
    c.globalAlpha = .33
    c.fillRect(r.left - box.left, (header ? r.bottom - 1 : r.top) - box.top, r.width, 1)
  }
  c.globalAlpha = 1
  c.fillStyle = '#24252c'
  c.beginPath()
  c.arc(w * .95375, w * .049, w * .00625, 0, 2 * Math.PI)
  c.fill()
  face.style.transform = transform
  return canvas
}
