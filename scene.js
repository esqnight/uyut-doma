import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const surface = document.querySelector('.scene');
const canvas = surface.querySelector('canvas');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function studio() {
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true});
  renderer.setClearColor(0x0b0a09,0);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.4));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30,1,.05,45);
  const pmrem = new T.PMREMGenerator(renderer), room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room,.045).texture;
  pmrem.dispose();
  room.dispose();
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene,camera));
  composer.addPass(new UnrealBloomPass(new T.Vector2(1,1),.22,.54,1.55));
  composer.addPass(new OutputPass());

  function texture(w,h,draw) {
    const layer = document.createElement('canvas');
    layer.width = w;
    layer.height = h;
    draw(layer.getContext('2d'),w,h);
    const map = new T.CanvasTexture(layer);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = Math.min(8,renderer.capabilities.getMaxAnisotropy());
    return map;
  }
  let seed = 4251;
  const random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const grain = texture(256,512,(ctx,w,h)=>{
    ctx.fillStyle = '#855a3b';
    ctx.fillRect(0,0,w,h);
    for (let i=0;i<2200;i++) {
      const x = random()*w, sway = random()*5, phase = random()*7;
      ctx.beginPath();
      for(let y=0;y<=h;y+=8) ctx.lineTo(x+Math.sin(y/87+phase)*sway+Math.sin(y/24+phase)*.7,y);
      ctx.strokeStyle = random()<.59 ? 'rgba(37,13,6,.16)' : 'rgba(241,185,121,.14)';
      ctx.lineWidth = .2+random()*1.5;
      ctx.stroke();
    }
  });
  const shadowTex = texture(160,96,(ctx,w,h)=>{
    const grad = ctx.createRadialGradient(w/2,h/2,3,w/2,h/2,h*.49);
    for(const [stop,alpha] of [[0,.94],[.42,.71],[.66,.33],[1,0]]) grad.addColorStop(stop,'rgba(0,0,0,'+alpha+')');
    ctx.fillStyle = grad;
    ctx.fillRect(0,0,w,h);
  });
  const glowTex = texture(100,100,(ctx,w,h)=>{
    const grad=ctx.createRadialGradient(50,50,1,50,50,50);
    grad.addColorStop(0,'rgba(225,146,73,.29)');
    grad.addColorStop(.55,'rgba(168,106,52,.11)');
    grad.addColorStop(1,'rgba(125,70,25,0)');
    ctx.fillStyle=grad;
    ctx.fillRect(0,0,w,h);
  });
  const std = (color,roughness,metalness=0) => new T.MeshStandardMaterial({color,roughness,metalness});
  const wood = new T.MeshStandardMaterial({color:0xd8cdc2,map:grain,roughness:.58,bumpMap:grain,bumpScale:.004});
  const smokedWood = new T.MeshStandardMaterial({color:0xae8a70,map:grain,roughness:.53});
  const metal = std(0x201c1a,.35,.72), brass = std(0x9a7550,.32,.68);
  const graphite = std(0x48423d,.85), cream = std(0xc4b7a3,.73), pale = std(0x94816d,.96), cloth = std(0x635e54,1);
  const groove = std(0x2a2520,.93);
  const glass = new T.MeshPhysicalMaterial({color:0x938679,metalness:.45,roughness:.13,clearcoat:1,transparent:true,opacity:.18,depthWrite:false});
  const led = new T.MeshStandardMaterial({color:0xf8b66b,emissive:0xffa74d,emissiveIntensity:2.3});
  const box = new T.BoxGeometry(), soft = new RoundedBoxGeometry(1,1,1,2,.027);
  const model = new T.Group();
  model.position.x = .65;
  scene.add(model);
  function mesh(parent,material,geometry=box) {
    const part = new T.Mesh(geometry,material);
    if(material===glass) part.renderOrder=3;
    parent.add(part);
    return part;
  }
  function set(part,w,h,d,x,y,z) {
    part.visible = w>.002&&h>.002&&d>.002;
    if (!part.visible) return;
    part.scale.set(w,h,d);
    part.position.set(x,y,z);
  }
  const stack = [cloth,pale,cream];
  const clothShape = new T.Shape();
  clothShape.moveTo(-.14,-.45);
  for(const [x,y] of [[-.15,-.2],[-.20,-.23],[-.24,-.15],[-.19,.01],[-.06,.07],[.06,.07],[.19,.01],[.24,-.15],[.20,-.23],[.15,-.2],[.14,-.45],[-.14,-.45]]) clothShape.lineTo(x,y);
  const shirt = new T.ExtrudeGeometry(clothShape,{steps:1,depth:.043,bevelEnabled:true,bevelThickness:.013,bevelSize:.02,bevelSegments:2});
  const hanger = new T.Group();
  const route = new T.CurvePath();
  const points = [[-.17,0,0],[0,.071,0],[.17,0,0],[-.17,0,0],[0,.071,0],[0,.11,0],[.022,.126,0]];
  for(let i=1;i<points.length;i++) route.add(new T.LineCurve3(new T.Vector3(...points[i-1]),new T.Vector3(...points[i])));
  const hangerGeo = new T.TubeGeometry(route,40,.005,6,false);
  const garments = stack.map(mat=>{
    const piece = hanger.clone();
    mesh(piece,brass,hangerGeo);
    const body=mesh(piece,mat,shirt);
    body.position.y=-.027;
    piece.rotation.y=Math.PI*.38;
    return piece;
  });

  const shadow = new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:.86}));
  shadow.rotation.x = -Math.PI/2;
  model.add(shadow);
  const glint = new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false,opacity:.7}));
  glint.rotation.x = -Math.PI/2;
  model.add(glint);
  glint.position.set(0,-.085,.06);
  shadow.position.set(0,-.078,.12);
  function light(color,intensity,x,y,z) {
    const lamp = new T.DirectionalLight(color,intensity);
    lamp.position.set(x,y,z);
    scene.add(lamp);
  }
  light(0xffdfbc,2.02,-3,5,4);
  light(0xe5ebfa,1.65,4,4,-3);
  scene.add(new T.HemisphereLight(0xe7c6a0,0x352a21,.86));
  const amber = new T.PointLight(0xffb165,.95,4,2);
  amber.position.set(.39,1.44,.13);
  scene.add(amber);

  function module(index,kind,parent) {
    const root = new T.Group();
    parent.add(root);
    const parts = [];
    function part(material,shape,geo) {
      const element = mesh(root,material,geo);
      parts.push({element,shape});
    }
    const work = kind === 2;
    if (work) {
      part(smokedWood,w=>[w,.038,.32,0,1.93,-.09],soft);
      part(wood,w=>[w,.30,.308,0,1.76,-.094],soft);
      part(index%2?cream:graphite,w=>[w-.021,.283,.034,0,1.76,.067],soft);
      part(led,w=>[w-.06,.008,.012,0,1.604,.048]);
      for(let i=0;i<10;i++)part(wood,w=>[.021,.87,.038,(i-4.5)*w*.095,1.19,-.234]);
      if(index===0 || index===3 || index===6) {
        part(smokedWood,w=>[w-.07,.58,.49,0,.37,-.018],soft);
        for(let i=0;i<3;i++) {
          part(graphite,w=>[w-.095,.17,.023,0,.19+i*.193,.235],soft);
          part(metal,w=>[w*.31,.011,.022,0,.246+i*.193,.253],soft);
        }
      } else {
        part(metal,w=>[w*.56,.37,.032,0,1.05,.01],soft);
        part(metal,w=>[.018,.12,.035,0,.818,.006]);
        part(metal,w=>[w*.23,.012,.15,0,.788,.012],soft);
      }
    } else {
      const closed = kind===0 ? index%3===1 : index%3!==1;
      const display = kind===0 && !closed;
      const facade = kind===0 ? smokedWood : index%3===2 ? cream : graphite;
      part(wood,w=>[.028,2.25,.58,-w/2,1.125,0]);
      part(wood,w=>[w,.034,.59,0,2.234,0],soft);
      part(smokedWood,w=>[w,.035,.55,0,.07,0],soft);
      part(smokedWood,w=>[w,.054,.02,0,.032,.247]);
      part(smokedWood,w=>[w,2.16,.023,0,1.15,-.273]);
      if(closed) {
        part(facade,w=>[w-.024,2.116,.037,0,1.151,.288],soft);
        part(metal,w=>[.012,.42,.022,w*.414,1.10,.319],soft);
        if(kind===1)for(let i=0;i<8;i++)part(groove,w=>[.0035,1.94,.0022,(i-3.5)*w*.057,1.15,.3075]);
      } else {
        const hanging = display && index%3===0;
        for(const y of (hanging ? [.36,1.86] : [.38,.81,1.24,1.72])) {
          part(wood,w=>[w-.022,.028,.511,0,y,-.006],soft);
        }
        if(hanging) {
          part(brass,w=>[w-.055,.013,.013,0,1.72,.045],soft);
          for(let i=0;i<3;i++){
            const piece=garments[i].clone();root.add(piece);
            parts.push({element:piece,direct:w=>{piece.visible=w>(i+1)*.15;piece.position.set((i-1)*w*.23,1.59,.045);piece.scale.setScalar(Math.min(1,w/.52))}});
          }
        }
        if(kind===1)for(const y of [.16,.30]){
          part(cream,w=>[w-.055,.12,.48,0,y,.01],soft);
          part(metal,w=>[w*.30,.009,.017,0,y+.026,.255],soft);
        }
        for(let i=0;i<3;i++)part(stack[i],w=>[w*.54,.041,.25,-w*.09,(hanging?.397:.842)+i*.041,.026],soft);
        for(const side of [-1,1])part(led,w=>[.008,1.98,.009,side*(w/2-.036),1.14,.226]);
        if(display) {
          part(glass,w=>[w-.045,2.09,.009,0,1.146,.309]);
          for(const side of [-1,1]) {
            part(metal,w=>[.015,2.13,.023,side*(w/2-.016),1.146,.308]);
            part(metal,w=>[w-.024,.016,.022,0,1.146+side*1.06,.308]);
          }
          part(brass,w=>[.011,.27,.019,w*.39,1.05,.329],soft);
        }
      }
    }
    return {root,parts,index};
  }

  const views = [
    {height:2.25,title:'Гардеробная'},
    {height:2.25,title:'Шкаф'},
    {height:1.97,title:'Рабочая зона'}
  ].map((data,kind)=>{
    const root=new T.Group();model.add(root);
    const bays=Array.from({length:7},(_,index)=>module(index,kind,root));
    const end=mesh(root,wood);
    const top=kind===2?mesh(root,wood,soft):null;
    return {...data,root,bays,end,top};
  });
  const motion = {width:1.2, mix:1, panX:0, panY:0};
  let current = 0, pending = 0, dirty = true, visible = true, pointerX = 0,pointerY = 0,last = 0, fit = 5;
  function arrange() {
    const w=motion.width, view=views[current];
    views.forEach((item,i)=>item.root.visible=i===current);
    for(const bay of view.bays) {
      const left=bay.index*.6, width=Math.min(.6,Math.max(0,w-left));
      bay.root.visible=width>.009;
      if(!bay.root.visible) continue;
      bay.root.position.x=left+width/2-w/2;
      const cascade = Math.pow(motion.mix,1+bay.index*.2);
      bay.root.scale.set(1,Math.max(.004,cascade),1);
      bay.root.position.y=(1-cascade)*.075;
      for(const part of bay.parts) {
        if(part.direct) part.direct(width);
        else set(part.element,...part.shape(width));
      }
    }
    set(view.end,.028,current===2?.32:view.height,.56,w/2,current===2?1.755:view.height/2,0);
    view.end.scale.y*=Math.max(.004,motion.mix);
    if(view.top)set(view.top,w+.05,.062*motion.mix,.65,0,.75*motion.mix,.045);
    shadow.scale.set((w+.6)*1.58,1.57,1);
    glint.scale.set(w+1.15,1.72,1);
    fit=Math.max((view.height+.32)/.47,(w+.69)/(.49*camera.aspect));
    dirty=true;
  }
  function update({category,width}) {
    const target = category === 3 ? 2 : category;
    const gs = window.gsap;
    if (!gs||reduce) {
      current=target;pending=target;motion.width=width/1000;motion.mix=1;arrange();return;
    }
    if(Math.abs(motion.width-width/1000)>.0001) gs.to(motion,{width:width/1000,duration:.2,ease:'power2.out',overwrite:'auto',onUpdate:arrange});
    if(target===pending) return;
    pending=target;
    gs.killTweensOf(motion,'mix');
    if(target===current) {
      gs.to(motion,{mix:1,duration:.42,ease:'power2.out',onUpdate:arrange});
      return;
    }
    gs.to(motion,{mix:.005,duration:.19,ease:'power2.in',onUpdate:arrange,onComplete:()=>{
      current=pending;
      arrange();
      gs.to(motion,{mix:1,duration:.56,ease:'power3.out',onUpdate:arrange});
    }});
  }
  function resize() {
    const {clientWidth:w,clientHeight:h}=surface;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    composer.setSize(w,h);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    arrange();
  }
  resize();
  new ResizeObserver(resize).observe(surface);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)dirty=true;}).observe(surface);
  surface.addEventListener('pointermove',event=>{
    if(reduce||event.pointerType!=='mouse')return;
    const rect=surface.getBoundingClientRect();
    pointerX=(event.clientX-rect.left)/rect.width-.5;
    pointerY=(event.clientY-rect.top)/rect.height-.5;
    dirty=true;
  });
  surface.addEventListener('pointerleave',()=>{pointerX=0;pointerY=0;dirty=true;});
  document.addEventListener('furniturechange',event=>update(event.detail));
  update(window.furnitureSelection());
  renderer.setAnimationLoop(time=>{
    if(!visible||document.hidden||!dirty||time-last<32)return;
    last=time;
    motion.panX+=(pointerX-motion.panX)*.10;
    motion.panY+=(pointerY-motion.panY)*.10;
    dirty=Math.abs(pointerX-motion.panX)+Math.abs(pointerY-motion.panY)>.002;
    const aim=views[current].height*.49, angle=.39+motion.panX*.21;
    camera.position.set(.65+Math.sin(angle)*fit,aim+fit*(.12-motion.panY*.085),Math.cos(angle)*fit);
    camera.lookAt(.65,aim,0);
    composer.render();
    surface.classList.add('live');
    surface.dataset.view=String(current);
    surface.dataset.width=String(Math.round(motion.width*1000));
  });
  canvas.addEventListener('webglcontextlost',()=>{
    renderer.setAnimationLoop(null);
    surface.classList.remove('live');
  });
}
try { studio(); } catch(error) { console.warn('Студийный рендер недоступен:',error.message); }

