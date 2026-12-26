import {test} from './runner'
import assert from 'node:assert/strict'
import {suggest} from '../packages/ai-engine'
import {scan} from '../packages/scanner'

const issue=scan('private.tsx','<button onClick={handleExport} data-note="onSecret"><DownloadIcon /></button>')[0]

test('Gemini only receives explicit handler and icon names',async()=>{
  const send:typeof fetch=async(url,options)=>{
    assert.match(String(url),/^https:\/\/generativelanguage\.googleapis\.com\//)
    const payload=String(options?.body)
    assert.match(payload,/handleExport/)
    assert.match(payload,/DownloadIcon/)
    assert.doesNotMatch(payload,/onSecret|private.tsx|<button|test-key/)
    const result={label:'Download',reason:'Export handler and download icon'}
    return Response.json({candidates:[{content:{parts:[{text:JSON.stringify(result)}]}}]})
  }
  assert.equal((await suggest(issue,send,'test-key')).label,'Download')
})
test('No credential or insufficient context makes no request',async()=>{
  const never:typeof fetch=async()=>{throw Error('unexpected network call')}
  await assert.rejects(suggest(issue,never,''),/disabled/)
  await assert.rejects(suggest(scan('a.tsx','<button/>')[0],never,'test-key'),/Insufficient/)
})
test('Blocked, invalid and unsafe replies fail closed',async()=>{
  for(const reply of [null,{}, {label:'',reason:'unsure'}, {label:'<button>',reason:'edit'}, {label:'OK',reason:''}]){
    const send:typeof fetch=async()=>Response.json(reply===null?{}:{candidates:[{content:{parts:[{text:JSON.stringify(reply)}]}}]})
    await assert.rejects(suggest(issue,send,'test-key'),/reliable suggestion/)
  }
  await assert.rejects(suggest(issue,async()=>new Response('',{status:429}),'test-key'),/unavailable/)
})
