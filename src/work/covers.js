/** The eight covers. Each is one idea about its project, drawn with ink.js on 480 by 600: paper, ink and a single colour. `t` is in seconds, `x` and `y` are the pointer from -1 to 1, already faded in. */
import { FLAT, INK, LINE, PAPER, arc, at, box, card, curve, disc, hole, letter, move, sheet, size, tint, trace, turnX, turnY, turnZ } from './ink.js';
import { COLOURS } from './art.js';
const TAU=Math.PI*2
/** The colour of shadows on the ground. */
let SHADE='#0002'
const mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),loop=(t,n)=>((t%n)+n)%n
const RED=['#ff5a36','#ea4220','#b92d10'],ORANGE=['#ffb13d','#f29a2e','#c87413'],LIME=['#d6f94e','#bfe52f','#8fb512'],BLUE=['#3d55ff','#2433e6','#1722a8'],WHITE=[PAPER[0],PAPER[0],PAPER[0]],GREEN=['#1fa56b','#138454','#0a5e3a'],SKY='#cfeaf2',PINK=['#ff86d2','#ff5fc8','#c93a99']

/* Aloud: a hearing aid that is meant to be noticed. */
const AID=curve([[6,-122],[40,-104],[52,-50],[47,12],[31,66],[8,98],[-13,106],[-23,90],[-20,60],[-26,18],[-36,-28],[-39,-76],[-24,-110]],4)
const inner=(k,dx,dy)=>AID.map(([x,y])=>[x*k+dx,y*k+dy])
function aloud(g,t,x,y){
const w=sheet(g,236,366,1.22,-.5+Math.sin(t*.55)*.2+x*.48,.16-y*.3),bob=Math.sin(t*1.1)*5
const tip=[104,-52+bob],place=at(move(-48,-6+bob,0),turnZ(.1))
// The sound it catches.
for(let i=0;i<9;i++){const k=loop(i/9+t*.047,1);w.on(move(tip[0],tip[1],0),({path})=>path(c=>c.arc(0,0,26+k*495,0,TAU),null,LINE*(1-k)*.95+.25,INK))}
w.tube(at(move(0,bob,0)),[[-66,88],[-62,128],[-30,172],[32,186],[84,158],[108,100],[112,40],[106,-6],[104,-34]],9)
w.prism(place,[AID],46,{tones:RED,top:[RED[0],RED[0],RED[0]],face:({path})=>{
path(c=>trace(c,inner(.8,1,-2)),null,LINE*.7);path(c=>{c.moveTo(-40,-62);c.quadraticCurveTo(6,-80,51,-58)})
path(c=>c.arc(12,4,13,0,TAU),PAPER[0]);path(c=>{for(const n of [0,1,2]){c.moveTo(2-n*2,46+n*9);c.lineTo(14-n*2,47+n*9)}})
}})
for(const [r,h,up] of [[9,16,12],[17,9,2],[25,10,-7],[19,9,-16]].reverse())w.prism(at(move(tip[0],tip[1]+up,0),turnZ(-.14),FLAT),[disc(r,28)],h)
}

