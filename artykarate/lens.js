// A pair of parallel image planes and a moving aperture in the near plane.
// All camera positions are in CSS pixels, independent of the render resolution.
const mix = (a,b,t) => a+(b-a)*t;
const clamp = (x,lo=0,hi=1) => Math.min(hi,Math.max(lo,x));
function ease(a,b,x) {
  const t = clamp((x-a)/(b-a));
  return t*t*(3-2*t);
}
const passages = {
  // shader, initial width factor, magnification of far painting, duration
  iris:   [0, .0063, 3.85, 2180],
  whirl:  [1, .0100, 2.16, 2310],
  sphere: [2, .0105, 2.45, 1990],
  window: [3, .0140, 1.70, 2290],
  dots:   [4, .0120, 1.25, 2100],
  trunks: [5, .0140, 1.40, 2200],
  light:  [6, .0210, 1.15, 1910],
  glass:  [7, .0285, 3.50, 2450],
  blossom:[8, .0110, 2.20, 2200],
};

function projection(a,b,t) {
  const {width:w,height:h,focus:[x,y]} = a;
  const [kind,scale,depth] = passages[a.work.effect];
  const diag = Math.hypot(w,h);
  const pan = ease(.055,.52,t);
  const zoom = Math.exp(4.3*Math.pow(clamp(t/.755),1.81));
  const px = mix(x,w/2,pan), py = mix(y,h/2,pan);
  const arrival = 1-ease(.505,1,t);
  const farZoom = Math.pow(depth,arrival**1.45);
  const [u,v] = b.entry;
  // Aim through the near detail into the next point of interest.
  // Limit this movement so even very tall windows stay on the canvas.
  const cx = clamp(mix(w/2,u,arrival), b.left+w*.5/farZoom,b.left+b.w-w*.5/farZoom);
  const cy = clamp(mix(h/2,v,arrival), b.top+h*.5/farZoom,b.top+b.h-h*.5/farZoom);
  // The glass in Bosch is a physical circle in the painting. Track its
  // painted rim as the camera advances, including on a tall screen.
  const radius = kind===7
    ? (a.print?.w||a.w)*scale*zoom*ease(.12,.36,t)
    : diag*scale*zoom*ease(.18,.43,t)*(1+2.8*ease(.41,.74,t));
  const turn = kind===1 ? ease(.095,.75,t) : 0;
  return {
    kind,px,py,radius,zoom,farZoom,cx,cy,
    aRot:turn*1.76,bRot:kind===1 ? -.57*ease(.27,.52,t)*arrival**3 : 0,
    speed:ease(.08,.55,t)*(1-ease(.57,.92,t)), t
  };
}

const vertex = `
  attribute vec2 coord;
  varying vec2 uv;
  void main() {
    uv=vec2(.5+coord.x*.5,.5-coord.y*.5);
    gl_Position=vec4(coord,0.,1.);
  }`;
