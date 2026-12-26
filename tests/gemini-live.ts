import fs from 'node:fs'
import {suggest} from '../packages/ai-engine'
import {scan} from '../packages/scanner'
if(fs.existsSync('.env'))process.loadEnvFile()
const example=scan('test.tsx','<button onClick={handleDownload}><DownloadIcon /></button>')[0]
suggest(example).then(({label,reason})=>{
  if(!/download/i.test(label))throw Error('Unexpected action. Review the configured model.')
  console.log('Live Gemini test passed:',label,reason)
}).catch(error=>{console.error(error.message);process.exitCode=1})
