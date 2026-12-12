// Light and shade on the linen are paired with the pigments of each work.
// The framed view is opt-in and lasts until the next reload.
const grounds = {
  eye:          ['#27504b', '#0d2422'],
  currents:     ['#665253', '#2f2531'],
  bosch:        ['#3d4843', '#19201f'],
  lices:        ['#404f68', '#202942'],
  goya:         ['#62716a', '#303c37'],
  avignon:      ['#734d3e', '#372623'],
  pool:         ['#22413f', '#0f1c20'],
  alfa:         ['#2d3c57', '#141b2c'],
  house:        ['#4a6350', '#20372c'],
  grove:        ['#604c39', '#2c251f'],
  plum:         ['#f4e5d2', '#c5ae97'],
  gosaku:       ['#314756', '#17232d'],
  conversation: ['#ebe4d5', '#bdb29d'],
  portrait:     ['#484753', '#252631'],
  ralia:        ['#f4e6d6', '#cdb59b']
};
let mountsOn=false;
function printFrame(work,image,inset) {
  const width=image.naturalWidth, height=image.naturalHeight;
  let scale=Math.min(vw/width,vh/height)*(inset ? .906 : 1);
  const side=(vw-width*scale)/2>=Math.max(252,214+vw*.05);
  // Reserve space for a slim caption beneath a wide picture, keeping the
  // image still when the eyelid is opened and closed.
  if(inset && !side) {
    const rail=(vw<=680 && vh>=500) ? Math.min(115,vh*.16) : clamp(vh*.09,Math.min(46,vh*.13),90);
    scale=Math.min(scale,(vh-rail*2)/height);
  }
  const w=Math.round(width*scale), h=Math.round(height*scale);
  const x=Math.round((vw-w)/2), y=Math.round((vh-h)/2);
  const at=([u,v])=>[x+u*w,y+v*h];
  const focus=at(work.point);
  // Keep the picture at native resolution for close-ups. Only the surround
  // is rasterized. Both renderers travel in identical page coordinates.
  return {
    work:{...work,point:[focus[0]/vw,focus[1]/vh]}, image, width:vw,height:vh,
    w:vw,h:vh,left:0,top:0,focus,entry:at(work.enter),
    side,print:{x,y,w,h}, box:[x/vw,y/vh,w/vw,h/vh]
  };
}

let weave;
function linen() {
  if(weave) return weave;
  const size=384;
  const tile=document.createElement('canvas');
  tile.width=tile.height=size;
  const c=tile.getContext('2d');
  const data=c.createImageData(size,size);
  // A fixed seed keeps the threads still on resize and reverse travel.
  let seed=1437;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
  const warp=Array.from({length:size},rand), weft=Array.from({length:size},rand);
  for(let i=0;i<size*size;i++){
    const u=i%size, v=Math.floor(i/size);
    const fiber=warp[u]*.62+weft[v]*.39+rand()+rand()*.62+((u+v)%2-.5)*.35;
    const value=fiber>0?255:0;
    data.data[4*i]=data.data[4*i+1]=data.data[4*i+2]=value;
    data.data[4*i+3]=Math.round(Math.abs(fiber)*11);
  }
  c.putImageData(data,0,0);
  return weave=tile;
}
function paintGround(f) {
  const {width,height,print:{x,y,w,h}}=f;
  const mat=document.createElement('canvas');
  mat.setAttribute('aria-hidden','true');
  const ratio=Math.min(window.devicePixelRatio||1,2,3900/Math.max(width,height),Math.sqrt(3200000/(width*height)));
  mat.width=Math.round(width*ratio);mat.height=Math.round(height*ratio);
  const c=mat.getContext('2d',{alpha:false});
  const [sun,shade]=grounds[f.work.id]||grounds.bosch;
  const light=c.createRadialGradient(.41,.14,.02,.48,.32,.86);
  c.save();
  c.scale(mat.width,mat.height);
  c.fillStyle=light;
  light.addColorStop(0,sun);light.addColorStop(1,shade);
  c.fillRect(0,0,1,1);
  c.restore();
  c.fillStyle=c.createPattern(linen(),'repeat');
  c.fillRect(0,0,mat.width,mat.height);
  c.scale(mat.width/width,mat.height/height);
  // The broad shadow describes the distance from the wall. A second, close
  // shadow and a sliver of reflected light define the edge of the sheet.
  const unit=clamp(h/820,.6,2);
  c.fillStyle='#19140f';
  for(const [blur,drop,tint] of [[31,10,'rgba(12,8,3,.26)'],[5,2,'rgba(12,8,3,.35)']]){
    c.shadowColor=tint;c.shadowBlur=blur*unit*ratio;c.shadowOffsetY=drop*unit*ratio;
    c.fillRect(x-1,y-1,w+2,h+2);
  }
  c.shadowColor='transparent';
  const edge=c.createLinearGradient(x,y,x+w*.54,y+h);
  edge.addColorStop(0,'#ffffff85');edge.addColorStop(.52,'#fff1de33');edge.addColorStop(1,'#00000050');
  c.strokeStyle=edge;c.lineWidth=1;c.strokeRect(x-.5,y-.5,w+1,h+1);
  return mat;
}
