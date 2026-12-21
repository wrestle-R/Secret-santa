export function prepareGroup(title, entries) {
  const name = title.trim()
  const participants = entries.map((entry) => entry.trim()).filter(Boolean)
  if (!name) throw new Error('Give your exchange a name.')
  if (participants.length < 3) throw new Error('Add at least three people to draw names.')
  const seen = new Set()
  for (const person of participants) {
    const key = person.normalize().toLowerCase()
    if (seen.has(key))
      throw new Error(`Two people are named ${person}. Add a last initial to tell them apart.`)
    seen.add(key)
  }
  return { name, participants }
}

// Rejection sampling keeps every valid draw equally likely, including reciprocal pairs.
export function draw(participants) {
  if (new Set(participants).size !== participants.length || participants.length < 3) {
    throw new Error('A draw needs at least three distinct names.')
  }
  const receivers = [...participants]
  do {
    for (let i = receivers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[receivers[i], receivers[j]] = [receivers[j], receivers[i]]
    }
  } while (receivers.some((receiver, i) => receiver === participants[i]))
  return participants.map((giver, i) => ({ giver, receiver: receivers[i] }))
}

export function humanError(error) {
  if (error.code === 'permission-denied')
    return 'Access was denied. Check with the organizer or try again later.'
  if (error.code === 'not-found')
    return 'This link is missing or incomplete. Ask the organizer to resend it.'
  return 'We couldn’t reach Santa. Check your connection and try again.'
}