const fragment = `
  precision highp float;
  varying vec2 uv;
  uniform sampler2D nearArt;
  uniform sampler2D farArt;
  uniform sampler2D nearMat, farMat;
  uniform vec4 nearBox, farBox;
  uniform vec2 size, center;
  uniform vec4 front, back;
  uniform vec2 rotation;
  uniform float radius, motion, time;
  uniform int mode;

  vec2 rotate(vec2 v,float a){
    float c=cos(a),s=sin(a);
    return vec2(c*v.x-s*v.y,s*v.x+c*v.y);
  }
  float rand(vec2 p){
    vec3 r=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    r+=dot(r,r.yzx+33.33);
    return fract((r.x+r.y)*r.z);
  }
  float noise(vec2 p){
    vec2 ip=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(rand(ip),rand(ip+vec2(1,0)),f.x),
               mix(rand(ip+vec2(0,1)),rand(ip+1.),f.x),f.y);
  }
  vec3 surface(sampler2D art,sampler2D ground,vec4 box,vec2 p){
    vec2 location=(p-box.xy)/box.zw;
    if((box.z<1. || box.w<1.) && (min(location.x,location.y)<0. || max(location.x,location.y)>1.))
      return texture2D(ground,p).rgb;
    return texture2D(art,location).rgb;
  }
  vec3 sampleArt(sampler2D art,sampler2D ground,vec4 box,vec2 origin,vec2 offset,float exposure){
    if (exposure<.001) return surface(art,ground,box,origin+offset);
    vec3 color=vec3(0.);
    float jitter=rand(gl_FragCoord.xy)-.5;
    for(int i=0;i<7;i++){
      float stepTime=(float(i)-3.+jitter)/6.;
      color+=surface(art,ground,box,origin+offset*(1.+exposure*stepTime));
    }
    return color/7.;
  }
  void main(){
    vec2 p=uv*size, ray=p-center;
    float diag=length(size);
    vec2 q=ray/diag;
    float r=max(.00001,radius/diag), d=length(q);
    float feather=.33;
    float glow=0.;
    float twist=0.;
    float refraction=1.;
    float cell=0.;
    if(mode==0){
      // A dark, soft-edged iris contracts around the next painting.
      d=length(q*vec2(.96,1.12));
      d*=.88+.18*noise(q*31.)+.07*noise(q*130.);
      feather=.44;
    } else if(mode==1){
      float angle=atan(q.y,q.x+.000001);
      float band=angle*5.+d*17.+rotation.x*4.;
      d*=1.+.12*sin(band)+.035*sin(band*2.);
      twist=motion*(.45-d)*.78;
      feather=.27;
    } else if(mode==2){
      feather=.115+smoothstep(.05,.5,r)*.25;
      glow=.13*exp(-abs(d-r)/(.045*r+.0001));
    } else if(mode==3){
      vec2 square=abs(q)*vec2(1.22,.91);
      d=max(square.x,square.y);
      feather=.08+.17*smoothstep(.04,.48,r);
    } else if(mode==4){
      // Stippled edge, with the flecks anchored in the surface.
      vec2 st=q*86.;
      float spots=length(fract(st)-.5);
      cell=rand(floor(st));
      d=d*(.86+.3*noise(q*28.))+.105*(cell-.42)+.087*(spots-.38);
      feather=.16;
    } else if(mode==5){
      // Open narrow, uneven vertical gaps along the tree trunks.
      d=abs(q.x+.005*sin(q.y*9.+q.x*43.))+.09*abs(q.y);
      d*=.65+noise(vec2(q.x*33.,q.y*1.6))*.75;
      feather=.32;
    } else if(mode==8){
      float petal=atan(q.y,q.x+.000001);
      d/=1.+.16*cos(5.*petal+.36)+.025*cos(10.*petal);
      feather=.16+.25*smoothstep(.04,.55,r);
      glow=.07*exp(-abs(d-r)/(.08*r+.0001));
    } else if(mode==7){
      float edge=clamp(d/r,0.,1.);
      float lens=motion*(1.-smoothstep(.33,.76,r));
      refraction=1.-.19*lens*(1.-edge*edge);
      feather=.065+.32*smoothstep(.13,.5,r);
      float reflection=.52-.33*dot(q/max(.0001,d),vec2(.707,.707));
      glow=reflection*.38*lens*exp(-abs(d-r)/(.035*r+.0001));
    } else {
      feather=.53;
      glow=.4*exp(-abs(d-r)/(.46*r+.0001));
    }
    float reveal=mode==7 ? smoothstep(.12,.365,time) : smoothstep(.2,.39,time);
    float factor=(1.-smoothstep(r*(1.-feather),r*(1.+feather),d))*reveal;
    factor=mix(factor,1.,smoothstep(.655,.726,time));
    vec3 a=vec3(0.), b=vec3(0.);
    if(factor<1.){
      vec2 offset=rotate(ray,-rotation.x-twist)*front.zw;
      a=sampleArt(nearArt,nearMat,nearBox,front.xy,offset,motion*.125);
      a*=1.-motion*(.15+.21*factor);
    }
    if(factor>0.){
      vec2 origin=mode==7 ? mix(center,size*.5,smoothstep(.32,.52,time)) : size*.5;
      vec2 offset=rotate(p-origin,-rotation.y-twist*.42)*back.zw*refraction;
      b=sampleArt(farArt,farMat,farBox,back.xy,offset,motion*.057);
    }
    vec3 color=mix(a,b,factor);
    color+=glow*motion*vec3(1.,.91,.72);
    gl_FragColor=vec4(color,1.);
  }`;

