/**
 * Draws solid things as an illustration: flat tones, thin ink outlines, no perspective. Everything is a shape pushed
 * through space (`prism`), a ball or a tube. x goes right, y up, z towards the viewer; the camera turns round y, then tips.
 */
const INK='#141414',LINE=1.7
/** Three tones for whatever has no colour of its own: lit, turned away, in shadow. The shadows take on the colour of the ground, so every drawing sets its own (`tint`). */
const PAPER=['#fffaf0','#ece2cf','#cdbfa6']
const tint=(side,shadow)=>{PAPER[1]=side;PAPER[2]=shadow}
/** Placing things: every step moves, turns or scales what comes after it. */
const at=(...steps)=>steps.reduce((m,s)=>{const r=[];for(let i=0;i<3;i++){for(let j=0;j<3;j++)r[i*4+j]=m[i*4]*s[j]+m[i*4+1]*s[4+j]+m[i*4+2]*s[8+j];r[i*4+3]=m[i*4]*s[3]+m[i*4+1]*s[7]+m[i*4+2]*s[11]+m[i*4+3]}return r})
const move=(x,y,z=0)=>[1,0,0,x,0,1,0,y,0,0,1,z],size=(x,y=x,z=x)=>[x,0,0,0,0,y,0,0,0,0,z,0]
const turnX=a=>{const c=Math.cos(a),s=Math.sin(a);return[1,0,0,0,0,c,-s,0,0,s,c,0]}
const turnY=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,0,s,0,0,1,0,0,-s,0,c,0]}
const turnZ=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,-s,0,0,s,c,0,0,0,0,1,0]}
/** Lays a shape on the ground: what was its front looks up. */
const FLAT=turnX(-Math.PI/2)
/* Shapes run against the clock, their holes with it. */
const box=(w,h)=>[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]]
const arc=(r,a,b,n,x=0,y=0)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return[x+Math.cos(t)*r,y+Math.sin(t)*r]})
const disc=(r,n=36)=>arc(r,0,Math.PI*2,n).slice(0,-1)
const hole=(r,n=36)=>disc(r,n).reverse()
const card=(w,h,r,n=5)=>[[1,-1,-1],[1,1,0],[-1,1,1],[-1,-1,2]].flatMap(([x,y,q])=>arc(r,q*Math.PI/2,(q+1)*Math.PI/2,n,x*(w/2-r),y*(h/2-r)))
/** A closed curve through the points. */
const curve=(pts,n=5)=>pts.flatMap((b,i)=>{const a=pts.at(i-1),c=pts[(i+1)%pts.length],d=pts[(i+2)%pts.length];return Array.from({length:n},(_,k)=>{const t=k/n;return[0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t))})})
const trace=(g,pts,open)=>{pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));if(!open)g.closePath()}

/** Letters on a grid of 5 by 6. */
const LETTERS={
A:[[[0,0],[1.8,0],[1.8,1.4],[3.2,1.4],[3.2,0],[5,0],[5,4.8],[3.8,6],[1.2,6],[0,4.8]],[[1.8,3],[1.8,4.3],[3.2,4.3],[3.2,3]]],
B:[[[0,0],[3.8,0],[5,1.2],[5,2.4],[4.4,3],[5,3.6],[5,4.8],[3.8,6],[0,6]],[[1.7,1.4],[1.7,2.4],[3.3,2.4],[3.3,1.4]],[[1.7,3.6],[1.7,4.6],[3.3,4.6],[3.3,3.6]]],
D:[[[0,0],[3.6,0],[5,1.4],[5,4.6],[3.6,6],[0,6]],[[1.8,1.8],[1.8,4.2],[3.2,4.2],[3.2,1.8]]],
E:[[[0,0],[5,0],[5,1.6],[1.8,1.6],[1.8,2.3],[4.2,2.3],[4.2,3.7],[1.8,3.7],[1.8,4.4],[5,4.4],[5,6],[0,6]]],
G:[[[1.2,0],[5,0],[5,3.4],[2.6,3.4],[2.6,2.2],[3.3,2.2],[3.3,1.6],[1.8,1.6],[1.8,4.4],[5,4.4],[5,6],[1.2,6],[0,4.8],[0,1.2]]],
L:[[[0,0],[5,0],[5,1.7],[1.8,1.7],[1.8,6],[0,6]]],
O:[[[1.2,0],[3.8,0],[5,1.2],[5,4.8],[3.8,6],[1.2,6],[0,4.8],[0,1.2]],[[1.8,1.8],[1.8,4.2],[3.2,4.2],[3.2,1.8]]],
S:[[[0,0],[3.8,0],[5,1.2],[5,2.6],[4,3.7],[1.8,3.7],[1.8,4.4],[5,4.4],[5,6],[1.2,6],[0,4.8],[0,3.4],[1,2.3],[3.2,2.3],[3.2,1.6],[0,1.6]]],
U:[[[1.2,0],[3.8,0],[5,1.2],[5,6],[3.2,6],[3.2,1.8],[1.8,1.8],[1.8,6],[0,6],[0,1.2]]]
}
/** A letter with its middle at 0, 0 and `h` high. */
const letter=(c,h)=>LETTERS[c].map(ring=>ring.map(([x,y])=>[(x-2.5)*h/6,(y-3)*h/6]))

