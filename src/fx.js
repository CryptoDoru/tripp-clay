/**
 * Backgrounds. One small WebGL canvas paints every page's wallpaper at low resolution in 15-bit colour,
 * then stamps it onto that page's own <canvas>, so wallpapers scroll with the page and cost very little.
 */
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const HEAD = `precision highp float;
uniform vec2 R;uniform float T;uniform vec2 M;uniform float S;uniform float B;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float hp(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
float by(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
float bayer(vec2 a){return by(.25*a)*.0625+by(.5*a)*.25+by(a);}
vec3 c(float r,float g,float b){return vec3(r,g,b)/255.;}
`
const PAGES = {
  // clay sky: thick bands of colour that slide past each other
  sky: `vec3 page(vec2 u,vec2 q){float y=u.y+.05*sin(q.x*2.2+T*.12)+.09*(fbm(q*1.5+vec2(T*.03,0.))-.5)*2.;float b=y*7.+.35*sin(q.x*5.+sin(q.y*4.+T*.2)*1.6);float k=floor(b);float e=smoothstep(.0,.16,fract(b));
    vec3 a=k<1.?c(247.,181.,145.):k<2.?c(255.,141.,147.):k<3.?c(166.,96.,190.):k<4.?c(98.,94.,201.):k<5.?c(72.,68.,168.):k<6.?c(40.,37.,107.):c(26.,22.,72.);
    a*=.72+.28*e+.10*smoothstep(.7,1.,fract(b));vec2 g=floor(gl_FragCoord.xy);float st=step(.9988,hp(g))*step(.45,u.y)*step(.3,fract(hp(g+9.)+T*.2));return mix(a,vec3(1.,.94,.8),st);}`,
  // ink: orange paper, black smoke, hatched edges
  ink: `vec3 page(vec2 u,vec2 q){vec2 w=q*1.7+vec2(T*.02,-T*.035);float a=fbm(w+fbm(w*1.4+T*.02)*1.3);float edge=.60-.2*pow(abs(u.y-.52)*2.,2.)+.10*smoothstep(.5,.0,length(q-M));float d=a-edge+.06;
    float hat=sin((q.x*.8+q.y)*120.+a*36.);float ink=step(0.,d);ink=max(ink,step(-.085,d)*step(.15-(d+.085)*9.,hat));ink*=1.-step(.075,d)*step(.93,sin(a*150.));return mix(c(244.,87.,31.),c(18.,10.,8.),ink);}`,
  // tunnel: an underpass at night, driven too fast
  tunnel: `vec3 page(vec2 u,vec2 q){vec2 p=q-vec2(.5*R.x/R.y,.54)-(M-vec2(.5*R.x/R.y,.5))*.16;p.x+=.05*sin(T*.4);vec2 a=abs(p*vec2(.78,1.15));float d=max(a.x,a.y);float z=.22/max(d,.012);float s=T*2.4+S*7.;float side=step(a.y,a.x);
    float rib=step(.82,fract(z*1.4+s));float seam=side>.5?step(.9,fract(p.y/d*3.)):step(.94,fract(p.x/d*2.));float lamp=(1.-side)*step(0.,p.y)*step(.62,fract(z*.7+s*.5))*smoothstep(.22,.0,abs(abs(p.x/d)-.62));
    float lane=(1.-side)*step(p.y,0.)*step(.5,fract(z*1.4+s))*step(abs(p.x/d),.045);vec3 far=mix(c(255.,30.,62.),c(150.,40.,255.),smoothstep(-.35,.35,p.x));float f=exp(-z*.16);vec3 k=far*(.10+.42*(1.-f));k+=far*rib*.55*f;k+=c(90.,20.,60.)*seam*.6*f;
    k+=c(255.,120.,140.)*lamp*1.5;k+=c(255.,255.,255.)*lane*.8;k*=.35+.9*smoothstep(.0,.5,d)+smoothstep(.10,.0,d)*2.;return k;}`,
  // stripes: marker lines that lean away from you
  stripes: `vec3 page(vec2 u,vec2 q){vec2 d=q-M;float r=length(d);float x=q.x+.09*d.x/(r*r*9.+.35)+.012*sin(q.y*7.+floor(q.x*9.)*2.)+.02*(n(q*vec2(3.,5.))-.5)+.014*(n(vec2(q.x*30.,q.y*16.+floor(T*5.)))-.5);float l=sin(x*42.);
    return vec3(step(.12+.22*(n(q*vec2(9.,3.))-.5),l)*.96);}`,
  // field: flash photo of grass, no moon
  field: `vec3 page(vec2 u,vec2 q){float hz=.62+.02*n(vec2(q.x*4.,1.));float g=n(vec2(q.x*70./(1.4-u.y),q.y*26./(1.4-u.y)))*.6+n(q*90.)*.5;float fl=exp(-2.6*length((q-vec2(M.x,.2))*vec2(.6,1.)));vec3 a=mix(c(10.,18.,8.),c(196.,190.,96.),clamp(g*fl*2.1,0.,1.));a+=c(70.,46.,18.)*fl*step(.72,g);
    vec3 s=c(4.,5.,9.)+c(20.,22.,30.)*step(.9985,hp(floor(gl_FragCoord.xy)))*.8;return u.y>hz?s:a;}`,
  // xerox: yellow copy paper with toner in the corners
  xerox: `vec3 page(vec2 u,vec2 q){float t=n(q*3.)*.5+n(q*11.)*.3+hp(floor(gl_FragCoord.xy)+floor(T*3.))*.30;float e=min(min(u.x,1.-u.x)*R.x/R.y,min(u.y,1.-u.y));float k=step(.99,t+.55*smoothstep(.06*min(1.,R.x/R.y),.0,e));k=max(k,step(.9988,hp(floor(gl_FragCoord.xy))));
    float bar=smoothstep(.05,.0,abs(u.y-1.25+fract(T*.09)*1.6));return mix(c(246.,240.,92.)+bar*.25,c(14.,12.,8.),k);}`,
  // lobby: a hotel at closing time
  lobby: `vec3 page(vec2 u,vec2 q){float ax=R.x/R.y;vec2 p=q-vec2(.5*ax,.44)-(M-vec2(.5*ax,.5))*.05;vec3 k;float fl=-.13;
    if(p.y<fl){float z=.13/(-p.y+.03);vec2 f=vec2(p.x*z*3.,z*2.2);float t=step(.5,fract(f.x*.5+f.y*.5))*.5+step(.5,fract(f.x*.5-f.y*.5))*.5;k=mix(c(48.,30.,62.),c(108.,72.,112.),t);k+=c(255.,190.,210.)*.42*exp(-pow(abs(p.x)*3.,2.))*smoothstep(-.6,-.1,p.y);}
    else{k=mix(c(214.,150.,196.),c(74.,58.,128.),smoothstep(-.1,.5,p.y));k+=c(255.,214.,190.)*.3*exp(-7.*length(p-vec2(0.,.05)));for(int i=0;i<4;i++){float s=float(i);float w=.055+.035*s;float x=abs(p.x)-(.17+.2*s+.05*s*s);float col=step(abs(x),w*.5);float sh=.55+.45*sin((x/w)*18.);
      vec3 cc=mix(c(250.,196.,220.),c(92.,58.,120.),smoothstep(-.5,.5,x/w*sign(p.x)))*mix(.82,1.,sh);k=mix(k,cc,col*step(p.y,.42+.04*s));k=mix(k,c(255.,220.,230.),step(abs(x),w*.72)*step(abs(p.y-.42-.04*s),.012));}
      float lamp=exp(-60.*length((vec2(abs(p.x)-.52,p.y-.12))*vec2(1.,.7)));k+=c(255.,200.,130.)*lamp*1.3;k=mix(k,c(66.,50.,120.),smoothstep(.40,.56,p.y));k+=c(170.,190.,255.)*.7*smoothstep(.02,.0,abs(length((p-vec2(0.,.62))*vec2(.5,2.2))-.30));}
    return k*1.02;}`,
  // void: stars and a line of light, a printer's idea of space
  void: `vec3 page(vec2 u,vec2 q){vec3 k=vec3(0.);for(int i=0;i<3;i++){float s=float(i)+1.;vec2 g=(q+vec2(T*.006*s,0.)+M*.02*s)*(9.+7.*s);vec2 id=floor(g),f=fract(g)-.5;float r=h(id+s*17.);f+=(vec2(h(id+3.),h(id+5.))-.5)*.6;float tw=.5+.5*sin(T*(1.+r*3.)+r*40.);
      float st=step(.86,r)*tw;k+=vec3(.9,.92,1.)*st*(.0016/(dot(f,f)+.0016)+.35*smoothstep(.012,.0,abs(f.x))*smoothstep(.26,.0,abs(f.y))+.35*smoothstep(.012,.0,abs(f.y))*smoothstep(.26,.0,abs(f.x)));}
    vec2 l=q*4.+vec2(0.,T*.1);float w=abs(fbm(l+fbm(l+T*.05))-.5);k+=c(20.,34.,255.)*.5*smoothstep(.03,.0,w)*smoothstep(1.,.2,u.x);return k;}`,
  // liquid chrome for the contact page
  chrome: `vec3 page(vec2 u,vec2 q){vec2 p=q*1.6;p+=.35*vec2(sin(p.y*2.3+T*.25),cos(p.x*2.+T*.2));float a=fbm(p+fbm(p*1.3+T*.05)*1.4);float r=sin(a*22.)*.5+.5;vec3 k=mix(c(120.,170.,235.),c(236.,246.,255.),r);k=mix(k,c(20.,52.,150.),smoothstep(.72,.98,sin(a*22.+1.9)*.5+.5));k=mix(k,c(255.,150.,220.),.35*smoothstep(.8,1.,sin(a*11.+T*.2)));return k+.12*smoothstep(.35,.0,length(q-M));}`,
  // static for the TV room
  tvroom: `vec3 page(vec2 u,vec2 q){float w=sin(q.x*26.+sin(q.y*9.)*1.2)*sin(q.y*26.+sin(q.x*9.)*1.2);vec3 a=mix(c(142.,29.,58.),c(98.,14.,46.),step(.1,w));a=mix(a,c(232.,64.,44.),step(.72,w));float gl=exp(-3.2*length(q-vec2(.5*R.x/R.y,.5)));return a*(.28+.95*gl)*(.93+.07*step(.5,fract(T*5.)));}`,
  // the deck room follows the beat
  beat: `vec3 page(vec2 u,vec2 q){vec2 p=q-vec2(.5*R.x/R.y,.5);float a=atan(p.y,p.x),r=length(p);float s=sin(a*8.+sin(r*9.-T*.6)*2.2+T*.12);float k=step(0.,s+.25*sin(r*30.-T*1.4));vec3 x=mix(c(40.,37.,107.),c(28.,24.,82.),k);x=mix(x,c(98.,94.,201.),B*k*smoothstep(1.,.1,r));return x*(.7+.5*smoothstep(1.,.0,r));}`,
}
const TAIL = `void main(){vec2 u=gl_FragCoord.xy/R;vec3 k=page(u,gl_FragCoord.xy/R.y);float d=bayer(gl_FragCoord.xy)-.5;gl_FragColor=vec4(floor(clamp(k,0.,1.)*15.+.5+d*.9)/15.,1.);}`

