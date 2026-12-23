/* Núcleo 3D "Halo estelar": Three.js + GSAP. Lê o estado do núcleo pela ponte window.JVC do script principal.
   Se algo aqui falhar, window.JV3D não fica pronto e o núcleo antigo continua desenhando. */
(async () => {
  /* import() em vez de <script type=module>: assim funciona também com dois cliques no arquivo */
  const THREE = await import('three');
  const { EffectComposer } = await import('three/addons/postprocessing/EffectComposer.js');
  const { RenderPass } = await import('three/addons/postprocessing/RenderPass.js');
  const { UnrealBloomPass } = await import('three/addons/postprocessing/UnrealBloomPass.js');
  const { OutputPass } = await import('three/addons/postprocessing/OutputPass.js');
  const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
  {
    const C = window.JVC;
    if (!C || !window.gsap) throw new Error('núcleo 3D: ponte ou GSAP ausente');
    const $ = (id) => document.getElementById(id);
    const TAU = Math.PI * 2,
      reduced = matchMedia('(prefers-reduced-motion: reduce)').matches,
      small = innerWidth < 760;
    const cv = $('core3d');
    const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75));
    renderer.setClearColor(0x01060c, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
    camera.position.set(0, 0, 9);
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.75, 0.32, 0.06);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    const accent = new THREE.Color('#19d8e6'),
      hot = new THREE.Color(),
      WHITE = new THREE.Color(1, 1, 1),
      WARM = new THREE.Color('#fff0d6');
    const P = { spin: 1, level: 0.12, voice: 0, listen: 0, build: 0 };
    /* estados do J.A.R.V.I.S. → comportamento do núcleo */
    const SP = {
      idle: { spin: 1, level: 0.12, voice: 0, listen: 0 },
      listening: { spin: 0.55, level: 0.3, voice: 0, listen: 1 },
      thinking: { spin: 2, level: 0.45, voice: 0, listen: 0 },
      tooling: { spin: 2.5, level: 0.55, voice: 0, listen: 0 },
      responding: { spin: 1.3, level: 0.35, voice: 0, listen: 0 },
      speaking: { spin: 1.3, level: 0.35, voice: 1, listen: 0 },
      error: { spin: 0.6, level: 0.3, voice: 0, listen: 0 },
    };

    /* ---------- texturas e materiais ---------- */
    const dotTex = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const x = c.getContext('2d'),
        g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.25, 'rgba(255,255,255,.75)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
      const t = new THREE.CanvasTexture(c);
      return t;
    })();
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    const tinted = [],
      hotMats = [];
    function mat(op, isHot) {
      op *= 0.62;
      const m = new THREE.MeshBasicMaterial({ ...add, opacity: op, side: THREE.DoubleSide, color: accent.clone() });
      m.userData.base = op;
      (isHot ? hotMats : tinted).push(m);
      return m;
    }
    function lmat(op, isHot) {
      op *= 0.7;
      const m = new THREE.LineBasicMaterial({ ...add, opacity: op, color: accent.clone() });
      m.userData.base = op;
      (isHot ? hotMats : tinted).push(m);
      return m;
    }
    const ptsMats = [],
      PSCALE = { value: 1000 },
      UD = { value: 9 };
    function pmat(op, isHot) {
      const m = new THREE.ShaderMaterial({
        ...add,
        uniforms: {
          uColor: { value: isHot ? hot : accent },
          uOp: { value: op },
          uTex: { value: dotTex },
          uPR: PSCALE,
          uD: UD,
        },
        vertexShader: `attribute float size;attribute float alpha;uniform float uPR;uniform float uD;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=max(size*uPR/-mv.z,1.);gl_Position=projectionMatrix*mv;vA=alpha*clamp(1.-(-mv.z-uD)*.32,.15,1.3);}`,
        fragmentShader: `uniform vec3 uColor;uniform float uOp;uniform sampler2D uTex;varying float vA;void main(){float a=texture2D(uTex,gl_PointCoord).a*vA*uOp;gl_FragColor=vec4(uColor*a,a);}`,
      });
      m.userData.base = op;
      ptsMats.push(m);
      return m;
    }

    function fmat(op) {
      const m = new THREE.ShaderMaterial({
        ...add,
        uniforms: { uColor: { value: accent }, uOp: { value: op }, uD: UD },
        vertexShader: `uniform float uD;varying float vF;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vF=clamp(1.-(-mv.z-uD)*.75,0.,1.25);gl_Position=projectionMatrix*mv;}`,
        fragmentShader: `uniform vec3 uColor;uniform float uOp;varying float vF;void main(){float a=uOp*vF*vF;gl_FragColor=vec4(uColor*a,a);}`,
      });
      m.userData.base = op;
      ptsMats.push(m);
      return m;
    }
    /* ---------- construtores de mostrador ---------- */
    const rig = new THREE.Group();
    scene.add(rig);
    function circle(r, z, op, hotC) {
      const pts = [];
      for (let i = 0; i < 256; i++) {
        const a = (i / 256) * TAU;
        pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
      }
      const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), lmat(op, hotC));
      l.position.z = z;
      return l;
    }
    function seg(r, w, n, fill, z, op, hotC) {
      const gs = [];
      for (let i = 0; i < n; i++) {
        const s = (i / n) * TAU;
        gs.push(new THREE.RingGeometry(r, r + w, 3, 1, s, (TAU / n) * fill));
      }
      const m = new THREE.Mesh(mergeGeometries(gs), mat(op, hotC));
      m.position.z = z;
      return m;
    }
    function arcs(r, w, list, z, op, hotC) {
      const gs = list.map(([s, l]) => new THREE.RingGeometry(r, r + w, Math.max(8, Math.round(l * 40)), 1, s, l));
      const m = new THREE.Mesh(mergeGeometries(gs), mat(op, hotC));
      m.position.z = z;
      return m;
    }
    function ticks(r, n, len, every, longLen, z, op) {
      const p = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          L = i % every === 0 ? longLen : len,
          c = Math.cos(a),
          s = Math.sin(a);
        p.push(c * r, s * r, 0, c * (r + L), s * (r + L), 0);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      const l = new THREE.LineSegments(g, lmat(op));
      l.position.z = z;
      return l;
    }

    const layers = [
      { o: circle(0.66, 0.18, 0.55), sp: 0 },
      { o: ticks(0.7, 72, 0.025, 6, 0.06, 0.16, 0.7), sp: -0.05 },
      {
        o: arcs(
          0.8,
          0.018,
          [
            [0, 1.6],
            [2.1, 1.2],
            [3.7, 2.0],
          ],
          0.12,
          0.75,
          true,
        ),
        sp: 0.13,
      },
    ];
    layers.forEach((L) => rig.add(L.o));

    /* núcleo de energia */
    const coreMat = new THREE.ShaderMaterial({
      ...add,
      uniforms: { uColor: { value: accent }, uT: { value: 0 }, uL: { value: 0 }, uOp: { value: 1 } },
      vertexShader: `varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);vP=position;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform vec3 uColor;uniform float uT;uniform float uL;uniform float uOp;varying vec3 vN;varying vec3 vV;varying vec3 vP;
  void main(){float n=sin(vP.x*7.+uT*1.3)*sin(vP.y*8.-uT*1.1)*sin(vP.z*6.+uT*.9);float f=pow(1.-max(dot(vN,vV),0.),2.4);
  float b=smoothstep(.55,1.,sin((vP.y+n*.18)*34.+uT*2.2))*(.35+uL);float c=smoothstep(.7,1.,sin(atan(vP.z,vP.x)*12.+uT*.6+n*2.))*.25;
  float cell=smoothstep(.82,1.,abs(sin(vP.x*22.+n))*abs(sin(vP.y*22.-n))*abs(sin(vP.z*22.)))*.5;vec3 warm=vec3(1.,.9,.74);vec3 col=uColor*(.05+f*.95+b*.42+c+cell)+vec3(1.)*pow(f,6.)*.25+warm*pow(1.-f,3.)*.22;float a=(.1+f*.62+b*.18+cell*.3+pow(1.-f,3.)*.12)*uOp;gl_FragColor=vec4(col*a,a);}`,
    });
    coreMat.depthTest = false;
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.44, 6), coreMat);
    rig.add(core);
    /* oclusor invisível: planetas e órbitas somem quando passam atrás da estrela */
    const occ = new THREE.Mesh(
      new THREE.SphereGeometry(0.43, 48, 32),
      new THREE.MeshBasicMaterial({ colorWrite: false }),
    );
    occ.renderOrder = -1;
    rig.add(occ);
    const spr = (s, op, isHot) => {
      const m = new THREE.SpriteMaterial({ map: dotTex, ...add, opacity: op, color: accent.clone() });
      m.userData.base = op;
      (isHot ? hotMats : tinted).push(m);
      const o = new THREE.Sprite(m);
      o.scale.set(s, s, 1);
      rig.add(o);
      return o;
    };
    const glowIn = spr(0.36, 0.22, true),
      glowOut = spr(2.2, 0.06);
    glowIn.material.depthTest = false;
    glowOut.material.depthTest = false;

    /* casca geodésica */
    const shellG = new THREE.IcosahedronGeometry(0.56, 1);
    const shell = new THREE.Group();
    shell.add(new THREE.LineSegments(new THREE.EdgesGeometry(shellG), lmat(0.32)));
    {
      const pos = shellG.attributes.position,
        seen = new Set(),
        v = [];
      for (let i = 0; i < pos.count; i++) {
        const k = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((x) => x.toFixed(3)).join();
        if (!seen.has(k)) {
          seen.add(k);
          v.push(pos.getX(i), pos.getY(i), pos.getZ(i));
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      const n = v.length / 3;
      g.setAttribute('size', new THREE.Float32BufferAttribute(new Array(n).fill(0.035), 1));
      g.setAttribute('alpha', new THREE.Float32BufferAttribute(new Array(n).fill(1), 1));
      shell.add(new THREE.Points(g, pmat(0.9, true)));
    }
    shell.children.forEach((c) => (c.material.depthTest = false));
    rig.add(shell);

    /* anel de voz */
    const WN = 200,
      wave = new THREE.LineLoop(
        new THREE.BufferGeometry().setAttribute(
          'position',
          new THREE.Float32BufferAttribute(new Float32Array(WN * 3), 3),
        ),
        lmat(0.85, true),
      );
    wave.position.z = 0.2;
    rig.add(wave);
    const wave2 = new THREE.LineLoop(
      new THREE.BufferGeometry().setAttribute(
        'position',
        new THREE.Float32BufferAttribute(new Float32Array(WN * 3), 3),
      ),
      lmat(0.4),
    );
    wave2.position.z = 0.21;
    rig.add(wave2);

    /* partículas em três camadas: nuvem em volta do núcleo, disco no plano dos anéis, estrelas ao fundo */
    function cloud(n, fn, op, isHot) {
      const p = new Float32Array(n * 3),
        s = new Float32Array(n),
        al = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const [x, y, z, sz, a] = fn();
        p.set([x, y, z], i * 3);
        s[i] = sz;
        al[i] = a;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      g.setAttribute('size', new THREE.BufferAttribute(s, 1));
      g.setAttribute('alpha', new THREE.BufferAttribute(al, 1));
      return new THREE.Points(g, pmat(op, isHot));
    }
    const R = Math.random,
      gauss = () => (R() + R() + R() - 1.5) / 1.5;
    const nebula = cloud(
      small ? 1100 : 2800,
      () => {
        const u = R() * 2 - 1,
          a = R() * TAU,
          q = Math.sqrt(1 - u * u),
          r = 0.95 + Math.pow(R(), 1.8) * 1.5 + gauss() * 0.08;
        return [
          Math.cos(a) * q * r,
          u * r * 0.9,
          Math.sin(a) * q * r,
          0.008 + Math.pow(R(), 5) * 0.04,
          0.35 + R() * 0.65,
        ];
      },
      1.05,
    );
    rig.add(nebula);
    const stars = cloud(
      small ? 450 : 1100,
      () => {
        const u = R() * 2 - 1,
          a = R() * TAU,
          q = Math.sqrt(1 - u * u),
          r = 6 + R() * 6;
        return [
          Math.cos(a) * q * r * 1.6,
          u * r,
          Math.sin(a) * q * r - 5,
          0.01 + Math.pow(R(), 6) * 0.05,
          0.3 + R() * 0.7,
        ];
      },
      0.5,
    );
    scene.add(stars);

    /* ========== HALO ESTELAR: núcleo como uma estrela viva, com coroa de fogo, vento solar e planetas ========== */
    const starG = new THREE.Group();
    rig.add(starG);
    /* coroa de fogo */
    const coronaMat = new THREE.ShaderMaterial({
      ...add,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: accent },
        uT: { value: 0 },
        uL: { value: 0 },
        uOp: { value: 1 },
        uF: { value: 0 },
        uE: { value: 0 },
        uEa: { value: 0 },
        uK: { value: small ? 1.35 : 1 },
      },
      vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        `uniform vec3 uColor;uniform float uT;uniform float uL;uniform float uOp;uniform float uF;uniform float uE;uniform float uEa;uniform float uK;varying vec2 vUv;NOISE
  void main(){vec2 p=(vUv*2.-1.)*1.7;float r=length(p);float a=atan(p.y,p.x);vec2 d=vec2(cos(a),sin(a));float R0=.43;
  float n1=fbm(d*2.2+vec2(uT*.09,-uT*.06)+vec2(0.,r*.8-uT*.2));float n2=fbm(d*4.8+vec2(-uT*.17,uT*.13)+r*2.6-uT*.42);
  float tongue=pow(1.-abs(fbm(d*3.2+vec2(uT*.05,r*1.8-uT*.35))*2.),5.);
  float da=abs(mod(a-uEa+3.14159265,6.2831853)-3.14159265);float er=uE*exp(-da*da*9.)*(.75+n2*.6);
  float reach=(.06+pow(clamp(n1+.55,0.,1.),2.)*.75+tongue*.32+(n2+.5)*.1+uL*.18+uF*.55)*uK+er;float x=max(r-R0,0.)/reach;
  float edge=smoothstep(R0-.03,R0+.015,r);float I=pow(clamp(1.-x,0.,1.),2.2)*edge*(.18+.95*smoothstep(-.15,.3,n1)*(.35+tongue)+uF*.5+er*1.2);
  float rays=pow(clamp(fbm(d*12.+vec2(uT*.04,-r*1.5))+.5,0.,1.),4.)*exp(-max(r-R0,0.)*3.)*.5*edge;
  float glow=exp(-max(r-R0,0.)*5.)*.07*edge;float v=(I+rays+glow)*uOp;
  vec3 col=mix(uColor,vec3(1.,.97,.9),clamp(I*I*.35,0.,1.));gl_FragColor=vec4(col*v,v);}`.replace(
          'NOISE',
          `vec2 hash(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return -1.0+2.0*fract(sin(p)*43758.5453123);}float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);vec2 u=f*f*(3.0-2.0*f);return mix(mix(dot(hash(i),f),dot(hash(i+vec2(1.,0.)),f-vec2(1.,0.)),u.x),mix(dot(hash(i+vec2(0.,1.)),f-vec2(0.,1.)),dot(hash(i+vec2(1.,1.)),f-vec2(1.,1.)),u.x),u.y);}float fbm(vec2 p){float v=0.;float a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.03;a*=.5;}return v;}`,
        ),
    });
    coronaMat.userData.base = 1;
    ptsMats.push(coronaMat);
    coronaMat.depthTest = false;
    const corona = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), coronaMat);
    corona.position.z = -0.02;
    starG.add(corona);
    /* vento solar: partículas saindo do núcleo */
    const WIND = small ? 700 : 1800;
    const windMat = new THREE.ShaderMaterial({
      ...add,
      uniforms: {
        uColor: { value: hot },
        uOp: { value: 0.9 },
        uTex: { value: dotTex },
        uPR: PSCALE,
        uD: UD,
        uT: { value: 0 },
      },
      vertexShader: `attribute vec4 aD;uniform float uPR;uniform float uD;uniform float uT;varying float vA;void main(){float sp=.06+aD.w*.1;float r=.48+mod(aD.w*7.31+uT*sp,2.5);vec3 p=aD.xyz*r;
  vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=max((.005+fract(aD.w*13.7)*.02)*uPR/-mv.z,1.);gl_Position=projectionMatrix*mv;
  vA=smoothstep(.48,.7,r)*(1.-smoothstep(1.1,2.9,r))*(.35+fract(aD.w*5.3)*.65)*clamp(1.-(-mv.z-uD)*.32,.15,1.3);}`,
      fragmentShader: `uniform vec3 uColor;uniform float uOp;uniform sampler2D uTex;varying float vA;void main(){float a=texture2D(uTex,gl_PointCoord).a*vA*uOp;gl_FragColor=vec4(uColor*a,a);}`,
    });
    windMat.userData.base = 0.9;
    ptsMats.push(windMat);
    {
      const d = new Float32Array(WIND * 4);
      for (let i = 0; i < WIND; i++) {
        const u = Math.random() * 2 - 1,
          a = Math.random() * TAU,
          q = Math.sqrt(1 - u * u);
        d.set([Math.cos(a) * q, u * 0.85, Math.sin(a) * q, Math.random()], i * 4);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('aD', new THREE.BufferAttribute(d, 4));
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(WIND * 3), 3));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 4);
      var wind = new THREE.Points(g, windMat);
      wind.frustumCulled = false;
      starG.add(wind);
    }
    /* halo médio: fio + arco de luz com cauda (um segundo arco acorda com atividade) */
    const arcMat = new THREE.ShaderMaterial({
      ...add,
      side: THREE.DoubleSide,
      uniforms: { uColor: { value: accent }, uOp: { value: 1 }, uB: { value: 0 }, uL: { value: 2.2 } },
      vertexShader: `varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform vec3 uColor;uniform float uOp;uniform float uB;uniform float uL;varying vec2 vP;void main(){float a=atan(vP.y,vP.x);
  float d=mod(-a,6.2831853);float d2=mod(3.14159265-a,6.2831853);float t1=pow(max(0.,1.-d/uL),1.8);float t2=pow(max(0.,1.-d2/(uL*.7)),1.8)*uB;
  float h=exp(-d*14.)+exp(-d2*14.)*uB;float al=(t1+t2)*uOp;vec3 col=mix(uColor,vec3(1.),clamp(h*.7,0.,1.));gl_FragColor=vec4(col*al,al);}`,
    });
    arcMat.userData.base = 0.95;
    ptsMats.push(arcMat);
    const haloArc = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.122, 256, 1), arcMat);
    haloArc.position.z = -0.06;
    const markers = [0, Math.PI].map((a0) => {
      const m = new THREE.SpriteMaterial({ map: dotTex, ...add, opacity: 0.9, color: accent.clone() });
      m.userData.base = 0.9;
      hotMats.push(m);
      const sp = new THREE.Sprite(m);
      sp.scale.setScalar(0.075);
      starG.add(sp);
      return { sp, a0 };
    });
    const starLayers = [
      { o: circle(1.11, -0.06, 0.28), sp: 0 },
      { o: haloArc, sp: 0.09 },
      { o: ticks(1.3, 144, 0.013, 12, 0.045, -0.18, 0.3), sp: -0.03 },
      {
        o: arcs(
          1.42,
          0.005,
          [
            [0.3, 1.4],
            [3.5, 1.0],
          ],
          -0.26,
          0.4,
        ),
        sp: 0.03,
      },
      { o: circle(1.74, -0.4, 0.16), sp: 0 },
    ];
    starLayers.forEach((L) => starG.add(L.o));
    /* planetas: duas órbitas finas, cada uma com seu planeta e um rastro curto */
    function mkOrbit(r, tx, ty, sp, N, head, spc, op, grp) {
      const g = new THREE.Group();
      g.rotation.set(tx, ty, 0);
      const lp = [];
      for (let i = 0; i < 512; i++) {
        const a = (i / 512) * TAU;
        lp.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
      }
      g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(lp), fmat(op)));
      const pos = new Float32Array(N * 3),
        size = new Float32Array(N),
        alpha = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const k = 1 - i / N;
        size[i] = i === 0 ? head : 0.005 + head * 0.45 * Math.pow(k, 3);
        alpha[i] = i === 0 ? 1 : Math.pow(k, 1.4) * 0.8;
      }
      const tg = new THREE.BufferGeometry();
      tg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      tg.setAttribute('size', new THREE.BufferAttribute(size, 1));
      tg.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
      g.add(new THREE.Points(tg, pmat(0.9, true)));
      grp.add(g);
      return { g, r, sp, a: Math.random() * TAU, pos, N, geo: tg, spc };
    }
    const planets = [
      mkOrbit(2.0, 1.2, 0.3, 0.15, 40, 0.075, 0.018, 0.3, starG),
      mkOrbit(1.56, -1.02, -0.5, -0.24, 34, 0.055, 0.02, 0.24, starG),
    ];

    /* onda de choque */
    const shock = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 160), mat(0, true));
    shock.position.z = 0.25;
    rig.add(shock);

    /* ---------- posição: o núcleo fica no centro do espaço do núcleo (corewrap) ---------- */
    let W = 1,
      H = 1,
      zTarget = 9;
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    function size() {
      W = innerWidth;
      H = innerHeight;
      renderer.setSize(W, H, false);
      composer.setSize(W, H);
      bloom.resolution.set(W / (light ? 3 : 2), H / (light ? 3 : 2));
      camera.aspect = W / H;
      PSCALE.value = (H * renderer.getPixelRatio()) / (2 * tanH);
      camera.updateProjectionMatrix();
    }
    let lastPlace = '';
    function place() {
      const r = $('corewrap').getBoundingClientRect();
      if (!r.width) return;
      const cx = r.left + r.width / 2,
        cy = r.top + r.height / 2 - 8,
        Rpx = Math.min(r.width, r.height) * 0.36 * (C.scale || 1);
      const ppu = Rpx * 0.8;
      zTarget = H / 2 / tanH / ppu;
      const key = [W, H, Math.round(cx), Math.round(cy)].join();
      if (key !== lastPlace) {
        lastPlace = key;
        camera.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H);
        camera.updateProjectionMatrix();
      }
    }
    addEventListener('resize', () => {
      size();
      lastPlace = '';
    });
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    addEventListener('pointermove', (e) => {
      mouse.tx = (e.clientX / W) * 2 - 1;
      mouse.ty = (e.clientY / H) * 2 - 1;
    });

    /* ---------- GSAP: abertura, estados, pulso ---------- */
    const kick = { v: 0 };
    function pulse(p = 1) {
      if (reduced) return;
      gsap.killTweensOf(kick);
      gsap
        .timeline()
        .to(kick, { v: p, duration: 0.12, ease: 'power2.out' })
        .to(kick, { v: 0, duration: 1.1, ease: 'elastic.out(1,.45)' });
      gsap.fromTo(
        shock.scale,
        { x: 0.5, y: 0.5 },
        { x: 2.6 * p + 0.4, y: 2.6 * p + 0.4, duration: 1.1, ease: 'power2.out' },
      );
      gsap.fromTo(shock.material.userData, { base: 0.9 * p }, { base: 0, duration: 1.1, ease: 'power1.out' });
    }
    let booted = false;
    function bootSeq() {
      if (booted) return;
      booted = true;
      const AL = layers.concat(starLayers);
      const tl = gsap.timeline({
        onComplete: () => {
          probe = { n: 0, t: 0, on: true };
        },
      });
      AL.forEach((L) => {
        L.o.scale.setScalar(0.4);
        L.o.rotation.z = -1.2;
        L.show = 0;
      });
      tl.set(P, { build: 0 })
        .to(P, { build: 1, duration: 0.7, ease: 'power3.out' }, 0)
        .fromTo(bloom, { strength: 2.2 }, { strength: 0.75, duration: 1.6, ease: 'power2.out' }, 0);
      AL.forEach((L, i) => {
        tl.to(L.o.scale, { x: 1, y: 1, z: 1, duration: 1.1, ease: 'expo.out' }, 0.15 + i * 0.07)
          .to(L.o.rotation, { z: 0, duration: 1.4, ease: 'expo.out' }, 0.15 + i * 0.07)
          .to(L, { show: 1, duration: 0.5 }, 0.15 + i * 0.07);
      });
      tl.add(() => pulse(1), 0.9);
      tl.fromTo(coronaMat.uniforms.uF, { value: 0 }, { value: 1.6, duration: 0.35, ease: 'power3.out' }, 1.25)
        .to(coronaMat.uniforms.uF, { value: 0, duration: 2.4, ease: 'power2.inOut' }, 1.6)
        .to(bloom, { strength: 1.6, duration: 0.3, ease: 'power2.out' }, 1.25)
        .to(bloom, { strength: 0.75, duration: 1.8, ease: 'power2.inOut' }, 1.55);
      if (reduced) tl.progress(1);
    }

    /* modo leve automático: se o computador não aguentar, reduz sozinho (#completo força o completo, #leve força o leve) */
    let light = false,
      probe = { n: 0, t: 0, on: false };
    function goLight() {
      if (light) return;
      light = true;
      renderer.setPixelRatio(1);
      size();
      lastPlace = '';
      [nebula, stars, wind].forEach((o) =>
        o.geometry.setDrawRange(0, (o.geometry.attributes.position.count * 0.45) | 0),
      );
    }
    if (location.hash === '#leve') goLight();

    /* ---------- holograma: girar e desmontar o núcleo em camadas ---------- */
    const PILHA = layers.concat(starLayers);
    /* quanto cada camada se afasta quando o núcleo abre: as da frente avançam, as de trás recuam */
    const ABRE = [0.55, 1.05, 1.6, -0.45, -0.45, -0.95, -1.35, -1.75];
    PILHA.forEach((L, i) => {
      L.z0 = L.o.position.z;
      L.abre = ABRE[i];
    });
    const ANCORAS = [
      [2, 1.9, 0.82],
      [1, 0.95, 0.78],
      [0, 2.1, 0.68],
      [3, -1.05, 1.12],
      [6, 0.9, 1.42],
      [7, -1.1, 1.74],
    ];
    const holo = {
      ex: 0,
      alvo: 0,
      rx: 0,
      ry: 0,
      ax: 0,
      ay: 0,
      vis: false,
      girar(dx, dy) {
        this.ay += dx;
        this.ax = THREE.MathUtils.clamp(this.ax + dy, -1.2, 1.2);
      },
      desmontar(v) {
        const era = this.alvo;
        this.alvo = THREE.MathUtils.clamp(+v || 0, 0, 1);
        if (this.alvo === 0) {
          this.ax = 0;
          this.ay = Math.round(this.ay / TAU) * TAU;
        }
        if (era > 0.4 !== this.alvo > 0.4) {
          pulse(0.8);
          const b = $('b-holo');
          if (b) b.setAttribute('aria-pressed', this.alvo > 0.4);
        }
      },
    };
    const caixaR = $('holo'),
      pt = new THREE.Vector3();
    let etiquetas = null;
    /* etiquetas em HTML presas às camadas do 3D */
    function rotulos() {
      const mostra = holo.ex > 0.45;
      if (mostra !== holo.vis) {
        holo.vis = mostra;
        caixaR.classList.toggle('on', mostra);
        if (mostra) {
          etiquetas = (window.JVcamadas?.() || []).map(([abre, nome, valor]) => {
            const g = document.createElement('button');
            g.dataset.open = abre;
            const n = document.createElement('small'),
              v = document.createElement('b');
            n.textContent = nome;
            v.textContent = valor;
            g.append(n, v);
            const f = document.createElement('i');
            return { g, f };
          });
          caixaR.replaceChildren(...etiquetas.flatMap((e) => [e.f, e.g]));
        }
      }
      if (!mostra || !etiquetas) return;
      const q = caixaR.getBoundingClientRect();
      rig.updateMatrixWorld();
      const pos = etiquetas.map((e, i) => {
        const [cam, ang, raio] = ANCORAS[i];
        pt.set(Math.cos(ang) * raio, Math.sin(ang) * raio, PILHA[cam].o.position.z);
        rig.localToWorld(pt);
        pt.project(camera);
        return { e, x: (pt.x * 0.5 + 0.5) * W - q.left, y: (-pt.y * 0.5 + 0.5) * H - q.top };
      });
      /* três em cima e três embaixo, na ordem em que aparecem na tela, para as linhas não se cruzarem */
      const porY = [...pos].sort((a, b) => a.y - b.y);
      [porY.slice(0, 3), porY.slice(3)].forEach((linha, baixo) =>
        linha
          .sort((a, b) => a.x - b.x)
          .forEach((p, i) => {
            const lw = p.e.g.offsetWidth,
              vao = q.width / 3,
              lx = THREE.MathUtils.clamp(vao * (i + 0.5), lw / 2, q.width - lw / 2),
              ly = baixo ? q.height - 52 : 20;
            p.e.g.style.transform = `translate(${(lx - lw / 2).toFixed(1)}px,${(ly - 18).toFixed(1)}px)`;
            const y0 = baixo ? ly - 20 : ly + 20,
              dx = p.x - lx,
              dy = p.y - y0;
            p.e.f.style.cssText = `width:${Math.hypot(dx, dy).toFixed(1)}px;transform:translate(${lx.toFixed(1)}px,${y0.toFixed(1)}px) rotate(${Math.atan2(dy, dx).toFixed(4)}rad)`;
          }),
      );
    }

    /* ---------- laço ---------- */
    const clock = new THREE.Clock();
    let t = 0,
      fc = 0,
      ft = 0,
      cur = null,
      lastR = 0;
    function frame(ts) {
      requestAnimationFrame(frame);
      if (window.JVmapOpen || window.JVstealth) return;
      /* enquanto ele fala, se "aliviar a animação" estiver ligado no Diagnóstico, desenha a ~24 fps para a voz não travar */
      if (C.speaking && C.freeze && ts - lastR < 40) return;
    /* a IA local usa o mesmo processador: enquanto ela pensa, a animação cai para ~8 fps */
    if (window.JVpoupar && ts - lastR < 120) return;
      lastR = ts;
      if (!booted) {
        clock.getDelta();
        if (!window.JV3D.ok) {
          window.JV3D.ok = true;
          cv.style.display = 'block';
          const old = $('scene');
          if (old) old.style.display = 'none';
        }
        return;
      }
      const dt = Math.min(0.05, clock.getDelta());
      t += dt;
      fc++;
      ft += dt;
      if (ft >= 1) {
        if (probe.on && !light && !location.hash.includes('completo') && !(C.speaking && C.freeze)) {
          probe.n++;
          probe.t += fc;
          if (probe.n >= 3) {
            probe.on = false;
            if (probe.t / 3 < 38) goLight();
          }
        }
        fc = 0;
        ft = 0;
      }
      if (C.state !== cur) {
        cur = C.state;
        const s = SP[cur] || SP.idle;
        gsap.to(P, { ...s, duration: reduced ? 0 : 0.9, ease: 'power2.inOut' });
        if (cur === 'thinking') pulse(0.6);
      }
      const c = C.col;
      if (c) accent.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
      const syl = Math.max(0, Math.sin(t * 8.7) * Math.sin(t * 2.1 + 1)) + Math.max(0, Math.sin(t * 13.3 + 2)) * 0.35;
      const breathe = Math.sin((t * TAU) / 8);
      const live = P.level + P.voice * syl * 0.55 + kick.v * 0.6 + (C.mic || 0) * 0.5;
      hot.copy(accent).lerp(WHITE, 0.4);
      tinted.forEach((m) => {
        m.color.copy(accent);
        m.opacity = m.userData.base * P.build;
      });
      hotMats.forEach((m) => {
        m.color.copy(hot);
        m.opacity = m.userData.base * P.build;
      });
      ptsMats.forEach((m) => (m.uniforms.uOp.value = m.userData.base * P.build));
      layers.concat(starLayers).forEach((L) => {
        L.o.rotation.z += dt * L.sp * P.spin * (1 + kick.v * 2.5);
        if (L.show !== undefined) {
          const m = L.o.material;
          if (m.uniforms && m.uniforms.uOp) m.uniforms.uOp.value *= L.show;
          else m.opacity *= L.show;
        }
      });
      const act = THREE.MathUtils.clamp(P.spin - 1, 0, 1);
      arcMat.uniforms.uB.value += (act - arcMat.uniforms.uB.value) * Math.min(1, dt * 3);
      arcMat.uniforms.uL.value = 2.2 + act * 0.8;
      haloArc.scale.setScalar(1 + P.voice * syl * 0.025 + kick.v * 0.04);
      coronaMat.uniforms.uT.value += dt * (1 + P.spin * 0.25 + kick.v * 3);
      coronaMat.uniforms.uL.value = live;
      corona.quaternion.copy(rig.quaternion).invert().multiply(camera.quaternion);
      corona.scale.setScalar(1 + kick.v * 0.08);
      coronaMat.uniforms.uOp.value *= 1 + breathe * 0.1;
      glowIn.material.color.lerp(WARM, 0.6);
      windMat.uniforms.uT.value += dt * (1 + P.spin * 0.45 + kick.v * 6);
      markers.forEach((m) => {
        const a = m.a0 + t * 0.07 * P.spin;
        m.sp.position.set(Math.cos(a) * 1.74, Math.sin(a) * 1.74, starLayers[4].o.position.z);
      });
      planets.forEach((o) => {
        o.a += dt * o.sp * (0.7 + P.spin * 0.3) * (1 + kick.v * 3);
        for (let i = 0; i < o.N; i++) {
          const a = o.a - i * o.spc * Math.sign(o.sp);
          o.pos[i * 3] = Math.cos(a) * o.r;
          o.pos[i * 3 + 1] = Math.sin(a) * o.r;
          o.pos[i * 3 + 2] = 0;
        }
        o.geo.attributes.position.needsUpdate = true;
      });
      {
        const s = reduced ? 1 : Math.min(1, dt * 5);
        holo.ex += (holo.alvo - holo.ex) * s;
        holo.rx += (holo.ax - holo.rx) * s;
        holo.ry += (holo.ay - holo.ry) * s;
        /* aberto, o núcleo vira de lado para as camadas aparecerem */
        rig.rotation.set(holo.rx + holo.ex * 0.34, holo.ry - holo.ex * 0.95, 0);
        PILHA.forEach((L) => (L.o.position.z = L.z0 + L.abre * holo.ex));
        wave.position.z = 0.2 + holo.ex * 0.8;
        wave2.position.z = 0.21 + holo.ex * 0.8;
      }
      shock.material.opacity = shock.material.userData.base;
      coreMat.uniforms.uT.value = t;
      coreMat.uniforms.uL.value = live;
      coreMat.uniforms.uOp.value = P.build;
      const cs = (1 + live * 0.14 + Math.sin(t * 1.6) * 0.015) * (0.6 + 0.4 * P.build);
      core.scale.setScalar(cs);
      occ.scale.setScalar(cs);
      glowIn.scale.setScalar(0.36 * cs * (1 + live * 0.6));
      glowOut.scale.setScalar(2.2 * (1 + live * 0.35));
      shell.rotation.y += dt * 0.06 * P.spin;
      shell.rotation.x += dt * 0.05 * P.spin;
      shell.scale.setScalar((1 + live * 0.08 + holo.ex * 0.35) * (0.5 + 0.5 * P.build));
      [wave, wave2].forEach((w, k) => {
        const a = w.geometry.attributes.position.array,
          amp = (P.voice * syl * 0.11 + P.listen * (0.025 + Math.abs(Math.sin(t * 3.1)) * 0.03)) * (k ? 0.6 : 1);
        for (let i = 0; i < WN; i++) {
          const th = (i / WN) * TAU,
            sym =
              Math.sin(th * 6 + t * (k ? -3 : 4)) * 0.5 +
              Math.sin(th * 11 - t * 7 + k) * 0.35 +
              Math.sin(th * 23 + t * 11) * 0.15;
          const r = 0.58 + (k ? 0.03 : 0) + amp * sym + 0.003 * Math.sin(th * 40 + t);
          a[i * 3] = Math.cos(th) * r;
          a[i * 3 + 1] = Math.sin(th) * r;
        }
        w.geometry.attributes.position.needsUpdate = true;
      });
      nebula.rotation.y += dt * 0.03 * (1 + P.spin * 0.25);
      nebula.rotation.x = Math.sin(t * 0.07) * 0.3;
      nebula.scale.setScalar(1 + live * 0.1 + P.voice * syl * 0.05);
      stars.rotation.y = Math.sin(t * 0.02) * 0.05;
      rig.scale.setScalar(1 + kick.v * 0.05);
      bloom.strength = gsap.isTweening(bloom) ? bloom.strength : 0.7 + live * 0.45 + breathe * 0.05;
      place();
      mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 2.2);
      mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 2.2);
      const k = zTarget / 9,
        drift = reduced ? 0 : 1;
      camera.position.x = (mouse.x * 0.8 + Math.sin(t * 0.13) * 0.3 * drift) * k;
      camera.position.y = (-mouse.y * 0.55 + Math.cos(t * 0.11) * 0.2 * drift) * k;
      camera.position.z += (zTarget - camera.position.z) * Math.min(1, dt * 3);
      camera.lookAt(0, 0, 0);
      UD.value = camera.position.length();
      composer.render();
      holo.ex > 0.02 || holo.vis ? rotulos() : 0;
      if (!window.JV3D.ok) {
        window.JV3D.ok = true;
        cv.style.display = 'block';
        const old = $('scene');
        if (old) old.style.display = 'none';
      }
    }

    /* erupções: de vez em quando uma labareda maior sai da estrela */
    function erupt() {
      if (!reduced && !document.hidden && P.build > 0.9) {
        coronaMat.uniforms.uEa.value = Math.random() * TAU - Math.PI;
        gsap
          .timeline()
          .to(coronaMat.uniforms.uE, { value: 0.55 + Math.random() * 0.35, duration: 1.4, ease: 'power2.out' })
          .to(coronaMat.uniforms.uE, { value: 0, duration: 3.2, ease: 'power2.inOut' });
      }
      setTimeout(erupt, 30000 + Math.random() * 30000);
    }
    setTimeout(erupt, 15000);

    window.JV3D = { ok: false, pulse, boot: bootSeq, holo };
    size();
    place();
    camera.position.z = zTarget;
    requestAnimationFrame(frame);
    if (window.JVbootDone || !$('boot')) bootSeq();
  }
})().catch((e) => console.warn('Núcleo 3D indisponível; o anel em WebGL continua.', e));
