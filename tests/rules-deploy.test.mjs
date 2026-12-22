/* The guard of tools/rules-deploy.mjs: rules of another task are never replaced unseen. */
import test from 'node:test';import assert from 'node:assert/strict';
import {known,norm} from '../tools/rules-deploy.mjs';
const versions=[['c3','a\n b\n c'],['c2','a\n b'],['c1','a']];
test('live rules from the history are recognised, also after pasting',()=>{assert.equal(known('a\n b',versions),'c2');assert.equal(known('\uFEFFa\r\n b  \r\n\r\n',versions),'c2')});
test('anything else is not: an added, a changed or a missing line',()=>{for(const x of['a\n b\n x','a\n B',' b','','a\nb'])assert.equal(known(x,versions),null,JSON.stringify(x));assert.equal(norm('x \n'),'x')});
