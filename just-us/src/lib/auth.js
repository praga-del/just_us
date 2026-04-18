import bcrypt from 'bcryptjs';
import { db } from './firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export const USERS = ['pragadheesh', 'nandhitha'];
const DEFAULT_PASSWORD = 'panda';

// Initialize user password docs in Firestore if they don't exist
export async function initUser(username) {
  const ref = doc(db, 'auth', username);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const hash = await bcrypt.hash(DEFAULT_PASSWORD, 10);
    await setDoc(ref, { passwordHash: hash, mustChange: true });
  }
  return (await getDoc(ref)).data();
}

export async function verifyPassword(username, password) {
  const ref = doc(db, 'auth', username);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await initUser(username);
    return bcrypt.compare(password, await bcrypt.hash(DEFAULT_PASSWORD, 10));
  }
  const data = snap.data();
  return bcrypt.compare(password, data.passwordHash);
}

export async function changePassword(username, newPassword) {
  const hash = await bcrypt.hash(newPassword, 10);
  await setDoc(doc(db, 'auth', username), { passwordHash: hash, mustChange: false });
}

export async function mustChangePassword(username) {
  const ref = doc(db, 'auth', username);
  const snap = await getDoc(ref);
  if (!snap.exists()) return true;
  return snap.data().mustChange === true;
}
