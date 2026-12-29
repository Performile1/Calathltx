import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
test('Bun-selected Cloud Functions source declares a production Functions Framework in both lockfiles',()=>{
 const manifest=JSON.parse(readFileSync(new URL('./package.json',import.meta.url),'utf8'));
 const npm=JSON.parse(readFileSync(new URL('./package-lock.json',import.meta.url),'utf8'));
 const bun=readFileSync(new URL('./bun.lock',import.meta.url),'utf8');
 const version=manifest.dependencies['@google-cloud/functions-framework'];
 assert.equal(version,'5.0.5');assert.equal(npm.packages[''].dependencies['@google-cloud/functions-framework'],version);
 assert.equal(npm.packages['node_modules/@google-cloud/functions-framework'].version,version);
 assert.match(bun,/@google-cloud\/functions-framework.*5\.0\.5/);
 assert.equal(typeof require('@google-cloud/functions-framework').http,'function');
});
