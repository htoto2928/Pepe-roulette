import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,dirname,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'public');
const snapshot={rate:0.974,rateDate:'2026-12-01T07:57:00Z',rateSource:'Sales Tracker',starUsd:0.013,floorDate:'2026-12-01',floorSource:'Sales Tracker',floors:{vicecream:5.35,lunarsnake:5.36,chillflame:5.39,candycane:5.41,xmasstocking:5.5,jellybunny:11,eternalrose:32.9,toybear:42,swisswatch:74.3,perfumebottle:91.8,lootbag:150.5,scaredcat:279,durovscap:420.6,resistancedog:507,heartlocket:1550,plushpepe:6777},mode:'snapshot'};
let market=structuredClone(snapshot),lastCheck=0,pending;
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const usd=Number(process.env.STAR_USD||snapshot.starUsd);if(positive(usd)&&usd<1){market.starUsd=usd;snapshot.starUsd=usd}
async function fetchJSON(url,options={}){const r=await fetch(url,{...options,signal:AbortSignal.timeout(4500)});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
export function mergeMarket(previous,data,rate){const n=structuredClone(previous);const count=Object.keys(n.floors).filter(id=>positive(data?.floors?.[id]?.floor_fixed_gram)).length;
 if(count&&typeof data.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(data.date)&&data.date>=n.floorDate){
  for(const id of Object.keys(n.floors)){const p=data.floors?.[id]?.floor_fixed_gram;if(positive(p))n.floors[id]=p}
  n.floorDate=data.date;n.floorSource='Telegram gifts floor prices, Baltic Assets (Fragment, CC BY 4.0); сохранённые значения для отсутствующих';n.mode='network';if(positive(data.rate?.usd)){n.rate=data.rate.usd;n.rateDate=data.date;n.rateSource='Baltic Assets / TonAPI (дневной курс)'}
 }
 const v=(rate?.rates?.GRAM||rate?.rates?.TON||rate?.rates?.ton)?.prices?.USD;
 if(positive(v)){n.rate=v;n.rateSource='TonAPI (текущий ориентир)';n.rateDate=new Date().toISOString()}
 return n;
}
async function refresh(){if(Date.now()-lastCheck<300000)return market;if(pending)return pending;pending=(async()=>{const headers=process.env.TONAPI_KEY?{Authorization:`Bearer ${process.env.TONAPI_KEY}`}:{},[d,r]=await Promise.allSettled([fetchJSON('https://atlannn.github.io/telegram-gifts-floor-price/api/v1/latest.json'),fetchJSON('https://tonapi.io/v2/rates?tokens=ton&currencies=usd',{headers})]);market=mergeMarket(market,d.status==='fulfilled'?d.value:null,r.status==='fulfilled'?r.value:null);if(d.status==='rejected'&&r.status==='rejected')market.mode='snapshot';lastCheck=Date.now();return market})().finally(()=>{pending=null});return pending}
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json; charset=utf-8'};
export const server=http.createServer(async(req,res)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
 try{const u=new URL(req.url,'http://localhost');if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});return res.end()}
 if(u.pathname==='/health'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(req.method==='HEAD'?'':'{"ok":true,"demo":true}')}
 if(u.pathname==='/api/market'){const data=await refresh();res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});return res.end(req.method==='HEAD'?'':JSON.stringify(data))}
 const target=resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(target!==root&&!target.startsWith(root+sep)){res.writeHead(403);return res.end('Forbidden')}
 const body=await readFile(target);res.writeHead(200,{'Content-Type':types[extname(target)]||'application/octet-stream','Cache-Control':extname(target)==='.webp'?'public, max-age=86400':'no-cache'});res.end(req.method==='HEAD'?undefined:body)
 }catch{res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('Not found')}
});
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){server.listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>console.log('PEPE ROULETTE demo running'));if(process.env.BOT_TOKEN&&process.env.APP_URL){import('./setup-bot.mjs').then(m=>m.setup()).catch(()=>console.warn('Bot menu setup failed; check BOT_TOKEN and APP_URL.'))}}
