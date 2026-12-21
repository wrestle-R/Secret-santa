import QRCode from 'qrcode'

export function makeQR(url) {
  return QRCode.toDataURL(url, { width: 440, margin: 4, color: { dark: '#073e39' } })
}

// Render through the device's fonts so non-Latin names survive PDF export.
function label(name) {
  const canvas = document.createElement('canvas')
  canvas.width = 960
  canvas.height = 170
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#073e39'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const words = name.trim().split(/(?<=\s|-)/u)
  let lines
  for (let size = 52; size >= 28; size -= 4) {
    ctx.font = 'bold ' + size + 'px "DM Sans Variable", sans-serif'
    lines = ['']
    for (const word of words) {
      const current = lines.at(-1)
      if (current && ctx.measureText(current + word).width > 930 && lines.length < 3) {
        lines.push(word)
      } else {
        lines[lines.length - 1] += word
      }
    }
    if (lines.every((line) => ctx.measureText(line).width <= 930)) break
  }
  lines.forEach((line, i) => {
    ctx.fillText(line.trim(), 480, 85 + (i - (lines.length - 1) / 2) * 54, 940)
  })
  return canvas
}

export async function makeCards(cards) {
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ compress: true })
  await document.fonts.ready
  for (const [i, card] of cards.entries()) {
    if (i && i % 6 === 0) pdf.addPage()
    const x = 10 + (i % 2) * 97,
      y = 11 + Math.floor((i % 6) / 2) * 93
    pdf.setDrawColor('#bbccc5').roundedRect(x, y, 93, 89, 4, 4)
    pdf.setFont('helvetica', 'bold').setTextColor('#bc2638').setFontSize(12)
    pdf.text('Secret Santa', x + 46.5, y + 9, { align: 'center' })
    pdf.addImage(await makeQR(card.url), 'PNG', x + 20.5, y + 11, 52, 52)
    pdf.addImage(label(card.giver), 'PNG', x + 5.5, y + 64, 82, 14.5)
    pdf.setFont('helvetica', 'normal').setFontSize(10).setTextColor('#385c54')
    pdf.text('Scan to reveal your match', x + 46.5, y + 83, { align: 'center' })
  }
  return pdf
}
