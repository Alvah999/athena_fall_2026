/**
 * Diagnostic: render the procedural wood texture alone, tiled, so the desk
 * pattern can be inspected without lighting/shadow contributions.
 */
import path from "node:path";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
await page.setContent(`<!doctype html><html><body style="margin:0">
<canvas id="c" width="1024" height="1024"></canvas>
<script>
function seeded(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
const canvas=document.getElementById('c');const ctx=canvas.getContext('2d');
const t=document.createElement('canvas');t.width=512;t.height=512;const q=t.getContext('2d');
const rand=seeded(47);
q.fillStyle='#8a6244';q.fillRect(0,0,512,512);
function wash(colors,blobs,radius){for(let i=0;i<blobs;i++){const x=rand()*512,y=rand()*512;const r=radius*(0.5+rand());const g=q.createRadialGradient(x,y,1,x,y,r);const color=colors[Math.floor(rand()*colors.length)];g.addColorStop(0,color);g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(x-r,y-r,r*2,r*2);}}
wash(['#946b4c','#7d573c','#9a7150'],18,60);
for(let i=0;i<120;i++){const y=rand()*512;q.strokeStyle='rgba('+(52+rand()*22)+','+(33+rand()*16)+','+(18+rand()*12)+','+(0.05+rand()*0.09)+')';q.lineWidth=0.5+rand()*1.1;q.beginPath();q.moveTo(0,y);q.bezierCurveTo(150,y+rand()*6-3,330,y+rand()*8-4,512,y+rand()*5-2);q.stroke();}
for(let plank=0;plank<4;plank++){const y=plank*128+12;q.strokeStyle='rgba(46,28,16,0.38)';q.lineWidth=1.6;q.beginPath();q.moveTo(0,y);q.lineTo(512,y);q.stroke();q.strokeStyle='rgba(200,160,120,0.18)';q.lineWidth=1;q.beginPath();q.moveTo(0,y+1.6);q.lineTo(512,y+1.6);q.stroke();}
for(let i=0;i<420;i++){q.fillStyle=rand()<0.5?'#5a3a24':'#a47c56';q.globalAlpha=0.1;const r=0.4+rand()*0.9;q.beginPath();q.arc(rand()*512,rand()*512,r,0,Math.PI*2);q.fill();}
q.globalAlpha=1;
for(let y=0;y<2;y++)for(let x=0;x<2;x++){ctx.drawImage(t,x*512,y*512);}
</script></body></html>`);
await page.waitForTimeout(300);
await page.screenshot({ path: path.resolve("/tmp/wood-preview.png") });
await browser.close();
console.log("wrote /tmp/wood-preview.png");
