import {test} from 'node:test';
import {match,doesNotMatch} from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source = path => readFile(new URL('../'+path,import.meta.url),'utf8');

test('Meer has an independent to-do route with a manual checklist',async()=>{
  const app=await source('src/main.tsx');
  const page=await source('src/Todos.tsx');
  match(app,/settings:path==='\/meer\/to-dos'\?'todos'/);
  match(app,/go\('\/meer\/to-dos'\)/);
  match(app,/settingsPage==='todos'\?<Todos\/>/);
  match(page,/addTodo\(title\)/);
  match(page,/setTodoDone\(item.id,e.target.checked\)/);
  match(page,/renameTodo\(item.id,editTitle\)/);
  match(page,/removeTodo\(item.id\)/);
  doesNotMatch(page,/EventData|eventRepository/);
});
test('to-do writes are isolated per document in the owner workspace',async()=>{
  const repo=await source('src/repositories/todoRepository.ts');
  match(repo,/v3Paths.workspace\(\), 'todos'/);
  match(repo,/onSnapshot\(todos\(\)/);
  match(repo,/addDoc\(todos\(\), \{title: title.trim\(\), done: false/);
  match(repo,/updateDoc\(doc\(todos\(\), id\), \{done\}\)/);
  match(repo,/deleteDoc\(doc\(todos\(\), id\)\)/);
  doesNotMatch(repo,/localStorage|writeBatch|storageSync/);
});