/** A sheet to draw things on, `cx` `cy` being where the middle of the world is. */
function sheet(g,cx,cy,scale,yaw,tip){
const cam=at(turnX(tip),turnY(yaw)),px=(m,x,y,z)=>[cx+scale*(m[0]*x+m[1]*y+m[2]*z+m[3]),cy-scale*(m[4]*x+m[5]*y+m[6]*z+m[7])]
const later=[]
g.lineJoin=g.lineCap='round'
const tone=(tones,nx,ny,nz)=>{const l=Math.hypot(nx,ny,nz)||1,k=(-.42*nx+.78*ny+.47*nz)/l;return tones[k>.6?0:k>.12?1:2]}
const ink=(w=LINE,c=INK)=>{g.strokeStyle=c;g.lineWidth=w;g.stroke()}
const self={
/** How near something is to the viewer. */
depth:(x,y,z)=>cam[8]*x+cam[9]*y+cam[10]*z,
point:(x,y,z)=>px(cam,x,y,z),
/** Things that may stand in front of each other are handed in with their place and drawn from the back. */
put:(x,y,z,draw)=>later.push([self.depth(x,y,z),draw]),
flush:()=>{later.sort((a,b)=>a[0]-b[0]).forEach(d=>d[1]());later.length=0},
/** `rings` is a shape and its holes, `d` how thick it is. `open` tells which sides (of the first ring) join the next piece and have no edge. `face` draws on its front, in the measures of the shape. */
prism(place,rings,d,{tones=PAPER,top=tones,line=LINE,open,face,behind}={}){
const m=at(cam,place),front=m[10]>0,z=front?d/2:-d/2,sides=[]
rings.forEach((ring,r)=>{
const n=ring.length,normal=ring.map((p,i)=>{const q=ring[(i+1)%n],x=q[1]-p[1],y=p[0]-q[0],l=Math.hypot(x,y)||1;return[x/l,y/l]})
const seen=normal.map(([x,y],i)=>m[8]*x+m[9]*y>1e-4&&!(open&&!r&&open(i)))
const edge=i=>{const a=(i-1+n)%n,b=i;if(open&&!r&&(open(a)||open(b)))return false;return seen[a]!==seen[b]||normal[a][0]*normal[b][0]+normal[a][1]*normal[b][1]<.8}
// Neighbours of one tone are drawn in one go.
let run=null
for(let i=0;i<n;i++){if(!seen[i]){run=null;continue}
const p=ring[i],q=ring[(i+1)%n],[x,y]=normal[i],fill=tone(tones,m[0]*x+m[1]*y,m[4]*x+m[5]*y,m[8]*x+m[9]*y),near=m[8]*(p[0]+q[0])/2+m[9]*(p[1]+q[1])/2,line=edge(i)
if(!run||line||run.fill!==fill){run={near,n:0,fill,low:[px(m,p[0],p[1],-d/2)],high:[px(m,p[0],p[1],d/2)],start:line,end:false};sides.push(run)}
run.low.push(px(m,q[0],q[1],-d/2));run.high.push(px(m,q[0],q[1],d/2));run.near=(run.near*run.n+near)/++run.n;run.end=edge((i+1)%n)}
})
sides.sort((a,b)=>a.near-b.near)
for(const {low,high,fill,start,end} of sides){
g.beginPath();trace(g,low.concat(high.slice().reverse()));g.fillStyle=fill;g.fill();ink(.7,fill)
g.beginPath();trace(g,low,true);trace(g,high,true);if(start){g.moveTo(...low[0]);g.lineTo(...high[0])}if(end){g.moveTo(...low.at(-1));g.lineTo(...high.at(-1))}ink(line)
}
if(Math.abs(m[10])<1e-3)return
g.beginPath();for(const ring of rings)trace(g,ring.map(p=>px(m,p[0],p[1],z)))
const s=front?1:-1,fill=tone(top,m[2]*s,m[6]*s,m[10]*s);g.fillStyle=fill;g.fill('evenodd')
if(open){ink(.7,fill);g.beginPath();rings[0].forEach((p,i,all)=>{if(open(i))return;const q=all[(i+1)%all.length];g.moveTo(...px(m,p[0],p[1],z));g.lineTo(...px(m,q[0],q[1],z))})}
if(line)ink(line)
const draw=front?face:behind;if(draw)self.on(at(place,move(0,0,z)),draw)
},
/** Draws on a plane that lies in space. `path` adds lines in the measures of that plane; the ink keeps its width. */
on(place,draw){
const m=at(cam,place),o=px(m,0,0,0)
draw({path(fn,fill,w=LINE*.8,c=INK,rule){g.beginPath();g.save();g.transform(scale*m[0],-scale*m[4],scale*m[1],-scale*m[5],o[0],o[1]);fn(g);g.restore();if(fill){g.fillStyle=fill;g.fill(rule||'nonzero')}if(w)ink(w,c)},clip(fn,inside){g.save();g.beginPath();g.save();g.transform(scale*m[0],-scale*m[4],scale*m[1],-scale*m[5],o[0],o[1]);fn(g);g.restore();g.clip();inside();g.restore()}})
},
ball(x,y,z,r,tones=PAPER,roll){
const [a,b]=self.point(x,y,z),R=r*scale
g.save();g.beginPath();g.arc(a,b,R,0,7);g.fillStyle=tones[1];g.fill();g.clip();g.beginPath();g.arc(a-R*.16,b-R*.2,R*.9,0,7);g.fillStyle=tones[0];g.fill()
if(roll){for(const spin of [0,1.05,2.1]){const m=at(cam,roll,turnY(spin));g.beginPath();let on=false;for(let i=0;i<=40;i++){const t=i/40*Math.PI*2,c=Math.cos(t)*r,s=Math.sin(t)*r;if(m[8]*c+m[9]*s<0){on=false;continue}const X=a+scale*(m[0]*c+m[1]*s),Y=b-scale*(m[4]*c+m[5]*s);on?g.lineTo(X,Y):g.moveTo(X,Y);on=true}ink(LINE*.7)}}
g.restore();g.beginPath();g.arc(a,b,R,0,7);ink()
},
tube(place,pts,w,color=PAPER[0]){
const m=at(cam,place),q=pts.map(p=>px(m,p[0],p[1],p[2]||0));g.beginPath();g.moveTo(...q[0]);for(let i=1;i<q.length-1;i++)g.quadraticCurveTo(...q[i],(q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2);g.lineTo(...q.at(-1));g.lineCap='butt';ink(w*scale+LINE*2);ink(w*scale,color);g.lineCap='round'
},
/** A young plant: two leaves and one between them, leaning with the wind. */
sprout(x,y,z,h,lean){
const [a,b]=self.point(x,y,z),s=h*scale/30
g.beginPath();for(const [dx,dy,bend] of [[lean*.5,-34,0],[-17+lean,-21,-1],[17+lean,-21,1]]){const X=a+dx*s,Y=b+dy*s,k=bend?bend*3:0,wx=bend?4:8,wy=bend?11:3
g.moveTo(a,b);g.quadraticCurveTo(a+(dx/2-wx+k)*s,b+(dy/2-wy)*s,X,Y);g.quadraticCurveTo(a+(dx/2+wx+k)*s,b+(dy/2+wy)*s,a,b)}
g.fillStyle=PAPER[0];g.fill();ink();g.beginPath();g.moveTo(a,b);g.lineTo(a+lean*.3*s,b-20*s);ink(LINE*.6)
},
line(pts,w=LINE*.7,c=INK,dash){g.beginPath();trace(g,pts.map(p=>px(cam,...p)),true);if(dash)g.setLineDash(dash);ink(w,c);if(dash)g.setLineDash([])}
}
return self
}
export { INK, LINE, PAPER, tint, FLAT, at, move, size, turnX, turnY, turnZ, box, arc, disc, hole, card, curve, trace, letter, sheet };
