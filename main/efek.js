// Rantai efek layar: bayangan kontak + pantulan cahaya antarbenda, pantulan genangan, bloom, berkas matahari, fokus kamera, blur gerak, warna.
import * as T from 'three';
const { max, min, tan, PI } = Math;
export function efek(ren, scene, cam, U, sky) {
  const c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2)); q.frustumCulled = false; sc.add(q);
  const hf = { type: T.HalfFloatType, depthBuffer: false }, rt = () => new T.WebGLRenderTarget(4, 4, hf), nil = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); nil.needsUpdate = true;
  const main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
  const B = [0, 1, 2, 3, 4, 5].map(rt), A = [rt(), rt()], R = rt(), D = [rt(), rt()], G = rt();
  const V2 = () => ({ value: new T.Vector2() }), kam = { nf: { value: new T.Vector2(cam.near, cam.far) }, tf: V2(), cw: { value: cam.matrixWorld }, pm: { value: cam.projectionMatrix } };
  const kepala = 'varying vec2 v;uniform sampler2D t,dp;uniform vec2 d,nf,tf;uniform mat4 cw,pm;float lz(vec2 p){float z=texture2D(dp,p).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}vec3 vp(vec2 p){float z=lz(p);return vec3((p*2.-1.)*tf*z,-z);}float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n';
  const M = (f, u = {}, def = {}) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, defines: def, uniforms: { t: { value: null }, dp: { value: main.depthTexture }, d: V2(), ...kam, ...u }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: kepala + f });
  const tr = M('void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i%2==0?-1.:1.,i<2?-1.:1.)*d;c+=min(texture2D(t,v+o).rgb,vec3(12.));}c*=.25;float l=max(c.r,max(c.g,c.b));if(!(l<1e4)){c=vec3(0.);l=0.;}gl_FragColor=vec4(c*smoothstep(.75,1.9,l),1.);}');
  const kecil = M('void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i%2==0?-1.:1.,i<2?-1.:1.)*d;c+=min(texture2D(t,v+o).rgb,vec3(8.));}gl_FragColor=vec4(c*.25,1.);}');
  const bl = M('void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}');
  // AO + pantulan warna dari permukaan sekitar (SSGI ringan)
  const ao = M(`void main(){vec3 p=vp(v);if(-p.z>48.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
    vec2 e=d;vec3 a1=vp(v+vec2(e.x,0.))-p,a2=p-vp(v-vec2(e.x,0.)),b1=vp(v+vec2(0.,e.y))-p,b2=p-vp(v-vec2(0.,e.y));vec3 n=normalize(cross(abs(a1.z)<abs(a2.z)?a1:a2,abs(b1.z)<abs(b2.z)?b1:b2));
    float r=1.1,rs=clamp(r/(-p.z*tf.y*2.),.012,.20),o=0.,ph=ign(gl_FragCoord.xy)*6.2832;vec3 g=vec3(0.);float asp=tf.x/tf.y;
    for(int i=0;i<N;i++){float k=(float(i)+.5)/float(N),w=ph+float(i)*2.39996;vec2 s=v+vec2(cos(w)/asp,sin(w))*rs*k;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)continue;vec3 u=vp(s)-p;float l2=dot(u,u),c=max(dot(n,u)/sqrt(l2+1e-4)-.09,0.)*r*r/(r*r+l2*1.6)*step(l2,r*r*5.);o+=c;
    #ifdef GI
    g+=min(textureLod(t,s,0.).rgb,vec3(3.))*c;
    #endif
    }float f=1.-smoothstep(28.,48.,-p.z);gl_FragColor=vec4(g/float(N)*f,1.-clamp(o/float(N)*2.3,0.,.82)*f);if(!(gl_FragColor.r<1e3))gl_FragColor=vec4(0.,0.,0.,1.);}`, {}, { N: 7 });
  const ab = M('void main(){float z=lz(v);vec4 c=texture2D(t,v);float w=1.;for(int i=-2;i<=2;i++){if(i==0)continue;vec2 s=v+d*float(i);float k=exp(-abs(lz(s)-z)*6./(1.+z*.12))*(i*i>1?.6:.9);c+=texture2D(t,s)*k;w+=k;}gl_FragColor=c/w;}');
  // Pantulan layar, hanya di permukaan jalan yang basah
  const sr = M(`uniform sampler2D gen;uniform float wt;void main(){gl_FragColor=vec4(0.);vec3 p=vp(v);if(-p.z>70.)return;vec3 w=(cw*vec4(p,1.)).xyz;if(w.y<.022||w.y>.115)return;
    float gp=texture2D(gen,w.xz/31.).b+.22*(texture2D(gen,w.xz/9.).g-.5)-(1.-wt)*.42,bs=smoothstep(.40,.60,gp);if(bs<.02)return;
    vec3 n=normalize((vec4(0.,1.,0.,0.)*cw).xyz),e=normalize(p),r=reflect(e,n);float fr=.07+.93*pow(1.-max(dot(-e,n),0.),4.);float st=.22+(-p.z)*.03,j=ign(gl_FragCoord.xy);vec3 s=p+n*.05+r*st*j;vec2 u=v;float hit=0.;
    for(int i=0;i<22;i++){s+=r*st;st*=1.17;vec4 h=pm*vec4(s,1.);u=h.xy/h.w*.5+.5;if(h.w<0.||u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float z=lz(u),df=-s.z-z;if(df>0.&&df<st*1.8+.25&&z<300.){vec3 a=s-r*st,b=s;for(int k=0;k<5;k++){vec3 m=(a+b)*.5;h=pm*vec4(m,1.);u=h.xy/h.w*.5+.5;if(-m.z>lz(u))b=m;else a=m;}hit=1.;break;}}
    if(hit>0.){vec2 g=smoothstep(vec2(0.),vec2(.09),u)*smoothstep(vec2(0.),vec2(.09),1.-u);vec3 c=min(textureLod(t,u,0.).rgb,vec3(6.));if(c.r+c.g+c.b<1e3)gl_FragColor=vec4(c,min(1.,bs*fr*g.x*g.y*1.15)*(1.-smoothstep(50.,70.,-p.z)));}}`, { gen: U.gen, wt: U.wt });
  // Berkas matahari
  const gr = M('uniform vec3 su;void main(){float s=0.,w=1.,j=ign(gl_FragCoord.xy);vec2 k=(su.xy-v)/18.;for(int i=0;i<16;i++){vec2 p=v+k*(float(i)+j);float a=step(400.,lz(clamp(p,0.,1.)));vec2 e=(p-su.xy)*vec2(tf.x/tf.y,1.);s+=a*w*exp(-dot(e,e)*9.);w*=.93;}gl_FragColor=vec4(vec3(s/11.*su.z),1.);}', { su: { value: new T.Vector3() } });
  const fin = M(`uniform sampler2D b0,b1,b2,tA,tR,tD,tG;uniform float w,ex,dy,kA,kR,kG,dof,fo,mb,ca,sh;uniform vec3 su,sc;uniform mat4 lama;
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    vec3 am(vec2 p){vec3 c=texture2D(t,p).rgb;return c.r+c.g+c.b<1e5?c:vec3(.1);}
    void main(){vec3 c=am(v);float z=lz(v);
    if(sh>0.){vec3 a=am(v+vec2(d.x,0.)),b=am(v-vec2(d.x,0.)),e=am(v+vec2(0.,d.y)),f=am(v-vec2(0.,d.y));vec3 mn=min(c,min(min(a,b),min(e,f))),mx=max(c,max(max(a,b),max(e,f)));c=clamp(c+(c-(a+b+e+f)*.25)*sh,mn,mx);}
    if(mb>.001&&z>7.5){vec4 q=lama*(cw*vec4(vp(v),1.));vec2 ve=clamp((v-(q.xy/q.w*.5+.5))*mb,vec2(-.022),vec2(.022))*smoothstep(7.5,13.,z);float n=1.,jt=ign(gl_FragCoord.xy);for(int i=1;i<6;i++){vec2 p=v-ve*(float(i)-3.5+jt)*.4;if(lz(p)>6.5){c+=am(p);n++;}}c/=n;}
    if(ca>0.){vec2 e=(v-.5)*dot(v-.5,v-.5)*ca;c.r=am(v+e).r;c.b=am(v-e).b;}
    if(kR>0.){vec4 r=texture2D(tR,v);c=mix(c,r.rgb/max(r.a,1e-3)*r.a+c*(1.-r.a)*0.+r.rgb*0.,0.);c=c*(1.-r.a)+r.rgb*r.a;}
    float l0=dot(c,vec3(.2126,.7152,.0722));
    if(kA>0.){vec4 a=texture2D(tA,v);float o=mix(a.a,1.,smoothstep(.9,2.6,l0));c+=a.rgb*(c/(l0+.12))*.55*kG;c*=mix(vec3(1.),mix(vec3(o),vec3(o,o*o*.15+o*.85,o*o*.25+o*.75),.6),kA);}
    if(dof>0.){float k=smoothstep(.12,.75,abs(z-fo)/(fo*.55+z*.45+.5))*dof;c=mix(c,texture2D(tD,v).rgb,k);}
    c+=(texture2D(b0,v).rgb*.34+texture2D(b1,v).rgb*.32+texture2D(b2,v).rgb*.30)*mix(1.,.45,dy);
    if(su.z>0.){float g=texture2D(tG,v).r;c+=sc*g*.42;float vis=0.;for(int i=0;i<4;i++)vis+=step(400.,lz(clamp(su.xy+vec2(i%2==0?-.006:.006,i<2?-.01:.01),0.,1.)));vis*=.25*su.z;vec2 ax=.5-su.xy,as=vec2(tf.x/tf.y,1.);if(vis>0.){float f=0.;f+=smoothstep(.065,.055,length((v-su.xy-ax*1.35)*as))*.035;f+=smoothstep(.030,.024,length((v-su.xy-ax*1.75)*as))*.05;f+=smoothstep(.115,.10,length((v-su.xy-ax*2.3)*as))*.018;c+=sc*mix(vec3(1.),vec3(.6,.9,1.),v.x)*f*vis;}}
    c*=ex;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(c*mix(vec3(.90,1.02,1.10),vec3(.96,1.,1.05),dy),c*mix(vec3(1.06,1.,.93),vec3(1.03,1.,.97),dy),smoothstep(.02,.45,l));c=aces(c);c=mix(vec3(dot(c,vec3(.33))),c,1.08);vec2 p=v-.5;c*=1.-dot(p,p)*mix(.75,.42,dy);c=pow(c,vec3(1./2.2));c+=(h(v*917.+w)-.5)*.018;gl_FragColor=vec4(c,1.);}`.replace("c=mix(c,r.rgb/max(r.a,1e-3)*r.a+c*(1.-r.a)*0.+r.rgb*0.,0.);", ''),
    { b0: { value: B[0].texture }, b1: { value: B[2].texture }, b2: { value: B[4].texture }, tA: { value: nil }, tR: { value: nil }, tD: { value: D[0].texture }, tG: { value: G.texture }, w: { value: 0 }, ex: { value: 1.12 }, dy: { value: 0 }, kA: { value: 0 }, kR: { value: 0 }, kG: { value: 0 }, dof: { value: 0 }, fo: { value: 4 }, mb: { value: 0 }, ca: { value: 0 }, sh: { value: 0 }, su: { value: new T.Vector3() }, sc: { value: new T.Vector3(1, 1, 1) }, lama: { value: new T.Matrix4() } });
  const u = fin.uniforms, pas = (m, to, src, dx = 0, dy = 0) => { if (src) m.uniforms.t.value = src.texture; m.uniforms.d.value.set(dx, dy); q.material = m; ren.setRenderTarget(to); ren.render(sc, c); };
  let lv = 1, W = 4, H = 4; const lama = new T.Matrix4(), s3 = new T.Vector3(), E = { fin, dof: 0, fokus: 4, gerak: 0, ca: 0, level: 1 };
  const ukur = () => { main.setSize(W, H); B.forEach((x, i) => { const k = [4, 8, 16][i >> 1]; x.setSize(max(2, W / k | 0), max(2, H / k | 0)); }); const k = lv > 1 ? 2 : 3; A.forEach(x => x.setSize(max(2, W / k | 0), max(2, H / k | 0))); R.setSize(max(2, W / 2 | 0), max(2, H / 2 | 0)); D.forEach(x => x.setSize(max(2, W / 4 | 0), max(2, H / 4 | 0))); G.setSize(max(2, W / 5 | 0), max(2, H / 5 | 0)); };
  E.size = (w, h) => { W = w; H = h; ukur(); };
  E.atur = n => { lv = E.level = n; const s = n > 1 ? 4 : 2; if (main.samples !== s) { main.samples = s; main.dispose(); } ao.defines.N = n > 1 ? 11 : 6; if (n > 1) ao.defines.GI = 1; else delete ao.defines.GI; ao.needsUpdate = true; u.tR.value = nil; ukur(); };
  E.render = t => { cam.updateMatrixWorld(); const th = tan(cam.fov * PI / 360); kam.tf.value.set(th * cam.aspect, th); ren.setRenderTarget(main); ren.render(scene, cam);
    pas(tr, B[0], main, 1 / W, 1 / H); let s = B[0]; for (let i = 0; i < 3; i++) { const a = B[i * 2], b = B[i * 2 + 1]; if (i) { pas(bl, a, s, 1 / s.width, 0); } pas(bl, b, a, 1 / a.width, 0); pas(bl, a, b, 0, 1 / a.height); s = a; }
    pas(ao, A[0], main, 1 / W, 1 / H); pas(ab, A[1], A[0], 1 / A[0].width, 0); pas(ab, A[0], A[1], 0, 1 / A[0].height); u.tA.value = A[0].texture; u.kA.value = 1; u.kG.value = lv > 1 ? 1 : 0;
    u.kR.value = 0; if (lv > 1 && U.wt.value > .1) { pas(sr, R, main, 1 / W, 1 / H); u.tR.value = R.texture; u.kR.value = 1; }
    if (E.dof > .02) { pas(kecil, D[0], main, 1 / W, 1 / H); for (let i = 1; i < 3; i++) { pas(bl, D[1], D[0], i / D[0].width, 0); pas(bl, D[0], D[1], 0, i / D[0].height); } } u.dof.value = E.dof > .02 ? min(1, E.dof) : 0; u.fo.value = E.fokus;
    // matahari di layar?
    s3.copy(sky.md.value).multiplyScalar(500).add(cam.position).project(cam); const f = -cam.matrixWorld.elements[8] * sky.md.value.x - cam.matrixWorld.elements[9] * sky.md.value.y - cam.matrixWorld.elements[10] * sky.md.value.z, k = f > .1 && sky.sz.value > 0 ? max(0, min(1, 1.7 - max(Math.abs(s3.x), Math.abs(s3.y)))) : 0; u.su.value.set(s3.x * .5 + .5, s3.y * .5 + .5, k); u.sc.value.copy(sky.mc.value); if (k > 0) { gr.uniforms.su.value.copy(u.su.value); pas(gr, G); }
    u.lama.value.copy(lama); u.mb.value = E.gerak; u.ca.value = E.ca; u.sh.value = .30; u.w.value = t % 10; pas(fin, null, main, 1 / W, 1 / H); lama.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); };
  return E;
}
