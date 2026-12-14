import * as T from './vendor/build/three.module.min.js';
import { countryName, t } from './i18n.js?v=pricing';
import { createLandmarks } from './landmarks.js';

const rad = Math.PI / 180;
const clamp = T.MathUtils.clamp;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const areas = {
  'Américas': {center:[18,-85], fill:'#175f68', tone:'#64ddca'},
  'Europa': {center:[50,10], fill:'#2c5286', tone:'#83bcff'},
  'Ásia-Pacífico': {center:[7,123], fill:'#564b81', tone:'#c1a6f9'},
  'África e Oriente Médio': {center:[1,40], fill:'#765536', tone:'#efbd82'}
};

function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d');
}

function sprite(ctx) {
  const map = new T.CanvasTexture(ctx.canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Sprite(new T.SpriteMaterial({map, depthTest: false, transparent: true}));
}

function spacecraft(kind) {
  const ctx = surface(256,256);
  ctx.translate(128,128);
  ctx.scale(2,2);
  const metal = ctx.createLinearGradient(0,-15,0,16);
  metal.addColorStop(0,'#f6fbff');
  metal.addColorStop(.48,'#bcd4e9');
  metal.addColorStop(1,'#506984');
  function shape(path, color) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(path));
  }
  function oval(x,y,w,h,color) {
    ctx.beginPath();
    ctx.ellipse(x,y,w,h,0,0,2*Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (kind === 'satellite') {
    ctx.fillStyle = metal;
    ctx.fillRect(-46,-3,92,6);
    for (const x of [-59,20]) {
      ctx.fillStyle = '#95c9f9';
      ctx.fillRect(x,-14,39,28);
      ctx.fillStyle = '#315b9b';
      for (let i=0; i<4; i++) {
        ctx.fillRect(x+2+i*9,-12,8,11);
        ctx.fillRect(x+2+i*9,1,8,11);
      }
    }
    shape('M-13 -17H13V17H-13Z','#dcaa65');
    shape('M-12 -11H12V11H-12Z M-3 15H3V26H-3Z',metal);
    shape('M-18 34Q0 10 18 34Q0 28 -18 34',metal);
    shape('M-2 28H2V40H-2Z','#8baac4');
    oval(0,40,4,4,'#76ffea');
  } else if (kind === 'rocket') {
    ctx.shadowColor = '#ff9952';
    ctx.shadowBlur = 16;
    shape('M-22 -8Q-42 -10 -61 0Q-42 10 -22 8','#ff9648');
    shape('M-22 -5L-48 0L-22 5','#fff4b9');
    ctx.shadowBlur = 0;
    shape('M-29 -10H-12V10H-29Z','#617b9b');
    shape('M5 0Q-7 -29 -32 -25L-20 0L-32 25Q-7 29 5 0','#ec7460');
    shape('M-21 -11Q20 -23 55 0Q20 23 -21 11Z',metal);
    shape('M31 -11Q46 -7 55 0Q46 7 31 11Z','#f3866e');
    oval(12,0,11,11,'#385678');
    oval(12,0,7,7,'#70dbed');
    oval(14,-3,3,2,'white');
  } else {
    ctx.shadowColor = '#66fbe2';
    ctx.shadowBlur = 18;
    oval(0,12,32,8,'#5fd9c5');
    ctx.shadowBlur = 0;
    oval(0,-6,27,27,'#529ca7');
    oval(0,-8,22,22,'#8ae6d6');
    oval(-7,-20,8,4,'#dcfff6');
    oval(0,5,53,13,'#7473ad');
    oval(0,0,53,12,metal);
    for (const x of [-36,-18,0,18,36]) oval(x,6-x*x*.004,4,3,'#e6daff');
  }
  const ship = sprite(ctx);
  ship.material.depthTest = true;
  ship.material.depthWrite = false;
  ship.renderOrder = 1;
  return ship;
}

function spaceTraffic(scene) {
  const satellite = spacecraft('satellite');
  const rocket = spacecraft('rocket');
  const ufo = spacecraft('ufo');
  scene.add(satellite,rocket,ufo);
  rocket.visible = ufo.visible = false;
  const random = T.MathUtils.randFloat;
  let angle = random(-.35,.35) + (Math.random() < .5 ? 0 : Math.PI);
  let visitor = Math.random() < .5 ? rocket : ufo;
  let elapsed = -random(3,8), duration = random(24,34);
  let direction = 1;
  return (dt, width, height, scale) => {
    const size = clamp(Math.min(width,height)*.095,32,55);
    const orbit = scale + size*.6;
    angle += dt*.085;
    // Depth testing lets the globe eclipse the craft without masking region labels.
    const x = Math.cos(angle)*orbit;
    const y = Math.sin(angle)*orbit*.88;
    satellite.position.set((x*.94-y*.34)/scale,(x*.34+y*.94)/scale,-.4);
    satellite.scale.setScalar(size/scale);
    satellite.material.rotation = angle+.42;
    elapsed += dt;
    if (elapsed >= duration) {
      visitor.visible = false;
      visitor = visitor === rocket ? ufo : rocket;
      elapsed = -random(6,16);
      duration = random(24,34);
      direction = Math.random() < .5 ? -1 : 1;
    }
    visitor.visible = elapsed >= 0;
    if (!visitor.visible) return;
    const progress = elapsed/duration;
    const distance = width+size*2;
    const flightX = (progress-.5)*distance*direction;
    const flightY = visitor === rocket ? height*(progress*.42-.45)
      : -height*.32 + Math.sin(elapsed*.85)*8;
    visitor.position.set(flightX/scale,flightY/scale,-.5);
    visitor.scale.setScalar(size/scale);
    visitor.material.rotation = visitor === rocket
      ? Math.atan2(height*.42,direction*distance) : Math.sin(elapsed*.7)*.13;
  };
}

function beacon(tone) {
  const ctx = surface(96, 96);
  const glow = ctx.createRadialGradient(48,48,0,48,48,48);
  glow.addColorStop(0, tone || 'transparent');
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0,0,96,96);
  ctx.strokeStyle = tone || '#7389a0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(48,48,22,0,2*Math.PI);
  ctx.stroke();
  ctx.fillStyle = tone ? '#fff' : '#75899e';
  ctx.beginPath();
  ctx.arc(48,48,10,0,2*Math.PI);
  ctx.fill();
  return sprite(ctx);
}