/* Smallacre: tea from one small plot, and the tin that says which. */
function smallacre(g,t,x,y){
const w=sheet(g,240,392,1.2,-.72+Math.sin(t*.3)*.12+x*.6,.6+y*.16)
w.prism(at(move(0,-13,0),FLAT),[box(372,372)],26,{top:[PAPER[1],PAPER[1],PAPER[1]]})
for(const s of [-1,1]){w.line([[s*104,1,-186],[s*104,1,186]],1.1,INK,[5,5]);w.line([[-186,1,s*104],[186,1,s*104]],1.1,INK,[5,5])}
for(let r=0;r<8;r++)for(let q=0;q<8;q++){const X=-161+q*46,Z=-161+r*46;if(Math.abs(X)<100&&Math.abs(Z)<100)continue
w.put(X,0,Z,()=>w.sprout(X,0,Z,27,Math.sin(t*1.7+X*.016+Z*.012)*5))}
// A sign on the plot, and now and then the lid lifts.
const lift=ease(Math.max(0,Math.sin(t*.8-.6)))*30+Math.max(0,-y)*18
w.put(0,40,0,()=>{
w.on(at(move(0,1,0),FLAT),({path})=>path(c=>c.ellipse(16,-8,84,78,0,0,TAU),SHADE,0))
const R=66,can=(from,to,o)=>w.prism(at(move(0,(from+to)/2,0),FLAT),[disc(o?.r||R,48)],to-from,o)
can(0,150);can(34,118,{tones:ORANGE,r:R+.8});can(118,150)
// The number stands on the side that is seen.
const near=.72-Math.sin(t*.3)*.12-x*.6
w.on(at(turnY(near),move(0,78,R+1)),({path})=>{
path(c=>c.roundRect(-34,-32,68,64,4),PAPER[0]);path(c=>{trace(c,[[-20,14],[-10,22],[-10,-20]],true)},null,7);path(c=>{trace(c,[[14,-20],[14,22],[-2,-6],[24,-6]],true)},null,7)})
w.prism(at(move(0,150,0),FLAT),[disc(R-5,40)],2,{top:['#5f594c','#5f594c','#5f594c']})
can(151+lift,175+lift,{r:R+4});can(175+lift,181+lift,{r:20})})
w.flush()
}

/* Budge: the type makes room for the one idea. The ball goes where the pointer is. */
const TILE=[box(52,52)],WORD='BUDGE',GLYPHS=Object.fromEntries([...WORD].map(c=>[c,letter(c,32)]))
function budge(g,t,x,y,h,[left,top,right,bottom,alone]){
const yaw=-.62,tip=.82,w=sheet(g,240,310,1.12,yaw,tip)
const idle=[Math.sin(t*.42)*105,95+Math.sin(t*.6+1)*75],sx=x*170,sy=y*215/Math.sin(tip)
const bx=mix(idle[0],sx*Math.cos(yaw)-sy*Math.sin(yaw),h),bz=mix(idle[1],sx*Math.sin(yaw)+sy*Math.cos(yaw),h),R=56
w.on(at(move(bx,-26,bz),FLAT),({path})=>path(c=>c.ellipse(16,-10,R*.95,R*.95,0,0,TAU),SHADE,0))
for(let r=-1;r<=9;r++)for(let q=-12;q<=12;q++){
if(alone&&(q<-4||q>4||r>5))continue // beside words it is a board of its own, not a floor without end
const X=q*60,Z=r*60,p=w.point(X,0,Z);if(p[0]<left-60||p[0]>right+60||p[1]<top-80||p[1]>bottom+80)continue
const dx=X-bx,dz=Z-bz,d=Math.hypot(dx,dz)||1,to=Math.sqrt(d*d+86*86*Math.exp(-((d/210)**2))),k=to/d,small=Math.min(1,.5+d/330),turn=Math.sin(q*3+r*5)*.5*Math.exp(-((d/130)**2))
w.put(bx+dx*k,0,bz+dz*k,()=>w.prism(at(move(bx+dx*k,-26+26*small,bz+dz*k),turnY(turn),size(small),FLAT),TILE,52,{face:({path})=>path(c=>GLYPHS[WORD[((q+r)%5+5)%5]].forEach(s=>trace(c,s)),INK,0,INK,'evenodd')}))
}
w.put(bx,40,bz,()=>w.ball(bx,R-26,bz,R,LIME,at(turnZ(-bx/R),turnX(bz/R))))
w.flush()
}

