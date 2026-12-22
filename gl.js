/* gl.js : mini moteur WebGL2. Un seul draw call instancié de boîtes low-poly.
   Normales dérivées dans le shader (flat shading) : aucun asset, aucune bibliothèque. */
(function(){const FB=window.FB=window.FB||{};
const M=FB.M={
 persp(f,a,n,z){const t=1/Math.tan(f/2);return[t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0]},
 mul(a,b){const o=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o},
 view(x,y,z,yaw,pit){const a=-yaw,b=-pit,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  const ry=[ca,0,-sa,0,0,1,0,0,sa,0,ca,0,0,0,0,1],rx=[1,0,0,0,0,cb,sb,0,0,-sb,cb,0,0,0,0,1],t=[1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1];
  return M.mul(rx,M.mul(ry,t))},
 proj(vp,x,y,z,w,h){const X=vp[0]*x+vp[4]*y+vp[8]*z+vp[12],Y=vp[1]*x+vp[5]*y+vp[9]*z+vp[13],Q=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];
  if(Q<.1)return null;return[(X/Q*.5+.5)*w,(1-(Y/Q*.5+.5))*h]}};
const VS=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 ip;layout(location=2)in vec3 is;layout(location=3)in vec3 ic;layout(location=4)in vec2 im;
uniform mat4 vp;uniform float t;out vec3 vc;out vec3 vw;out vec3 vl;
void main(){float c=cos(im.x),s=sin(im.x);vec3 l=p*is;float h=p.y+.5;l.x+=sin(t*2.+ip.x*1.7+ip.z)*im.y*h*h;
vec3 w=vec3(l.x*c+l.z*s,l.y,-l.x*s+l.z*c)+ip;vw=w;vc=ic;vl=p;gl_Position=vp*vec4(w,1.);}`;
const FS=`#version 300 es
precision highp float;in vec3 vc;in vec3 vw;in vec3 vl;uniform vec3 cam;uniform vec3 sky;uniform float lum;uniform vec2 fog;out vec4 o;
void main(){vec3 n=normalize(cross(dFdx(vw),dFdy(vw)));float d=max(dot(n,normalize(vec3(.5,1.,.3))),0.);
vec3 a=abs(vl);float e=step(1.5,step(.43,a.x)+step(.43,a.y)+step(.43,a.z));vec3 c=vc*lum*(.5+.55*d)*(1.-.4*e);float f=clamp((length(vw-cam)-fog.x)/fog.y,0.,1.);o=vec4(mix(c,sky,f),1.);}`;
FB.Renderer=function(cv,max){const gl=cv.getContext('webgl2',{antialias:true,alpha:false});if(!gl)return null;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
 const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
 gl.bindVertexArray(gl.createVertexArray());
 const V=new Float32Array([-.5,-.5,-.5,.5,-.5,-.5,.5,.5,-.5,-.5,.5,-.5,-.5,-.5,.5,.5,-.5,.5,.5,.5,.5,-.5,.5,.5]);
 const I=new Uint16Array([0,2,1,0,3,2,4,5,6,4,6,7,0,4,7,0,7,3,1,2,6,1,6,5,3,7,6,3,6,2,0,1,5,0,5,4]);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,V,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);
 const F=new Float32Array(max*11),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.bufferData(gl.ARRAY_BUFFER,F.byteLength,gl.DYNAMIC_DRAW);
 [[1,3,0],[2,3,12],[3,3,24],[4,2,36]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,44,o);gl.vertexAttribDivisor(l,1)});
 const U=n=>gl.getUniformLocation(pr,n),uvp=U('vp'),ut=U('t'),ucam=U('cam'),usky=U('sky'),ulum=U('lum'),ufog=U('fog');
 let n=0;gl.enable(gl.DEPTH_TEST);
 return{size(w,h){cv.width=w;cv.height=h;gl.viewport(0,0,w,h)},
  begin(){n=0},
  // boîte centrée en (x,y,z), taille (sx,sy,sz), couleur c, rotation Y, balancement (herbe), luminosité k
  box(x,y,z,sx,sy,sz,c,rot,sway,k){if(n>=max)return;const o=n++*11,m=k===undefined?1:k;
   F[o]=x;F[o+1]=y;F[o+2]=z;F[o+3]=sx;F[o+4]=sy;F[o+5]=sz;F[o+6]=c[0]*m;F[o+7]=c[1]*m;F[o+8]=c[2]*m;F[o+9]=rot||0;F[o+10]=sway||0},
  draw(vp,t,cam,sky,lum,fa,fb){gl.clearColor(sky[0],sky[1],sky[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniformMatrix4fv(uvp,false,vp);gl.uniform1f(ut,t);gl.uniform3fv(ucam,cam);gl.uniform3fv(usky,sky);gl.uniform1f(ulum,lum);gl.uniform2f(ufog,fa||20,fb||45);
   gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,F,0,n*11);gl.drawElementsInstanced(gl.TRIANGLES,36,gl.UNSIGNED_SHORT,0,n)}}};
})();