function caption(name) {
  const ctx = surface(300, 52);
  ctx.font = '600 23px Segoe UI, Arial';
  ctx.fillStyle = '#e0f6ff';
  ctx.shadowColor = '#020714';
  ctx.shadowBlur = 6;
  ctx.textAlign = 'center';
  ctx.fillText(name, 150, 34);
  return sprite(ctx);
}

export function createGlobe(container, world, regions, onRegion, onCountry) {
  const renderer = new T.WebGLRenderer({antialias: true, alpha: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement;
  container.append(canvas);
  const tip = container.querySelector('#tip');
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1,1,1,-1,.1,20);
  camera.position.z = 5;
  const stars = Array.from({length: 3500}, () =>
    new T.Vector3(Math.random()*12-6, Math.random()*8-4, -3));
  scene.add(new T.Points(new T.BufferGeometry().setFromPoints(stars),
    new T.PointsMaterial({size: 1.4, color: 0x739cc3, transparent: true, opacity: .48})));

  // Retain the same projected paths for texturing and geographic hit testing.
  const ctx = surface(4096,2048);
  const paths = world.map(([code, name, polygons]) => {
    const path = new Path2D();
    for (const polygon of polygons) for (const ring of polygon) {
      ring.forEach(([lon,lat], i) => {
        const x = (lon+180)*4096/360, y = (90-lat)*2048/180;
        if (i) path.lineTo(x,y);
        else path.moveTo(x,y);
      });
      path.closePath();
    }
    return {code,name,path};
  });
  const texture = new T.CanvasTexture(ctx.canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const earth = new T.Mesh(new T.SphereGeometry(1,160,96), new T.MeshBasicMaterial({map:texture}));
  scene.add(earth);
  const rim = new T.Mesh(earth.geometry, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `varying float facing;
      void main(){facing = (normalMatrix * normal).z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);}`,
    fragmentShader: `varying float facing;
      void main(){float f = 1. - clamp(facing,0.,1.);
        gl_FragColor = vec4(.18,.63,1.,.39*pow(f,3.) + .55*pow(f,18.));}`
  }));
  rim.scale.setScalar(1.0005);
  scene.add(rim);
  const halo = surface(1024,1024);
  const gradient = halo.createRadialGradient(512,512,400,512,512,512);
  gradient.addColorStop(0,'#399fff80');
  gradient.addColorStop(.12,'#318bdf40');
  gradient.addColorStop(1,'#1f70e000');
  halo.fillStyle = gradient;
  halo.fillRect(0,0,1024,1024);
  const atmosphere = sprite(halo);
  atmosphere.material.depthTest = true;
  atmosphere.position.z = -1.1;
  atmosphere.scale.setScalar(2.56);
  scene.add(atmosphere);

  const dot = surface(9,9);
  dot.fillStyle = '#9ed9ff88';
  dot.beginPath();
  dot.arc(4,4,1.7,0,Math.PI*2);
  dot.fill();
  const pattern = ctx.createPattern(dot.canvas, 'repeat');
  const palette = new Map(regions.map(r => [r.code, areas[r.area]]));
  let lastPaint;
  function paint(countries, selection) {
    const key = [...countries].join(',') + ':' + selection;
    if (key === lastPaint) return;
    lastPaint = key;
    ctx.fillStyle = '#091c32';
    ctx.fillRect(0,0,4096,2048);
    for (const {code,path} of paths) {
      const color = countries.has(code) && palette.get(code);
      ctx.fillStyle = color ? color.fill : '#213e57';
      ctx.fill(path,'evenodd');
      ctx.fillStyle = pattern;
      ctx.fill(path,'evenodd');
      ctx.strokeStyle = code === selection ? '#fff' : color ? color.tone : '#547795';
      ctx.lineWidth = code === selection ? 3 : 1.3;
      ctx.stroke(path);
    }
    ctx.beginPath();
    for (let i=0; i<24; i++) {
      const p = i*4096/24;
      ctx.moveTo(p,0); ctx.lineTo(p,2048);
      ctx.moveTo(0,p); ctx.lineTo(4096,p);
    }
    ctx.strokeStyle = '#6393bf50';
    ctx.lineWidth = 1;
    ctx.stroke();
    texture.needsUpdate = true;
  }

  const off = beacon();
  const lights = new Map(Object.entries(areas).map(([name,area]) => [name,beacon(area.tone).material]));
  const markers = regions.map(region => {
    const {lat,lon,name} = region;
    const point = new T.Vector3().setFromSphericalCoords(1, (90-lat)*rad, lon*rad);
    const pin = off.clone(), label = caption(name);
    label.renderOrder = 3;
    scene.add(pin,label);
    return {region, point, pin, label};
  });

  const traffic = spaceTraffic(scene);
  const landmarks = createLandmarks(scene,regions,areas,caption);
  let width, height, radius, lat = 18, lon = -32, zoom = 1, animation;
  function draw(dt = 0) {
    if (!width || height <= 0) return;
    const scale = radius*zoom;
    traffic(dt,width,height,scale);
    camera.left = -width/(2*scale);
    camera.right = -camera.left;
    camera.top = height/(2*scale);
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    // SphereGeometry places the prime meridian on +X; markers use +Z.
    earth.rotation.set(lat*rad,-(lon+90)*rad,0,'XYZ');
    const rotation = new T.Euler(lat*rad,-lon*rad,0,'XYZ');
    const labels = [];
    const positions = [];
    for (const {point,pin,label,region} of markers) {
      pin.position.copy(point).applyEuler(rotation);
      const {x,y,z} = pin.position;
      const active = region.models.size > 0;
      pin.visible = z > .02;
      pin.material = active ? lights.get(region.area) : off.material;
      pin.renderOrder = active ? 2 : 1;
      pin.scale.setScalar((active ? 31 : 15)/scale);
      label.visible = false;
      if (active && pin.visible) positions.push({x:x*scale,y:y*scale,z,label,region});
    }
    const sites = landmarks.layout(rotation,scale,zoom,width,height,positions,dt);
    positions.sort((a,b) => b.region.models.size-a.region.models.size);
    for (const {x,y,z,label,region} of positions) {
      const w = region.name.length*3.4+6;
      if (z < .24 || Math.abs(x)+w > width/2-8 || Math.abs(y-19) > height/2-42 ||
          sites.some(p => Math.abs(p.x-x)<w+p.w && Math.abs(p.y-y+19)<p.h+10) ||
          labels.some(p => Math.abs(p.x-x)<w+p.w && Math.abs(p.y-y)<23) ||
          positions.some(p => Math.abs(p.x-x)<w+6 && Math.abs(p.y-y+19)<16)) continue;
      labels.push({x,y,w});
      label.visible = true;
      label.position.set(x/scale,(y-19)/scale,1.1);
      label.scale.set(150/scale,26/scale,1);
    }
    renderer.render(scene,camera);
  }
  const legend = container.querySelector('.legend');
  const resize = new ResizeObserver(() => {
    width = container.clientWidth;
    height = container.clientHeight - legend.offsetHeight;
    if (!width || height <= 0) return;
    radius = Math.min(width*.405,height*.43);
    renderer.setSize(width,height);
    draw();
  });
  resize.observe(container);
  resize.observe(legend);

  const spin = container.querySelector('#spin');
  let rotating, previous, hover, lastHit = 0;
  function translate() {
    canvas.setAttribute('aria-label', t('globe'));
    spin.title = t(rotating ? 'pause' : 'resume');
    tip.hidden = true;
  }
  function rotate(now) {
    if (width && now-previous >= 1000/30) {
      const dt = Math.min(now-previous,100)/1000;
      lon += dt*2;
      previous = now;
      draw(dt);
      if (hover && now-lastHit >= 150) {
        hit(hover,false);
        lastHit = now;
      }
    }
    animation = requestAnimationFrame(rotate);
  }
  function resumeRotation() {
    cancelAnimationFrame(animation);
    if (!rotating) return;
    previous = performance.now();
    animation = requestAnimationFrame(rotate);
  }
  function setRotation(enabled) {
    if (rotating === enabled) return;
    rotating = enabled;
    spin.setAttribute('aria-pressed',enabled);
    translate();
    spin.textContent = enabled ? 'Ⅱ' : '▶';
    resumeRotation();
  }
  function pause() { setRotation(false); }
  spin.onclick = () => setRotation(!rotating);
  reduced.addEventListener('change',pause);
  setRotation(!reduced.matches);

  function focus(a,b,k) {
    cancelAnimationFrame(animation);
    hover = null;
    tip.hidden = true;
    const from = [lat,lon,zoom];
    const delta = T.MathUtils.euclideanModulo(b-lon+180,360)-180;
    const start = performance.now();
    function frame(now) {
      const t = reduced.matches ? 1 : T.MathUtils.smoothstep(now-start,0,680);
      lat = T.MathUtils.lerp(from[0],a,t);
      lon = from[1]+delta*t;
      zoom = T.MathUtils.lerp(from[2],k,t);
      draw();
      if (t<1) animation = requestAnimationFrame(frame);
      else resumeRotation();
    }
    frame(start);
  }
  function changeZoom(factor) {
    resumeRotation();
    zoom = clamp(zoom*factor,.7,5);
    draw();
  }
  const ray = new T.Raycaster();
  function hit(event, click) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    tip.hidden = true;
    let nearest, distance = 12;
    for (const {pin,region} of markers) {
      if (!pin.visible || !region.models.size) continue;
      const d = Math.hypot(x-width/2-pin.position.x*radius*zoom,y-height/2+pin.position.y*radius*zoom);
      if (d < distance) { nearest = region; distance = d; }
    }
    const site = landmarks.at(x-width/2,height/2-y);
    if (nearest) {
      if (click) return onRegion(nearest);
      tip.textContent = `${nearest.name} · ${nearest.models.size} ${t(nearest.models.size === 1 ? 'model' : 'models')}`;
    } else if (site) {
      if (click) return onRegion(site.region);
      tip.textContent = `${site.city} · ${site.title}`;
    } else {
      ray.setFromCamera({x:x*2/width-1,y:1-y*2/height},camera);
      const uv = ray.intersectObject(earth)[0]?.uv;
      if (!uv) return;
      const country = paths.find(p => ctx.isPointInPath(p.path,uv.x*4096,(1-uv.y)*2048,'evenodd'));
      if (!country) return;
      if (click) return onCountry(country.code,country.name,uv.y*180-90,uv.x*360-180);
      tip.textContent = countryName(country.code,country.name);
    }
    tip.hidden = false;
    tip.style.left = `${Math.max(0,Math.min(width-tip.offsetWidth-6,x+14))}px`;
    tip.style.top = `${Math.max(0,y-42)}px`;
  }
  let drag;
  canvas.onpointerdown = e => {
    if (!e.isPrimary) return;
    hover = null;
    resumeRotation();
    if (e.isTrusted) canvas.setPointerCapture(e.pointerId);
    tip.hidden = true;
    drag = {x:e.clientX, lastX:e.clientX, y:e.clientY, lat};
  };
  canvas.onpointermove = e => {
    if (!e.isPrimary) return;
    if (!drag) {
      hover = e;
      hit(e,false);
      return;
    }
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    if (Math.hypot(dx,dy)>4) drag.moved = true;
    if (!drag.moved) return;
    lon -= (e.clientX-drag.lastX)*75/(radius*zoom);
    drag.lastX = e.clientX;
    lat = clamp(drag.lat+dy*75/(radius*zoom),-90,90);
    draw();
  };
  canvas.onpointerup = e => {
    if (!e.isPrimary) return;
    if (drag && !drag.moved) hit(e,true);
    drag = null;
  };
  canvas.onpointercancel = () => { drag = null; };
  canvas.onpointerleave = () => { hover = null; tip.hidden = true; };
  canvas.onwheel = e => {
    e.preventDefault();
    changeZoom(Math.exp(-e.deltaY*.001));
  };
  return {focus, pause, translate, zoom:changeZoom, update(countries,selection) {
    paint(countries,selection);
    if (width) draw();
  }};
}