/* Nao: the name means ship. Loaded, under way, and one box still being set down. */
/* The three pieces of its N: a post, a slope, a post. */
const NAO=[[[0,0],[28,0],[28,100],[0,100]],[[35,0],[69,52],[69,100],[35,48]],[[76,0],[104,0],[104,100],[76,100]]]
/** Its deck from above, the bow at the right, and the boxes on it: tones for every place, from the far row to the near one, stern to bow, bottom to top. */
const DECK=[[-196,-52],[96,-52],[150,-38],[182,-16],[192,0],[182,16],[150,38],[96,52],[-196,52]],STEEL=['#2b3140','#1c212d','#10131b'],CREAM=['#fffaf0','#ece2cf','#cdbfa6'],FOAM=['#d9f0fb','#b3d9ec','#86b7d0']
const CARGO=[[[CREAM,BLUE,CREAM,LIME],[LIME,CREAM,FOAM,STEEL],[STEEL,FOAM,CREAM],[BLUE,LIME]],[[FOAM,CREAM,BLUE],[BLUE,LIME,CREAM],[CREAM,STEEL],[FOAM]]]
function nao(g,t,x,y){
const w=sheet(g,236,388,1.14,-.68+Math.sin(t*.35)*.07+x*.5,.46+y*.16),swell=at(move(0,Math.sin(t*1.1)*4,0),turnZ(Math.sin(t*.9)*.016),turnX(Math.sin(t*.75+1)*.025))
const part=(...m)=>at(swell,...m)
// The sea: rings that spread from the hull, and short waves that pass by.
w.on(at(move(0,-62,0),FLAT),({path})=>{
for(let i=2;i>=0;i--){const k=(i+loop(t*.22,1))/3;path(c=>trace(c,DECK.map(([X,Y])=>[X*(1.05+k*.26)-8*k,Y*(1.16+k*.95)])),i?null:PAPER[1],LINE*(1.5-k*1.3),PAPER[0])}
path(c=>trace(c,DECK.map(([X,Y])=>[X-16,Y-20])),SHADE,0)
for(const [X,Y,l] of [[60,-128,34],[-90,-150,26],[190,-96,22],[-40,116,30],[130,132,24],[-180,122,20]]){const q=loop(X-t*16+250,500)-250;path(c=>{c.moveTo(q-l,Y);c.quadraticCurveTo(q-l/2,Y+9,q,Y);c.quadraticCurveTo(q+l/2,Y-9,q+l,Y)},null,LINE*1.3*Math.min(1,(250-Math.abs(q))/40),PAPER[0])}
})
// The hull with its white line at the water, and our mark on the side.
w.prism(part(move(0,-53,0),FLAT),[DECK.map(([X,Y])=>[X*.985,Y*.94])],18,{tones:CREAM})
w.prism(part(move(0,-13,0),FLAT),[DECK],62,{tones:BLUE,top:[PAPER[0],PAPER[0],PAPER[0]]})
w.on(part(move(-28,-13,52)),({path})=>{for(const p of NAO)path(c=>trace(c,p.map(([X,Y])=>[(X-52)*.44,(50-Y)*.44])),LIME[0],0)})
// The bridge at the stern, with its funnel.
const wall=CREAM,up=18,tall=132,roof=up+tall
for(let i=0;i<4;i++){const q=(i+loop(t*.35,1))/4;w.ball(-180+q*62,roof+32+q*34,-20-q*74,(7+q*13)*Math.min(1,(1-q)*3),[CREAM[0],PAPER[1],PAPER[2]])}
w.prism(part(move(-180,up+72,-18)),[box(20,176)],24,{tones:STEEL})
w.prism(part(move(-180,up+142,-18)),[box(21,16)],25,{tones:LIME})
w.prism(part(move(-150,up+tall/2,0)),[box(34,tall)],88,{tones:wall})
w.prism(part(move(-148,roof+9,0)),[box(44,18)],108,{tones:STEEL})
w.prism(part(move(-148,roof+21,0)),[box(48,7)],112,{tones:wall})
w.on(part(move(-150,up+tall/2,44)),({path})=>path(c=>{for(const h of [-46,-22,2,26,50])for(const q of [-7,7])c.rect(q-3,h-4,6,9)},INK,0))
w.on(part(move(-133,up+tall/2,0),turnY(Math.PI/2)),({path})=>path(c=>{for(const h of [34,52])for(const q of [-30,-10,10,30])c.rect(q-5,h-4,10,8)},INK,0))
// The boxes, far row first. Now and then the top one of a stack is lifted and set down again.
const L=60,H=34,D=46
CARGO.forEach((row,r)=>row.forEach((stack,b)=>stack.forEach((tones,k)=>{
const last=k===stack.length-1,q=loop(t*.5-(b*2+r)*.42,4.2),lift=last&&q<1?Math.sin(q*Math.PI)**2*20:0,X=-96+b*(L+3),Y=up+H/2+k*H+lift,Z=(r-.5)*(D+3)
w.prism(part(move(X,Y,Z)),[box(L,H)],D,{tones,face:({path})=>path(c=>{for(let i=1;i<9;i++){const p=-L/2+i*L/9;c.moveTo(p,-H/2+5);c.lineTo(p,H/2-5)}},null,LINE*.55,tones===STEEL?'#6b7488':INK)})
w.on(part(move(X+L/2,Y,Z),turnY(Math.PI/2)),({path})=>path(c=>{c.moveTo(0,-H/2);c.lineTo(0,H/2);for(const p of [-9,9]){c.moveTo(p,-H/2+5);c.lineTo(p,H/2-5)}},null,LINE*.6,tones===STEEL?'#6b7488':INK))
})))
// The mast at the bow.
w.tube(part(),[[160,up,0],[160,up+46,0]],3,INK);w.prism(part(move(172,up+38,0)),[box(22,14)],2,{tones:LIME})
}

