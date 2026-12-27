/** The Work list (name, year, role, type), and its covers, which are drawn in covers.js and kept moving by live.js. The case studies are in studies.json. */
const P=[
['Aloud','2025','Brand, design, build','Product brand'],
['Smallacre','2025','Brand, design, build','Packaging and shop'],
['Budge','2023','Brand, design, build','Agency website'],
['Nao','2026','Brand, film, build','Freight company'],
['Loads','2024','Brand, design, build','Service company'],
['Unhold','2026','Product, brand, build','Finance app'],
['Efficacy','2024','UI/UX redesign','Campus app'],
['Fest season','2025','UI/UX co-lead, web','Festival websites']
]
/** The colours of each project: the ground of its cover, white things turned away and in shadow on it, the wall behind the cover, the light colour for its name there, and a dark shade of the ground for words that lie on it. */
const COLOURS=[
['#ffcf33','#ffe9a6','#e9b21d','#c8135e','#ffdc4a','#6f3c00'],
['#7ed09a','#d5efcf','#58b07a','#2d4f14','#d3f58f','#0f4a2a'],
['#6b8cff','#d3dcff','#4e6de0','#5320d4','#d6ff4b','#131f6b'],
['#cdf02a','#eefaae','#a4c516','#1b36b8','#e2ff62','#3b4a00'],
['#a6d8ff','#e0f1ff','#74b4ea','#2335fa','#c4e5ff','#0f2f78'],
['#62dbe8','#c8f3f6','#2fb3c4','#0b4a5c','#8ff0f8','#0b4a5c'],
['#ff9fcb','#ffdceb','#e77fb0','#0a6440','#ffb3d6','#7a0f45'],
['#9d84ff','#e0d8ff','#7e63e6','#33108a','#ff9ade','#2b0f78']
]
/** Logos: file name, then x, y and width on a cover of 480 by 600. */
const LOGOS=[['aloud',34,36,132],['smallacre',34,38,174],['budge',34,38,146],['nao',34,38,128],['loads',34,38,146],['unhold',34,36,168],['efficacy',34,36,184],['fests',30,28,146]]
/** What has to be seen of each drawing, however it moves: left, top, right, bottom. Rings, chains and the like may go on. */
const BOUNDS=[[110,110,404,540],[-80,110,560,602],[-124,24,560,640],[16,84,456,560],[44,110,474,580],[92,84,476,592],[20,184,456,610],[8,128,472,594]]
/** How a drawing of 480 by 600 lies in a frame of any shape: its scale (as large as fits, if none is given), where 0, 0 is, and what can be seen of the ground (left, top, right, bottom). Its middle is in the middle, or at `cx`, `cy` of the frame; then it stands alone beside words, and the last number of the view says so. */
const frame=(w,h,s=Math.min(w/480,h/600),cx,cy)=>{const x=w*(cx??.5)-240*s,y=h*(cy??.5)-300*s;return[s,x,y,[-x/s,-y/s,(w-x)/s,(h-y)/s,cx===undefined?0:1]]}
/** Where drawing `i` goes in a frame of w by h, so that all of it lies in the box x, y, bw, bh: its scale and its middle, as `frame` takes them. */
const settle=(i,w,h,x,y,bw,bh)=>{const [l,t,r,b]=BOUNDS[i],s=Math.min(bw/(r-l),bh/(b-t));return[s,(x+bw/2+(240-(l+r)/2)*s)/w,(y+bh/2+(300-(t+b)/2)*s)/h]}
export { P, COLOURS, LOGOS, frame, settle };
