const {chromium}=require('playwright'),esbuild=require('esbuild'),fs=require('node:fs')
const path=require('node:path'),{createHash}=require('node:crypto')
const mode=process.argv[2]||'suite'
if(!['suite','extra','change'].includes(mode))throw Error(mode)
const versions=['base','control','Min1','noReset','noGuard']
;(async()=>{
 const browser=await chromium.launch({headless:true})
 try{
 for(const v of versions){
 if(!/^(base|Min1|control|noReset|noGuard)$/.test(v))throw Error('unknown version')
 const hook=fs.readFileSync('input/'+v+'.js','utf8')
 const src=(fs.readFileSync('suite.js','utf8')+(mode!=='suite'?'\ntests.length=0;\n'+fs.readFileSync(mode+'.js','utf8'):'')).replace('./candidate.js','./input/'+v+'.js')
 const {outputFiles}=esbuild.buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,write:false,nodePaths:(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean),define:{'process.env.NODE_ENV':'"development"'}})
 const runs=[],errors=[]
 for(let i=0;i<3;i++){
 const page=await browser.newPage({offline:true})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.addScriptTag({content:outputFiles[0].text})
 const results=await page.evaluate(()=>window.suite())
 runs.push(results);await page.close()
 }
 const counts=runs.map(r=>r.filter(x=>x.ok).length)
 const record={version:v,react:require('react').version,chromium:browser.version(),sha256:createHash('sha256').update(hook).digest('hex'),counts,errors,runs}
 fs.mkdirSync('results',{recursive:true});fs.writeFileSync('results/'+v+'-'+mode+'.json',JSON.stringify(record,null,1))
 console.log(v,counts,errors.length,runs[0].filter(x=>!x.ok).map(x=>x.name).slice(0,5))
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
