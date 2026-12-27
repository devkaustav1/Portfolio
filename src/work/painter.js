/** Draws covers away from the page, so that scrolling never waits for them. Asked and answered by live.js. */
import { cover } from './covers.js';
import { frame } from './art.js';
let sheet,pen
self.onmessage=({data:{id,i,w,h,pose,place}})=>{
// Thousands of thin lines are quick work for the processor, and too much for a small graphics chip. `willReadFrequently` keeps them away from it.
if(!sheet||sheet.width!==w||sheet.height!==h){sheet=new OffscreenCanvas(w,h);pen=sheet.getContext('2d',{willReadFrequently:true})}
const [s,x,y,view]=frame(w,h,...place);pen.setTransform(s,0,0,s,x,y);cover(pen,i,...pose,view)
const picture=sheet.transferToImageBitmap();self.postMessage({id,picture},[picture])
}