export function backgrounds({ calm = false, beat = () => 0 } = {}) {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { antialias: false, preserveDrawingBuffer: true, powerPreference: 'low-power' })
  const list = [...document.querySelectorAll('canvas[data-fx]')].map((el) => ({ el, id: el.dataset.fx, x: el.getContext('2d'), on: false, seen: false }))
  if (!gl) { document.documentElement.classList.add('nogl'); return { frame() {} } }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  const progs = {}
  const prog = (id) => {
    if (id in progs) return progs[id]
    const p = gl.createProgram()
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, HEAD + PAGES[id] + TAIL]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(p, sh)
      if (import.meta.env.DEV && !gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(id, gl.getShaderInfoLog(sh))
    }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return (progs[id] = null)
    return (progs[id] = { p, u: Object.fromEntries(['R', 'T', 'M', 'S', 'B'].map((k) => [k, gl.getUniformLocation(p, k)])) })
  }
  const io = new IntersectionObserver((es) => es.forEach((e) => { list.find((l) => l.el === e.target).on = e.isIntersecting }), { rootMargin: '80px' })
  list.forEach((l) => io.observe(l.el))
  let last = -1
  return {
    /** t: seconds. pointer: client coordinates. Repaints whatever is on screen about 20 times a second. */
    frame(t, pointer) {
      if (t - last < 0.045) return
      last = t
      for (const l of list) {
        if (!l.on || (calm && l.seen)) continue
        const r = l.el.getBoundingClientRect(), k = innerWidth > 900 ? 3 : 2.5
        const w = Math.max(2, Math.round(r.width / k)), h = Math.max(2, Math.round(r.height / k)), g = prog(l.id)
        if (!g) continue
        if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h) }
        if (l.el.width !== w || l.el.height !== h) { l.el.width = w; l.el.height = h }
        gl.viewport(0, 0, w, h)
        gl.useProgram(g.p)
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
        gl.uniform2f(g.u.R, w, h)
        gl.uniform1f(g.u.T, calm ? 4 : t % 1000)
        gl.uniform2f(g.u.M, (pointer.x - r.left) / r.height, 1 - (pointer.y - r.top) / r.height)
        gl.uniform1f(g.u.S, -r.top / Math.max(1, innerHeight))
        gl.uniform1f(g.u.B, beat())
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        l.x.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h)
        l.seen = true
      }
    },
  }
}
