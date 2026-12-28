import { BOLD, PLAIN, TALL } from '../core/flat';
import { NAMES as titles, drawIcon } from './icons';
import { clamp } from '../stage/space';
import { GROUPS, LEAVE, RISE, SPOTS, groupAt } from './groups';
// All dimensions passed in CSS pixels. Host owns the animation clock.
export function createSkills(canvas){
const g=canvas.getContext('2d')
let Wd,Ht,dpr
function resize(){
Wd=canvas.clientWidth;Ht=canvas.clientHeight;dpr=Math.min(devicePixelRatio,2)
canvas.width=Math.round(Wd*dpr);canvas.height=Math.round(Ht*dpr)
}
resize()
let K='#111110',t;
function at(x,y,s,a,fn){if(s<=0)return;g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);fn();g.restore()}
function e(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
function type(s,x,y,z,f=K,font=PLAIN,a='left'){g.fillStyle=f;g.font=font(z);g.textAlign=a;g.fillText(s,x,y)}
// The colour rises behind the sentence as each part of it comes up, like the rooms of Work: when, and which.
const ROOMS=[[2.75,'#ffd95e'],[5.55,'#a8ccff']]
// Between the groups of an upright screen.
const TALL_ROOMS=[[.95,'#ffd95e'],[5.3,'#a8ccff']]
// Hovering: `heat` eases a mark in and out, `beat` is its own clock, `spin` runs down after a click.
const none=()=>Array(titles.length).fill(0),heat=none(),beat=none(),spin=none(),poses=[],mouse={x:0,y:0,cx:0,cy:0,on:false}
let steady=false,step=0,rooms=0
let shown=-1,hot=-1,clock=0,lx=0,ly=0
function hit(i,margin){let p=poses[i];if(!p||!mouse.on)return
let dx=mouse.x-p.x,dy=mouse.y-p.y,c=Math.cos(p.a),s=Math.sin(p.a),x=(dx*c+dy*s)/p.s,y=(dy*c-dx*s)/p.s
if(Math.abs(x)<108+margin&&Math.abs(y)<112+margin)return [x/108,y/112]}
function warm(active){
let now=performance.now(),dt=Math.min(.05,(now-clock)/1000);clock=now
// The card already held keeps a wider edge, so it does not flicker while it drifts.
let found=active&&hot>=0&&hit(hot,14),next=found?hot:-1
if(active&&!found)for(let i of [...slots.filter(s=>s[4]>=1),...slots.filter(s=>s[4]<1)].map(s=>s[0])){found=hit(i,0);if(found){next=i;break}}
hot=next
if(found){let k=1-Math.exp(-dt*14);lx+=(Math.max(-1,Math.min(1,found[0]))-lx)*k;ly+=(Math.max(-1,Math.min(1,found[1]))-ly)*k}
for(let i=0;i<titles.length;i++){heat[i]+=((i===hot?1:0)-heat[i])*(1-Math.exp(-dt*(i===hot?11:7)));if(heat[i]<.002)heat[i]=0
beat[i]+=dt*heat[i];spin[i]=Math.max(0,spin[i]-dt/.85)}}
// Which mark, from the left, when it passes the middle, how fast, its size, and its angle. They hang in two lanes and take turns, so that no name lies under the next one.
const slots=[[0,218,1.05,236,1.02,-.1],[3,1240,-.65,190,.9,.14],[1,1000,1.55,232,.94,.09],[4,470,2.2,232,.92,.08],[2,1250,2.7,232,.96,-.08],[10,205,3.35,232,1.02,-.09],[11,990,3.85,232,1.02,.07],[7,450,4.5,232,.96,.08],[5,1255,5,232,.94,.09],[12,205,5.65,232,.98,-.08],[8,985,6.15,232,.96,-.06],[6,440,6.8,232,.94,.08],[13,1250,7.3,232,1,.06],[9,225,7.95,232,1,-.08]]
function render({time=0,entry=1,idle=0,px=0,py=0,target,}={}){
t=time
const scale=Ht/900, spread=Wd/Ht/1.6,size=Math.min(1,Math.max(Wd<Ht?.52:.58,spread))
g.setTransform(dpr,0,0,dpr,0,0)
g.clearRect(0,0,Wd,Ht)
const portrait=Wd/Ht<.8,walls=portrait?TALL_ROOMS:ROOMS
for(const [from,colour] of walls){const k=e((t-from)/1.05);if(k>0){g.fillStyle=colour;g.fillRect(0,Math.floor(Ht*(1-k)),Wd,Ht)}}
rooms=entry<1?0:walls.filter(([from])=>t>from+.12).length
let q=t-.17*Math.sin(t*2.25),fade=e((t-9.1)/1.6)
g.save()
g.translate(Wd/2,Ht/2)
g.scale(scale,scale)
g.translate(-720,-450)
// As a whole: a letter and its edge would shine through each other.
if(shown!==entry){shown=entry;canvas.style.opacity=entry}

if(portrait)GROUPS.forEach(({at:when,things})=>things.forEach((i,n)=>{if(i<0)return
const [ax,ay]=SPOTS[things.length][n],go=groupAt(when,t,n*.07),y=450+((ay-.5)*Ht+go*Ht*(go>0?RISE:LEAVE))/scale+6*Math.sin(idle*.9+i*1.7)+(1-entry)*260
const s=Math.min(.76,Wd/(scale*620)*1.08)
poses[i]=Math.abs(go)>.99||y< -160||y>1080?null:{x:720+ax*Wd/scale+6*Math.sin(idle*.7+i),y,s,a:.05*Math.sin(i*2.3)}}))
else slots.forEach(([i,x,mid,s,z,r])=>{
let y=450+(mid-q)*s+9*Math.sin(t*2+i+idle)+ (1-entry)*(200+60*z)+py*20*z
let cardX=720+(x-720)*spread+15*Math.sin(t+i+idle)+px*22*z
poses[i]=y< -240||y>1140?null:{x:cardX,y,s:z*size,a:r+.045*Math.cos(t*1.7+i)}})
mouse.x=720+(mouse.cx-Wd/2)/scale;mouse.y=450+(mouse.cy-Ht/2)/scale
warm(entry>=1&&fade<=0)
function show(i){let p=poses[i];if(!p)return
let h=heat[i]
// Its name on a small label, which can be read on the letters too.
at(p.x,p.y+(142+14*h)*p.s,1,0,()=>{const z=Math.max(17,12/scale);g.font=BOLD(z);const w=g.measureText(titles[i]).width+z*1.5;g.fillStyle='#fffaf0';g.beginPath();g.roundRect(-w/2,-z*1.35,w,z*1.95,z);g.fill();type(titles[i],0,0,z,K,BOLD,'center')})}
function layer(front){for(let [i,x,mid,s,z,r] of slots){
if((z>=1)!==front||i===hot)continue
show(i)}}
let title='WHAT’S IN MY DESIGN TOOLKIT?',letters=[],cursor=0
g.font=TALL(352)
for(let ch of title){let w=g.measureText(ch).width;letters.push({ch,x:cursor,w});cursor+=w+3}
let alpha=letters.filter(l=>/[A-Z]/.test(l.ch))
let groups=[0,1,2,3,5,7,9,11,13,15,17,18,19,20];let phase=Math.min(13,Math.max(0,(q-.38)*1.56)),a=Math.floor(phase),f=phase-a
function center(j){let l=alpha[groups[j]],r=alpha[groups[j]+1];return (l.x+r.x+r.w)/2}
let shift=720-center(a)-(center(Math.min(13,a+1))-center(a))*(f-.065*Math.sin(f*6.283))+(portrait?0:320*(1-e(t/.7))-1660*e((t-8.7)/1.3))
step=Math.round(phase);steady=entry>=1&&fade<=0
let pair=groups[step]
function lineText(on){
 for(let l of letters){
 let lit=l===alpha[pair]||l===alpha[pair+1];if(on!==lit)continue
 type(l.ch,shift+l.x,(571+195*(1-entry)),352,lit?K:'#11111030',TALL)
 if(lit){g.lineWidth=10;g.strokeStyle=K;g.strokeText(l.ch,shift+l.x,(571+195*(1-entry)))}
 }}
// On an upright screen the whole sentence is smaller, never squeezed: two letters and a bit of the next.
const fit=Math.min(1,Wd/(scale*620));g.save();g.translate(720,450);g.scale(fit,fit);g.translate(-720,-450-(portrait?Ht*.235/scale/fit:0));lineText(false);lineText(true);g.restore();layer(false);layer(true);if(hot>=0)show(hot)

g.globalAlpha=1
// Same line as the Menu button (--bar-y in global.css).
let barY=Math.min(30,Math.max(16,Ht*.028))+(Wd<=820?26:34)
type('02   /   SKILLS',Wd<Ht?720-.45*Wd/scale:720-688*spread,450+(barY+5-Ht/2)/scale,Math.max(16,11/scale),K,BOLD)
g.restore()
const end=target||{x:Wd*.3785,y:Ht*.48333,width:336*scale}
// One flight without a stop: it rises as fast as the cards around it, swings over and lands softly.
const u=Math.max(0,Math.min(1,(t-7.1)/3.9)),rise=1-Math.pow(1-u,1.9),over=e(u),mix=(a,b,k)=>a+(b-a)*k
const pose={x:mix(Wd*.59375,end.x,over),y:mix(1100*scale,end.y,rise),width:mix(216*scale*size,end.width,e((u-.12)/.88)),angle:-.14*(1-e(u*1.05))+.05*Math.sin(Math.PI*u)*u}
return pose
}
// x and y are CSS pixels from the canvas corner.
function point(x,y,on){mouse.cx=x;mouse.cy=y;mouse.on=on}
/** The things themselves are solids, drawn on the table that About shares with Skills. Those further back come first. */
function toys(w,time){const scale=Ht/900,up=clamp((shown-.2)/.8)
const show=i=>{const p=poses[i];if(!p||!up)return
const near=i===hot,h=heat[i],u=spin[i],left=p.x<720?1:-1,r=e(up*1.6-.05*i%.4)
w.look({cx:Wd/2+(p.x-720)*scale,cy:Ht/2+(p.y-450-8*h)*scale,f:640*scale*p.s*1.2*(1+.12*h+.14*Math.sin(Math.PI*u))*r,dist:640,tip:.3,x:0,y:0,z:0})
if(r<.03)return
drawIcon(place=>w.pen(place,clamp(scale*1.75,1.05,2.3)),i,left*.42+.2*Math.sin(time*.7+i*1.9)*(1-h)+(near?lx*.45:0)-left*.2*h+u*u*u*Math.PI*2,p.a*.5+(near?ly*.22:0),beat[i],h)}
for(const front of [false,true])for(const [i,,,,z] of slots)if((z>=1)===front&&i!==hot)show(i)
if(hot>=0)show(hot)}
return {resize,toys,render,point,hot:()=>hot,lit:()=>steady?step:-1,rooms:()=>rooms,poke(){if(hot>=0&&!spin[hot])spin[hot]=1}}
}