/* Loads: the headline goes through the wash. */
const LOAD=[...'LOADS'].map((c,i)=>[letter(c,52),i])
function loads(g,t,x,y){
const w=sheet(g,236,338,1.12,-.46+Math.sin(t*.35)*.07+x*.55,.3+y*.2),shake=Math.sin(t*19)*.7
const W=262,H=318,D=200,front=D/2
w.on(at(move(0,-H/2,0),FLAT),({path})=>path(c=>c.rect(-W/2+16,-D/2-34,W+34,D+22),SHADE,0))
const body=at(move(shake,0,0))
w.prism(body,[box(W,H)],D,{top:WHITE})
w.on(at(body,move(0,0,front)),({path,clip})=>{
path(c=>{c.moveTo(-W/2,98);c.lineTo(W/2,98);c.moveTo(-W/2,-134);c.lineTo(W/2,-134)})
path(c=>c.roundRect(-114,112,74,32,4),PAPER[1]);path(c=>{c.moveTo(-100,128);c.lineTo(-54,128)})
for(const [px,r] of [[4,12],[40,12]]){path(c=>c.arc(px,128,r,0,TAU),PAPER[0]);const a=t*(px?.5:-.3)+px;path(c=>{c.moveTo(px,128);c.lineTo(px+Math.cos(a)*r,128+Math.sin(a)*r)})}
path(c=>c.roundRect(66,117,48,22,3),INK,0);path(c=>c.rect(72,125,36*loop(t*.06,1),6),BLUE[0],0)
// The drum, seen through the door.
const cy=-20
path(c=>c.arc(0,cy,84,0,TAU),PAPER[2])
clip(c=>c.arc(0,cy,84,0,TAU),()=>{
path(c=>c.arc(14,cy+8,84,0,TAU),PAPER[1]);path(c=>{for(let r=1;r<4;r++)for(let i=0;i<r*8;i++){const a=i/(r*8)*TAU+t*.9,X=14+Math.cos(a)*r*24,Y=cy+8+Math.sin(a)*r*24;c.moveTo(X+2,Y);c.arc(X,Y,2,0,TAU)}},INK,0)
const wave=k=>c=>{c.moveTo(-90,cy-90);for(let X=-90;X<=90;X+=10)c.lineTo(X,cy-34+k+Math.sin(X*.045+t*2.6+k)*7+X*.1*Math.sin(t*1.3));c.lineTo(90,cy-90);c.closePath()}
path(wave(9),BLUE[2]);
for(const [shape,i] of LOAD){
// Carried up along the wall, then it lets go and falls.
const k=loop(t*.16+i/5,1),up=ease(Math.min(1,k/.68)),a=-1.5+up*3.5,drop=Math.max(0,(k-.68)/.32)
const X=drop?mix(Math.cos(2)*50,Math.cos(-1.5)*50,drop):Math.cos(a)*50,Y=drop?mix(Math.sin(2)*50,-46,drop*drop):Math.sin(a)*50+4
w.prism(at(body,move(X,cy+Y,front-26),turnZ(Math.sin(k*TAU+i)*.8),turnY(Math.sin(t+i)*.35),turnX(Math.cos(t*.8+i)*.3)),shape,18,{top:WHITE})}
path(wave(0),BLUE[0])
})})
w.prism(at(body,move(0,-20,front+7)),[disc(106,48),hole(84,48)],14)
w.on(at(body,move(0,-20,front+14)),({path})=>{path(c=>c.arc(0,0,96,0,TAU),null,LINE*.6);path(c=>c.arc(0,0,70,2.1,2.75),null,3.4,PAPER[0])})
w.prism(at(body,move(101,-20,front+18)),[card(14,46,6)],10,{tones:BLUE})
}

