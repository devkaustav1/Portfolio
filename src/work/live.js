import { cover } from './covers.js';
import { LOGOS, frame } from './art.js';
/** Keeps covers moving on the page. The drawing itself happens in painter.js, on a thread of its own. A canvas may have any shape: a cover is 4 by 5 and carries its logo, other shapes show more of the ground. */
const logos=LOGOS.map(()=>null),stills=LOGOS.map(()=>null),poses=LOGOS.map(()=>[0,0,0,0]),state=new WeakMap(),asked=new Map()
let worker,count=0,loading
const isCover=(c,place=[])=>place[1]===undefined&&Math.abs(c.height/c.width-1.25)<.01
const logoOn=(g,i,k)=>{const [,x,y,w]=LOGOS[i],logo=logos[i];if(!logo)return;g.setTransform(k,0,0,k,0,0);g.drawImage(logo,x,y,w,w*logo.naturalHeight/logo.naturalWidth)}
const show=(canvas,i,picture)=>{const g=canvas.getContext('2d');g.setTransform(1,0,0,1,0,0);g.drawImage(picture,0,0,canvas.width,canvas.height);const s=state.get(canvas);if(isCover(canvas,s.place))logoOn(g,i,canvas.width/480);s.shown=i;s.count++}
const ask=(canvas,i,w,h,pose,place=[])=>{const id=++count;asked.set(id,[canvas,i,pose,place]);worker.postMessage({id,i,w,h,pose,place})}
const give=({data:{id,picture}})=>{
const [canvas,i,pose,place]=asked.get(id);asked.delete(id)
// One that was asked for before the canvas changed its size would be stretched. It is asked for again.
if(canvas){const s=state.get(canvas);s.busy=false;if(s.want===i){if(picture.width===canvas.width&&picture.height===canvas.height)show(canvas,i,picture);else if(worker&&canvas.width&&canvas.height){s.busy=true;ask(canvas,i,canvas.width,canvas.height,pose,s.place)}}}
// The latest large picture of every cover is kept: it is there at once when the cover comes back.
if(isCover(picture,place)&&(!stills[i]||picture.width>=stills[i].width)){stills[i]?.close();stills[i]=picture;if(canvas)poses[i]=pose}else picture.close()
}
const start=()=>{
if(worker!==undefined)return
worker=null;if(typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined')return
try{worker=new Worker(new URL('./painter.js',import.meta.url),{type:'module'});worker.onmessage=give;worker.onerror=()=>{worker?.terminate();worker=null;for(const [canvas] of asked.values())if(canvas)state.get(canvas).busy=false;asked.clear()}}catch{worker=null}
}
/** Gets the logos, and a first picture of every cover, `w` dots wide. Runs once, however often it is asked for. */
function loadCovers(w=640){
if(loading||typeof Image==='undefined')return loading
start();if(worker)LOGOS.forEach((_,i)=>ask(null,i,w,Math.round(w*1.25),[i,0,0,0]))
return loading=Promise.all(LOGOS.map(async([slug],i)=>{const img=Object.assign(new Image(),{src:logoOf(i)});await img.decode().catch(()=>{});if(img.naturalWidth)logos[i]=img}))
}
const logoOf=i=>`./assets/work/covers/${LOGOS[i][0]}-ink.webp`
/** Shows illustration `i` on a canvas, `t` seconds into its movement. x and y are the pointer from -1 to 1, h is how much it is there. `place` (scale, and where its middle is) is for a drawing that does not fill its canvas in the usual way. */
function paint(canvas,i,t,x=0,y=0,h=0,place=[]){
void loadCovers()
let s=state.get(canvas);if(!s)state.set(canvas,s={busy:false,want:-1,shown:-1,count:0,pose:[0,0,0,0]})
s.want=i;s.place=place;s.pose=[t,x,y,h];if(s.shown!==i&&stills[i]&&isCover(canvas,place))show(canvas,i,stills[i])
if(s.busy)return
if(worker){s.busy=true;ask(canvas,i,canvas.width,canvas.height,[t,x,y,h],place);return}
const g=canvas.getContext('2d'),[k,left,top,view]=frame(canvas.width,canvas.height,...place);g.setTransform(k,0,0,k,left,top);cover(g,i,t,x,y,h,view);if(isCover(canvas,place)){logoOn(g,i,k);poses[i]=[t,x,y,h]}s.shown=i;s.count++
}
/** Whether a canvas has got the picture it asked for. */
const painted=canvas=>{const s=state.get(canvas);return !!s&&s.shown===s.want}
/** How many pictures a canvas has got so far. */
const drawn=canvas=>state.get(canvas)?.count||0
/** How the drawing on a canvas is turned right now. */
const leaning=canvas=>{const p=state.get(canvas)?.pose;return p?[p[1]*p[3],p[2]*p[3]]:[0,0]}
/** Where the pointer had turned a cover when it was drawn last. */
const turned=i=>[poses[i][1]*poses[i][3],poses[i][2]*poses[i][3]]
export { drawn, leaning, loadCovers, logoOf, paint, painted, turned };
