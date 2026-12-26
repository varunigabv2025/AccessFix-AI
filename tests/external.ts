import {createServer} from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'

async function run(){
  fs.mkdirSync('work',{recursive:true})
  const root=fs.realpathSync(fs.mkdtempSync('work/external-'))
  fs.mkdirSync(path.join(root,'app/settings'),{recursive:true})
  fs.writeFileSync(path.join(root,'package.json'),JSON.stringify({name:'toolbar-test',private:true}))
  fs.writeFileSync(path.join(root,'app/layout.tsx'), 'export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}')
  fs.writeFileSync(path.join(root,'app/page.tsx'), 'export default function Home(){return <main><button>Help</button></main>}')
  fs.writeFileSync(path.join(root,'next.config.js'),'module.exports='+JSON.stringify({turbopack:{root:process.cwd()}}))
  const file=path.join(root,'app/settings/page.tsx')
  const source='export default function Settings(){return <main><button/><button aria-label="Close"/></main>}'
  fs.writeFileSync(file,source)
  const env={...process.env,ACCESSFIX_HISTORY:path.join(root,'history.sqlite')}
  delete (env as NodeJS.ProcessEnv).GEMINI_API_KEY
  const cli=spawn(process.execPath,['--import','tsx','packages/cli/index.ts',root,'http://127.0.0.1:3100','/','/settings'],{env,stdio:['ignore','pipe','inherit']})
  const server=createServer((req,res)=>{
    const u=new URL(req.url||'/','http://127.0.0.1:3000')
    const name=u.pathname==='/'?'index.html':u.pathname.slice(1)
    if(!/^[a-zA-Z0-9._/-]+$/.test(name)||name.includes('..')){res.writeHead(400).end();return}
    res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html; charset=utf-8')
    fs.createReadStream(path.join('apps/web/out',name)).on('error',()=>res.writeHead(404).end()).pipe(res)
  }).listen(3000,'127.0.0.1')
  const browser=await chromium.launch()
  try{
    const [line]=await once(cli.stdout,'data',{signal:AbortSignal.timeout(10000)})
    const link=String(line).match(/http:\/\/127\.0\.0\.1:3000\/#local=[a-f0-9]+/)?.[0]
    assert.ok(link)
    const page=await browser.newPage()
    page.on('console',m=>{if(m.type()==='error')console.log(m.text().replace(/#local=[a-f0-9]+/g,'[redacted]').slice(0,300))})
    page.on('requestfailed',r=>console.log(new URL(r.url()).origin,r.failure()?.errorText))
    await page.goto(link)
    const status=page.getByRole('status')
    const ping=await fetch('http://127.0.0.1:4317',{signal:AbortSignal.timeout(3000)});assert.equal(ping.status,403)
    await page.getByText('Connected.',{exact:true}).waitFor({timeout:12000}).catch(async e=>{console.log((await page.locator('body').innerText()).slice(0,400));throw e})
    console.log('Connected to CLI')
    const click=(name:string)=>page.getByRole('button',{name,exact:true}).click({timeout:10000})
    await click('Scan source')
    await click('Enter action')
    await page.getByLabel('Edit accessible name').fill('Save settings')
    assert.equal(fs.readFileSync(file,'utf8'),source)
    console.log('Reviewed without source writes')
    await click('Approve, write & build')
    await page.waitForFunction(()=>/Verified|Error/.test(document.querySelector('[role=status]')?.textContent||''),undefined,{timeout:540000})
    const result=await status.innerText()
    console.log(result)
    assert.match(result,/Verified.*1.*0 runtime failures/)
    assert.match(fs.readFileSync(file,'utf8'),/aria-label="Save settings"/)
    await click('Scan History')
    await page.getByText(/Edited & approved/).waitFor({timeout:5000})
    console.log('History verified')
  }finally{
    server.close();cli.kill()
    await browser.close()
  }
}
run().catch(e=>{console.error(e.message.replace(/#local=[a-f0-9]+/g,'#local=[redacted]'));process.exitCode=1})