/* Unhold: a cage with its door open, and the invoice that was held in it, folded into a crane and on its way. */
const BARS_=16,CAGE=[104,176,84]
/** A bar of the cage at angle `a`: up from the tray, then in under the ring. */
const wire=(a,[R,H,D]=CAGE)=>{const c=Math.sin(a),s=Math.cos(a),pts=[[c*R,0,s*R],[c*R,H*.5,s*R]];for(let i=0;i<=8;i++){const u=i/8*Math.PI/2;pts.push([c*R*Math.cos(u),H+Math.sin(u)*D,s*R*Math.cos(u)])}return pts}
const hoop=(r,y,from,to)=>Array.from({length:25},(_,i)=>{const a=from+(to-from)*i/24;return[Math.sin(a)*r,y,Math.cos(a)*r]})
function unhold(g,t,x,y,h,view){
const yaw=-.3+Math.sin(t*.4)*.1+x*.7,w=sheet(g,232,512,1.06,yaw,.26+y*.16),[R,H,D]=CAGE,top=H+D,sway=at(move(0,430,0),turnZ(Math.sin(t*.9)*.018),move(0,-430,0))
const spot=(m,[a,b,c])=>w.point(m[0]*a+m[1]*b+m[2]*c+m[3],m[4]*a+m[5]*b+m[6]*c+m[7],m[8]*a+m[9]*b+m[10]*c+m[11])
const near=a=>Math.cos(a-yaw)>0,DOOR=.34,SPAN=.52,inDoor=a=>Math.abs(Math.atan2(Math.sin(a-DOOR),Math.cos(a-DOOR)))<SPAN-.02
const bars=front=>{for(let i=0;i<BARS_;i++){const a=(i+.5)/BARS_*TAU;if(near(a)!==front)continue;const p=wire(a);w.tube(sway,inDoor(a)?p.slice(1).map((q,j)=>j?q:[q[0],H*.8,q[2]]):p,front?5:4,front?PAPER[0]:PAPER[1])}}
const hoops=front=>{const a=front?yaw-Math.PI/2:yaw+Math.PI/2;for(const [r,at_] of [[R,H*.8],[R,H]])w.tube(sway,hoop(r+1,at_,a,a+Math.PI),front?6:5,front?PAPER[0]:PAPER[1])}
// Its chain goes up out of the picture.
const [cx,cy]=spot(sway,[0,top+22,0]),reach=Math.max(0,cy-view[1]);for(let i=0;i*15<reach+15;i++){g.beginPath();g.ellipse(cx,cy-6-i*15,i%2?2.4:5.5,10,0,0,TAU);g.lineWidth=5.6;g.strokeStyle=INK;g.stroke();g.lineWidth=2.4;g.strokeStyle=PAPER[0];g.stroke()}
// The tray.
w.prism(at(sway,move(0,-13,0),FLAT),[disc(R+13,56)],20,{tones:ORANGE})
w.on(at(sway,move(0,-2.8,0),FLAT),({path})=>{path(c=>c.arc(0,0,R-3,0,TAU),ORANGE[2]);path(c=>c.arc(0,0,R-3,0,TAU))})
bars(false);hoops(false)
// The perch it sat on still swings.
const seat=at(sway,move(0,top-6,0),turnX(Math.sin(t*1.7)*.12),move(0,-top+6,0));for(const s of [-1,1])w.tube(seat,[[s*4,top-8,0],[s*30,H*.62,0]],2.4,PAPER[1]);w.tube(seat,[[-40,H*.62,0],[40,H*.62,0]],7,ORANGE[1])
hoops(true);bars(true)
w.prism(at(sway,move(0,top+3,0),FLAT),[disc(15)],9,{tones:ORANGE});w.tube(sway,Array.from({length:17},(_,i)=>{const a=i/16*TAU;return[Math.sin(a)*8,top+15+Math.cos(a)*8,0]}),3.6,PAPER[0])
// The door stands wide open.
const a1=DOOR+SPAN,hx=Math.sin(a1)*R,hz=Math.cos(a1)*R,wide=2*R*Math.sin(SPAN),open=2.42+Math.sin(t*1.1)*.13,tall=H*.8-3,door=at(sway,move(hx,1,hz),turnY(DOOR+Math.PI+open))
for(const u of [.33,.66])w.tube(door,[[wide*u,4,0],[wide*u,tall,0]],4,PAPER[0]);w.tube(door,[[0,tall*.5,0],[wide,tall*.5,0]],4,PAPER[0])
for(const p of [[[0,3,0],[wide,3,0]],[[0,tall,0],[wide,tall,0]],[[0,3,0],[0,tall,0]],[[wide,3,0],[wide,tall,0]]])w.tube(door,p,5.4,PAPER[0])
crane(g,350+Math.sin(t*.8)*8+x*14,212+Math.sin(t*1.25)*11+y*12,1.4,t,x)
}
/** An invoice folded into a crane, seen from a little below its flight. */
function crane(g,X,Y,k,t,x){
const beat=Math.sin(t*4.2),yaw=-.55+x*.5+Math.sin(t*.5)*.12,m=at(turnX(.3),turnY(yaw),turnZ(.2+beat*.03)),q=(a,b,c)=>[X+k*(m[0]*a+m[1]*(b-beat*4)+m[2]*c),Y-k*(m[4]*a+m[5]*(b-beat*4)+m[6]*c)]
const face=(pts,fill,line=LINE)=>{g.beginPath();trace(g,pts.map(p=>q(...p)));g.fillStyle=fill;g.fill();g.lineWidth=line;g.strokeStyle=INK;g.stroke()}
const wing=(s,fill)=>{const up=.5+beat*.55,L=92,tip=[-14,8+Math.sin(up)*L,s*Math.cos(up)*L],a=[27,8,s*3],b=[-27,8,s*3],on=(u,v)=>[0,1,2].map(i=>mix(mix(b[i],a[i],u),tip[i],v));face([b,a,tip],fill)
// What is written on it.
g.beginPath();for(const [v,from,to] of [[.14,.14,.52],[.27,.14,.74],[.4,.18,.66]]){g.moveTo(...q(...on(from,v)));g.lineTo(...q(...on(to,v)))}g.lineWidth=1.5;g.strokeStyle=INK;g.stroke();g.beginPath();trace(g,[on(.66,.09),on(.88,.09),on(.88,.2),on(.66,.2)].map(p=>q(...p)));g.fillStyle=ORANGE[1];g.fill();g.stroke()}
wing(-1,PAPER[1])
face([[6,-22,0],[-28,10,0],[-84,32,0]],PAPER[1]);face([[2,-22,0],[34,8,0],[56,70,0],[43,66,0]],PAPER[0]);face([[56,70,0],[41,62,0],[80,50,0]],ORANGE[1])
face([[-28,10,0],[2,-26,0],[34,9,0]],PAPER[1]);face([[2,-26,0],[34,9,0],[4,9,0]],PAPER[0])
wing(1,PAPER[0])
}

