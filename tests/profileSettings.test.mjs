import {test} from 'node:test';
import {match,doesNotMatch} from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('profile settings replace the permanent cloud status bar while keeping exceptional alerts',async()=>{
  const cloud=await readFile(new URL('../src/cloud/CloudGate.tsx',import.meta.url),'utf8');
  const app=await readFile(new URL('../src/main.tsx',import.meta.url),'utf8');
  doesNotMatch(cloud,/className="cloud-status-bar"/);
  match(app,/className="avatar" onClick={openProfile}/);
  match(cloud,/profileOpen && <ProfileSettings/);
  match(cloud,/role="alert"/);
  const profile=cloud.slice(cloud.indexOf('function ProfileSettings'));
  match(profile,/Gesynchroniseerd/);
  match(profile,/signOut\(auth\)/);
  match(profile,/user\?\.email/);
  match(profile,/showModal\(\)/);
});