function createProjector(canvas) {
  if(location.protocol==='file:') return null;
  let gl;
  try {
    gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false});
    if(!gl) return null;
    const program=gl.createProgram();
    for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,code);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const attrib=gl.getAttribLocation(program,'coord');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(attrib);
    gl.vertexAttribPointer(attrib,2,gl.FLOAT,false,0,0);
    const loc={};
    for(const name of ['nearArt','farArt','nearMat','farMat','nearBox','farBox','size','center','front','back','rotation','radius','motion','mode','time']){
      loc[name]=gl.getUniformLocation(program,name);
    }
    gl.uniform1i(loc.nearArt,0);
    gl.uniform1i(loc.farArt,1);
    gl.uniform1i(loc.nearMat,2);
    gl.uniform1i(loc.farMat,3);
    const full=[0,0,1,1];
    const limit=gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const textures=new Map();
    function upload(image){
      if(textures.has(image)) return textures.get(image);
      if(Math.max(image.naturalWidth||image.width,image.naturalHeight||image.height)>limit) throw new Error('Texture too large');
      const tex=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,tex);
      for(const wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,wrap,gl.CLAMP_TO_EDGE);
      for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      textures.set(image,tex);
      return tex;
    }
    return {
      prepare(first,second) {
        if(gl.isContextLost()) throw new Error('Context lost');
        const layers=[first,second,first.mat||first,second.mat||second];
        for(const [image,tex] of textures){
          if(!layers.includes(image)){gl.deleteTexture(tex);textures.delete(image)}
        }
        layers.forEach((img,i)=>{
          gl.activeTexture(gl.TEXTURE0+i);
          gl.bindTexture(gl.TEXTURE_2D,upload(img));
        });
      },
      draw(a,b,k) {
        if(gl.isContextLost()) return false;
        const dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(2450000/(a.width*a.height)));
        const w=Math.round(a.width*dpr),h=Math.round(a.height*dpr);
        if(canvas.width!==w||canvas.height!==h) {
          canvas.width=w; canvas.height=h;
          gl.viewport(0,0,w,h);
        }
        gl.uniform4fv(loc.nearBox,a.box||full);
        gl.uniform4fv(loc.farBox,b.box||full);
        gl.uniform2f(loc.size,a.width,a.height);
        gl.uniform2f(loc.center,k.px,k.py);
        gl.uniform4f(loc.front,...a.work.point,1/(a.w*k.zoom),1/(a.h*k.zoom));
        gl.uniform4f(loc.back,(k.cx-b.left)/b.w,(k.cy-b.top)/b.h,1/(b.w*k.farZoom),1/(b.h*k.farZoom));
        gl.uniform2f(loc.rotation,k.aRot,k.bRot);
        gl.uniform1f(loc.radius,k.radius);
        gl.uniform1f(loc.motion,k.speed);
        gl.uniform1i(loc.mode,k.kind);
        gl.uniform1f(loc.time,k.t);
        gl.drawArrays(gl.TRIANGLES,0,3);
        return true;
      }
    };
  } catch(error) {
    console.warn('Using the two-dimensional camera.',error);
    return null;
  }
}

// The composited image layers also work offline and in browsers without WebGL.
function drawLayers(a,b,k) {
  const current=a.image.plane, next=b.image.plane;
  current.style.zIndex=0;
  next.style.zIndex=1;
  current.style.transform='translate('+(k.px-a.left)+'px,'+(k.py-a.top)+'px) rotate('+k.aRot+'rad) scale('+k.zoom+') translate('+(-a.w*a.work.point[0])+'px,'+(-a.h*a.work.point[1])+'px)';
  next.style.transform='translate('+(a.width/2-b.left)+'px,'+(a.height/2-b.top)+'px) rotate('+k.bRot+'rad) scale('+k.farZoom+') translate('+(b.left-k.cx)+'px,'+(b.top-k.cy)+'px)';
  const x=k.cx-b.left+(k.px-a.width/2)/k.farZoom;
  const y=k.cy-b.top+(k.py-a.height/2)/k.farZoom;
  const r=k.radius/k.farZoom;
  const dx=k.kind===3?r*.82:r;
  const dy=k.kind===5?b.h:r*1.1;
  next.style.clipPath=k.t>.718?'none':(k.kind===3||k.kind===5)
    ? 'inset('+(y-dy)+'px '+(b.w-x-dx)+'px '+(b.h-y-dy)+'px '+(x-dx)+'px)'
    : 'circle('+r+'px at '+x+'px '+y+'px)';
  next.style.opacity=ease(.23,.49,k.t);
}