/* Efficacy: every event is a pass. */
const PASS=[card(124,192,14),hole(8,16).map(([x,y])=>[x,y+78])]
const SIGNS=[
c=>{for(let i=0;i<9;i++){const h=[10,24,40,20,46,30,14,34,12][i];c.moveTo(-36+i*9,-h/2);c.lineTo(-36+i*9,h/2)}},
c=>{trace(c,Array.from({length:32},(_,i)=>{const a=i/32*TAU,r=i%4<2?34:26;return[Math.cos(a)*r,Math.sin(a)*r]}));c.moveTo(12,0);c.arc(0,0,12,0,TAU)},
c=>trace(c,[[8,38],[-24,-6],[-3,-6],[-9,-38],[24,8],[3,8]]),
c=>{c.moveTo(34,0);c.arc(0,0,34,0,TAU);trace(c,arc(13,Math.PI/2,Math.PI/2+TAU,5).slice(0,-1));for(let i=0;i<5;i++){const a=Math.PI/2+i/5*TAU;c.moveTo(Math.cos(a)*13,Math.sin(a)*13);c.lineTo(Math.cos(a)*34,Math.sin(a)*34)}},
c=>{c.roundRect(-13,-8,26,44,13);c.moveTo(-23,12);c.arc(0,12,23,Math.PI,TAU);c.moveTo(0,-11);c.lineTo(0,-30);c.moveTo(-14,-30);c.lineTo(14,-30)},
c=>{trace(c,Array.from({length:10},(_,i)=>{const a=Math.PI/2+i/10*TAU,r=i%2?16:38;return[Math.cos(a)*r,Math.sin(a)*r]}))}
]
const BARS=[3,1,4,2,2,5,1,3,2,4,1,2,5,2,3]
function efficacy(g,t,x,y){
const w=sheet(g,240,372,1.2,0,.24+y*.2),spin=t*.28+x*1.5,R=132
w.prism(at(move(0,-122,0),FLAT),[disc(178,60)],18);w.prism(at(move(0,-110,0),FLAT),[disc(66,40)],8)
SIGNS.forEach((sign,i)=>{
const a=spin+i/6*TAU,X=Math.sin(a)*R,Z=Math.cos(a)*R,mine=i===1,hop=Math.max(0,Math.sin(t*1.4+i*1.05))*7
w.put(X,0,Z,()=>w.prism(at(move(X,2+hop,Z),turnY(a),turnX(-.1)),PASS,7,{tones:mine?GREEN:PAPER,top:mine?[GREEN[0],GREEN[1],GREEN[1]]:[PAPER[0],PAPER[0],PAPER[1]],
face:({path})=>{path(c=>c.roundRect(-50,-32,100,92,7),mine?PAPER[0]:PAPER[1],LINE*.7);path(c=>{c.save();c.translate(0,14);sign(c);c.restore()},null,i?LINE:3.4)
path(c=>{let X=-50;BARS.forEach((b,n)=>{if(n%2===0)c.rect(X,-82,b*1.7,24);X+=b*2.5})},mine?PAPER[0]:INK,0);path(c=>{c.moveTo(-50,-44);c.lineTo(20,-44)},null,LINE*1.6,mine?PAPER[0]:INK)},
behind:({path})=>{path(c=>c.arc(0,0,30,0,TAU));path(c=>c.arc(0,0,30,.4,2.4),null,5)}}))
})
w.put(0,0,0,()=>w.prism(at(move(0,-50,0),FLAT),[disc(12,20)],128))
w.flush()
}

