// 시안 세 가지: 색과 마무리 효과만 달라요. 학교 모양은 world.js 하나를 같이 써요.
(function () {
const head = `
uniform sampler2D tC; uniform sampler2D tD; uniform vec2 px; uniform float time; uniform float near; uniform float far;
varying vec2 vUv;
vec3 tone(vec3 c){ c*=EXPOSURE; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
vec3 S(vec2 u){ return tone(texture2D(tC,u).rgb); }
float Z(vec2 u){ float d=texture2D(tD,u).x; return near*far/(far-d*(far-near)); }
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*9.)*.08; }
`;
window.LOOKS = {
  film: { label: '빛바랜 필름 사진', toy: false,
    pal: { wall: '#e6dfcc', brick: '#93533c', frame: '#d9ddd2', glass: '#39474c', sand: '#d9c39a', sand2: '#c7ab7c', leaf: ['#4f6330', '#6d7a35', '#85853a', '#3f5429'], trunk: '#8d7f68', roof: '#58685c', gym: '#d8d2bf', gymRoof: '#4c6f78', skyGain: 1.0, sky: ['#5f97bd', '#d3dfda'], hill: ['#74866f', '#93a196'], hedge: '#46592f', sign: '#2f5c46' },
    sun: ['#fff0cf', 2.9], hemi: ['#cfe0ea', '#a08a62', 1.25], fog: ['#d6d9c8', 90, 420],
    frag: head.replace('EXPOSURE', '1.2') + `void main(){ vec2 u=vUv; vec2 c=u-.5; float r=dot(c,c);
      vec2 ca=c*r*.006; vec3 col=vec3(S(u+ca).r,S(u).g,S(u-ca).b);
      vec3 b=(S(u+px*vec2(1.2,.6))+S(u-px*vec2(1.2,.6))+S(u+px*vec2(-.6,1.2))+S(u-px*vec2(-.6,1.2)))*.25; col=mix(col,b,clamp(.45+r*.8,0.,1.));
      vec3 g=vec3(0.); for(int i=0;i<8;i++){ float a=float(i)*.785; g+=max(S(u+vec2(cos(a),sin(a))*px*14.)-.78,0.); } col+=g*.07*vec3(1.,.75,.5);
      float l=dot(col,vec3(.3,.59,.11)); col=mix(vec3(l),col,.8);
      col=col*vec3(.9,.88,.82)+vec3(.085,.075,.09); col=mix(col,col*vec3(1.06,1.01,.89),smoothstep(.35,.95,l)); col.b+=.025*(1.-l);
      col+=vec3(.17,.06,.01)*(1.-smoothstep(0.,.5,length((u-vec2(1.03,.75))*vec2(1.,.6))))*.55;
      col*=1.-r*.5; float gr=h(floor(u/px/1.4)+floor(mod(time,60.)*8.))-.5; col+=gr*.085*(1.-l*.5);
      gl_FragColor=vec4(col,1.); }` },
  water: { label: '따뜻한 수채화', toy: false,
    pal: { wall: '#fbf1dc', brick: '#cf7f5e', frame: '#ffffff', glass: '#7fa3b5', sand: '#fbdcab', sand2: '#f1c793', leaf: ['#7fa650', '#9dbb58', '#c3c45c', '#5f9156'], trunk: '#a98d70', roof: '#7fa08d', gym: '#f5e6cb', gymRoof: '#6fa5b5', skyGain: 1.25, sky: ['#5fb2e0', '#fdf0d2'], hill: ['#92b88f', '#b4cfc0'], hedge: '#73a052', sign: '#3d7d62' },
    sun: ['#fff1d2', 2.5], hemi: ['#e4f0ff', '#e0c391', 2.0], fog: ['#f2ead2', 90, 420],
    frag: head.replace('EXPOSURE', '.95') + `void main(){ vec2 w=vec2(fbm(vUv*38.)-.5,fbm(vUv*38.+9.)-.5); vec2 u=vUv+w*.0028;
      vec3 best=vec3(0.); float mv=9.;
      for(int q=0;q<4;q++){ vec2 sg=vec2(q<2?1.:-1.,(q==0||q==2)?1.:-1.); vec3 m=vec3(0.),s=vec3(0.);
        for(int i=0;i<4;i++)for(int j=0;j<4;j++){ vec3 c=S(u+sg*vec2(float(i),float(j))*px*1.35); m+=c; s+=c*c; }
        m/=16.; s=abs(s/16.-m*m); float v=s.r+s.g+s.b; if(v<mv){mv=v;best=m;} }
      vec3 col=best; float z=Z(u); vec2 e=px*1.3;
      float lap=abs(Z(u+vec2(e.x,0.))+Z(u-vec2(e.x,0.))-2.*z)+abs(Z(u+vec2(0.,e.y))+Z(u-vec2(0.,e.y))-2.*z);
      float ed=smoothstep(.025,.12,lap/z)*step(z,far*.5);
      float lc=dot(S(u+vec2(e.x,0.))-S(u-vec2(e.x,0.)),vec3(.33)); float ld=dot(S(u+vec2(0.,e.y))-S(u-vec2(0.,e.y)),vec3(.33));
      float lg=sqrt(lc*lc+ld*ld); col=mix(col,S(u),.7*smoothstep(.08,.3,lg)); ed=max(ed,smoothstep(.2,.6,lg)*.16);
      float l=dot(col,vec3(.3,.59,.11)); col=mix(vec3(l),col,1.22);
      float wash=fbm(vUv*vec2(7.,5.)+3.); col=mix(col,vec3(1.,.985,.94),.1+.24*smoothstep(.42,.75,wash));
      col*=.94+.12*fbm(vUv*60.); col=mix(col,vec3(.30,.22,.19),ed*(.45+.5*n(vUv*90.))*.85);
      float p=n(vUv/px/2.2)*.6+n(vUv/px/5.)*.4; col*=.955+.075*p;
      vec2 b=min(vUv,1.-vUv)/px; float edge=min(b.x,b.y)+(fbm(vUv*14.)-.5)*46.; col=mix(vec3(.985,.965,.915),col,smoothstep(2.,20.,edge));
      gl_FragColor=vec4(col,1.); }` },
  toy: { label: '입체 모형', toy: true,
    pal: { wall: '#fff3dd', brick: '#e0714f', frame: '#ffffff', glass: '#4f86a6', sand: '#ffdba6', sand2: '#fbcf92', leaf: ['#63b05a', '#86c45c', '#f0b548', '#3f9a66'], trunk: '#a8734c', roof: '#3f9a84', gym: '#ffe1b0', gymRoof: '#3a8fc0', skyGain: 2.0, sky: ['#3f9fdc', '#bfe6ee'], hill: ['#7cc48a', '#a5d9b4'], hedge: '#58a851', sign: '#1f6f5c' },
    sun: ['#fff4dc', 3.3], hemi: ['#dff2ff', '#f0c590', 1.5], fog: ['#d8f1f5', 120, 600],
    frag: head.replace('EXPOSURE', '.9') + `void main(){ vec2 u=vUv; float z=Z(u); float k=clamp(abs(u.y-.5)*2.-.42,0.,1.)*1.25; k=max(k,(1.-smoothstep(3.,9.,z))*.3);
      vec3 col=vec3(0.); float tot=0.; float r0=k*9.;
      for(int i=0;i<28;i++){ float a=float(i)*2.39996; float r=sqrt(float(i)/28.)*r0; vec3 c=S(u+vec2(cos(a),sin(a))*r*px); float w=1.+dot(c,c)*.4; col+=c*w; tot+=w; }
      col/=tot; float ao=0.; for(int i=0;i<12;i++){ float a=float(i)*2.4; float r=(float(i)+1.)*1.1*clamp(26./z,.35,1.); float d=z-Z(u+vec2(cos(a),sin(a))*r*px); ao+=smoothstep(.12,.6,d)*(1.-smoothstep(1.5,5.,d)); } col*=1.-ao/12.*.38*step(z,far*.5);
      float l=dot(col,vec3(.3,.59,.11)); col=mix(vec3(l),col,1.16); vec2 c=u-.5; col*=1.-dot(c,c)*.22; gl_FragColor=vec4(col,1.); }` }
};
})();
