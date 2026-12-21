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
  ctx.font = 'bold 55px "DM Sans Variable", sans-serif'
  const chars = Array.from(name)
  const lines = Math.min(3, Math.max(1, Math.ceil(ctx.measureText(name).width / 930)))
  const length = Math.ceil(chars.length / lines)
  for (let i = 0; i < lines; i++) {
    ctx.fillText(
      chars.slice(i * length, (i + 1) * length).join(''),
      480,
      105 + (i - (lines - 1) / 2) * 55,
      940,
    )
  }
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
    pdf.addImage(label(card.giver), 'PNG', x + 5.5, y + 62, 82, 14.5)
    pdf.setFont('helvetica', 'normal').setFontSize(10).setTextColor('#385c54')
    pdf.text('Scan to reveal your match', x + 46.5, y + 83, { align: 'center' })
  }
  return pdf
}
