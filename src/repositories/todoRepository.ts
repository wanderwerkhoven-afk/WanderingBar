import {addDoc, collection, deleteDoc, doc, onSnapshot, updateDoc} from 'firebase/firestore';
import {db} from '../firebase';
import {v3Paths} from '../cloud/firestoreV3';

export type Todo = {id: string; title: string; done: boolean; createdAt: number};
const todos = () => collection(db, [...v3Paths.workspace(), 'todos'].join('/'));

export function subscribeTodos(onChange: (items: Todo[], pending: boolean, fromCache: boolean) => void, onError: (error: Error) => void) {
  return onSnapshot(todos(), {includeMetadataChanges: true}, snapshot => {
    const items = snapshot.docs.map(entry => {
      const data = entry.data();
      return {id: entry.id, title: String(data.title ?? ''), done: data.done === true, createdAt: Number(data.createdAt) || 0};
    }).sort((a,b) => Number(a.done)-Number(b.done) || a.createdAt-b.createdAt || a.id.localeCompare(b.id));
    onChange(items, snapshot.metadata.hasPendingWrites, snapshot.metadata.fromCache);
  }, onError);
}
export async function addTodo(title: string) {
  if (!title.trim()) return;
  await addDoc(todos(), {title: title.trim(), done: false, createdAt: Date.now()});
}
export async function setTodoDone(id: string, done: boolean) {
  await updateDoc(doc(todos(), id), {done});
}
export async function renameTodo(id: string, title: string) {
  if (!title.trim()) return;
  await updateDoc(doc(todos(), id), {title: title.trim()});
}
export async function removeTodo(id: string) {
  await deleteDoc(doc(todos(), id));
}
