// Simulate a stale entry script on the local production bundle. A second
// request must recover from the HTML fallback and reach a working menu.
import {preview} from 'vite'
import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const label=process.argv[2]??'retry'
assert.match(label,/^[\w-]+$/)
const dir='checks/out/'+label
await mkdir(dir,{recursive:true})
const base='http://127.0.0.1:5251'
const host=await preview({build:{outDir:'checks/out/racing-release-web/dist'},preview:{port:5251,host:'127.0.0.1',strictPort:true}})
const browser=await chromium.connectOverCDP('http://127.0.0.1:9222',{timeout:15000})
const ctx=await browser.newContext({viewport:{width:1920,height:1080}})
try{
 const page=await ctx.newPage()
 let invalid=0
 await ctx.route('**/*',route=>{
  const url=new URL(route.request().url())
  if(url.origin!==base)return route.abort()
  if(!invalid&&/^\/assets\/index-[\w-]+\.js$/.test(url.pathname)){
   invalid++
   return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Fallback</title>'})
  }
  return route.continue()
 })
 await page.goto(base+'/')
 await page.bringToFront()
 const button=page.getByRole('button',{name:'Try again'})
 await button.waitFor({timeout:6000})
 assert.equal(invalid,1)
 await page.screenshot({path:dir+'/retry.jpg',quality:96})
 await button.click()
 await page.waitForSelector('#competition:enabled',{timeout:40000})
 await page.waitForFunction(()=>window.__game?.ready,null,{timeout:40000})
 assert(await page.evaluate(()=>window.__game?.ready))
 await page.screenshot({path:dir+'/title.jpg',quality:96})
 console.log('Missing entry script recovered')
}finally{await ctx.close();await browser.close();await host.close()}
