/* The guard of tools/rules-deploy.mjs: rules of another task are never replaced unseen. */
import test from 'node:test';import assert from 'node:assert/strict';
import {known,norm,untouched} from '../tools/rules-deploy.mjs';
const versions=[['c3','a\n b\n c'],['c2','a\n b'],['c1','a']];
test('live rules from the history are recognised, also after pasting',()=>{assert.equal(known('a\n b',versions),'c2');assert.equal(known('\uFEFFa\r\n b  \r\n\r\n',versions),'c2')});
test('anything else is not: an added, a changed or a missing line',()=>{for(const x of['a\n b\n x','a\n B',' b','','a\nb'])assert.equal(known(x,versions),null,JSON.stringify(x));assert.equal(norm('x \n'),'x')});
test('only a new, closed database counts as untouched',()=>{const r=x=>`rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    match /{document=**} {\n      ${x}\n    }\n  }\n}`;
  assert.ok(untouched(r('allow read, write: if false;')));for(const x of['allow read, write: if true;','allow read, write: if false;\n allow get: if true;','','allow read, write: if false || request.auth != null;'])assert.ok(!untouched(r(x)),x)});