/* Fest season: Incandescence, a flame at the heart of a labyrinth. */
const D=Math.PI/180
/** The rings of the labyrinth: radius, and where each has its openings. */
const RINGS=[[62,[200]],[94,[20,250]],[126,[140]],[158,[60,300]],[190,[270]]],SPOKES=[[62,94,300],[126,158,210],[158,190,340],[158,190,130]]
const WALLS=RINGS.flatMap(([r,gaps])=>{
const half=17/r/D,out=[],step=15
for(let a=0;a<360;a+=step)out.push([a,a+step])
let left=out;for(const gap of gaps)left=left.flatMap(([a,b])=>{const lo=gap-half,hi=gap+half,cut=[];if(b<=lo||a>=hi)return[[a,b]];if(a<lo)cut.push([a,lo]);if(b>hi)cut.push([hi,b]);return cut})
return left.map(([a,b])=>{const ends=gaps.some(q=>Math.abs(q+half-a)<.01),tail=gaps.some(q=>Math.abs(q-half-b)<.01),n=3,o=arc(r+4.5,a*D,b*D,n),i=arc(r-4.5,b*D,a*D,n),m=(a+b)/2*D
return{ring:[...o,...i],x:Math.cos(m)*r,y:Math.sin(m)*r,open:e=>e===n?!tail:e===2*n+1?!ends:false}})
}).concat(SPOKES.map(([a,b,q])=>{const c=Math.cos(q*D),s=Math.sin(q*D),p=(r,k)=>[c*r-s*k,s*r+c*k];return{ring:[p(a+4,-4),p(b-4,-4),p(b-4,4),p(a+4,4)],x:c*(a+b)/2,y:s*(a+b)/2}}))
const flame=(t,k)=>curve([[0,-6],[26,2],[38,28],[30,58],[14+Math.sin(t*3.1)*6,86],[6+Math.sin(t*2.6)*11,124],[-12+Math.sin(t*2.9+1)*6,92],[-20,72],[-32+Math.sin(t*3.4+2)*3,46],[-36,22],[-24,2]].map(([a,b])=>[a*k,b*k]),4)
function fests(g,t,x,y){
const yaw=.3+t*.05+x*.9,w=sheet(g,240,398,1.08,yaw,.72+y*.2),H=30
w.prism(at(move(0,-8,0),FLAT),[disc(212,64)],16,{top:[PAPER[1],PAPER[1],PAPER[1]]})
for(const m of WALLS)w.put(m.x,H/2,-m.y,()=>w.prism(at(move(0,H/2,0),FLAT),[m.ring],H,{open:m.open}))
// Somebody is on the way in.
const go=t*.35,rr=110;w.put(Math.cos(go)*rr,9,-Math.sin(go)*rr,()=>w.ball(Math.cos(go)*rr,12,-Math.sin(go)*rr,12,PINK))
w.put(0,40,0,()=>{
w.prism(at(move(0,5,0),FLAT),[disc(34,32)],10);w.prism(at(move(0,56,0),FLAT),[disc(10,20)],92);w.prism(at(move(0,106,0),FLAT),[disc(24,28)],10);w.prism(at(move(0,118,0),FLAT),[disc(30,32)],14)
w.prism(at(move(0,130,0),turnY(-yaw+.5+Math.sin(t*.9)*.25)),[flame(t,1.12)],16,{tones:PINK,top:[PINK[0],PINK[1],PINK[1]],face:({path})=>path(c=>trace(c,flame(t+.4,.56).map(([a,b])=>[a,b+6])),PAPER[0])})
})
w.flush()
}
const DRAW=[aloud,smallacre,budge,nao,loads,unhold,efficacy,fests]
/** Draws a cover. Its middle is at 240, 300, and at least 480 by 600 of it can be seen; `view` (left, top, right, bottom) tells how much more there is, and is filled. */
function cover(g,i,t,x,y,h,view=[0,0,480,600]){
const [ground,side,shadow]=COLOURS[i];tint(side,shadow);SHADE=shadow
g.fillStyle=ground;g.fillRect(view[0],view[1],view[2]-view[0],view[3]-view[1]);DRAW[i](g,t+i*3,x*h,y*h,h,view)
}
export { cover };
