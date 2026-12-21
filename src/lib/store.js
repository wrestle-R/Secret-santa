import { collection, doc, getDoc, getDocs, query, where, writeBatch } from 'firebase/firestore/lite'
import { db } from '../config/firebase'
import { draw } from './exchange'

export async function createExchange({ name, participants }) {
  const batch = writeBatch(db)
  const group = doc(collection(db, 'groups'))
  const createdAt = new Date()
  batch.set(group, { name, createdAt })
  for (const match of draw(participants)) {
    batch.set(doc(collection(db, 'assignments')), {
      groupId: group.id,
      groupName: name,
      ...match,
      createdAt,
    })
  }
  await batch.commit()
  return group.id
}

function missing() {
  return Object.assign(new Error('Missing exchange'), { code: 'not-found' })
}

async function read(collectionName, id) {
  if (!id || id.includes('/')) throw missing()
  const result = await getDoc(doc(db, collectionName, id))
  if (!result.exists()) throw missing()
  return result.data()
}

export async function loadGroup(id) {
  const { name } = await read('groups', id)
  const records = await getDocs(query(collection(db, 'assignments'), where('groupId', '==', id)))
  const assignments = records.docs.map((record) => ({ id: record.id, giver: record.get('giver') }))
  assignments.sort((a, b) => a.giver.localeCompare(b.giver))
  return { name, assignments }
}

export function loadMatch(id) {
  return read('assignments', id)
}
