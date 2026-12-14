import {useEffect, useState} from 'react';
import {Check, Pencil, Plus, Trash2, X} from 'lucide-react';
import {addTodo, removeTodo, renameTodo, setTodoDone, subscribeTodos, type Todo} from './repositories/todoRepository';
import './Todos.css';

export default function Todos() {
  const [items,setItems] = useState<Todo[]>([]);
  const [title,setTitle] = useState('');
  const [editing,setEditing] = useState<string|null>(null);
  const [editTitle,setEditTitle] = useState('');
  const [loaded,setLoaded] = useState(false);
  const [pending,setPending] = useState(false);
  const [fromCache,setFromCache] = useState(false);
  const [error,setError] = useState('');
  const [writeError,setWriteError] = useState('');
  const [retry,setRetry] = useState(0);
  useEffect(() => subscribeTodos((next,writing,cached) => {
    setItems(next); setLoaded(true); setPending(writing); setFromCache(cached); setError('');
  }, () => setError('To-do’s konden niet worden geladen. Probeer opnieuw.')), [retry]);
  const run = (action: Promise<unknown>) => {
    setWriteError('');
    void action.catch(() => setWriteError('Wijziging kon niet worden opgeslagen. Probeer opnieuw.'));
  };
  const open = items.filter(item => !item.done);
  const done = items.filter(item => item.done);
  const rows = (list: Todo[]) => list.map(item => <div className="todo-row" key={item.id}>
    <input type="checkbox" checked={item.done} aria-label={item.title} onChange={e=>run(setTodoDone(item.id,e.target.checked))}/>
    {editing===item.id ? <form className="todo-edit" onSubmit={e=>{e.preventDefault();if(editTitle.trim()){run(renameTodo(item.id,editTitle));setEditing(null)}}}>
      <input aria-label="Taak bewerken" value={editTitle} onChange={e=>setEditTitle(e.target.value)} autoFocus maxLength={250}/>
      <button type="submit" aria-label="Opslaan" disabled={!editTitle.trim()}><Check size={18}/></button>
      <button type="button" aria-label="Annuleren" onClick={()=>setEditing(null)}><X size={18}/></button>
    </form> : <>
      <span className={item.done?'todo-completed':''}>{item.title}</span>
      <button type="button" aria-label={item.title+' bewerken'} onClick={()=>{setEditing(item.id);setEditTitle(item.title)}}><Pencil size={17}/></button>
      <button type="button" aria-label={item.title+' verwijderen'} onClick={()=>{if(window.confirm('Deze to-do verwijderen?'))run(removeTodo(item.id))}}><Trash2 size={17}/></button>
    </>}
  </div>);
  return <section className="todos-page">
    <form className="todo-add card" onSubmit={e=>{e.preventDefault();if(title.trim()){run(addTodo(title));setTitle('')}}}>
      <input aria-label="Nieuwe to-do" placeholder="Nieuwe to-do toevoegen…" value={title} onChange={e=>setTitle(e.target.value)} maxLength={250}/>
      <button type="submit" aria-label="To-do toevoegen" disabled={!title.trim()}><Plus size={21}/></button>
    </form>
    {error && <p role="alert" className="todo-message">{error} <button type="button" onClick={()=>setRetry(n=>n+1)}>Opnieuw</button></p>}
    {writeError && <p role="alert" className="todo-message">{writeError}</p>}
    {pending ? <p role="status" className="todo-message">Wijzigingen worden opgeslagen…</p> : fromCache && <p role="status" className="todo-message">Offline of verbinding wordt gecontroleerd.</p>}
    {!loaded && !error && <p role="status" className="todo-message">To-do’s laden…</p>}
    {loaded && <>
      <div className="tasks-heading"><h2>Openstaand</h2><span className="count">{open.length}</span></div>
      <div className="card todo-list">{open.length?rows(open):<p className="todo-empty">Geen openstaande to-do’s.</p>}</div>
      {done.length>0 && <><div className="tasks-heading"><h2>Afgerond</h2><span className="count">{done.length}</span></div><div className="card todo-list">{rows(done)}</div></>}
    </>}
  </section>;
}
