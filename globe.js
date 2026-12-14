import * as T from './vendor/build/three.module.min.js';
import { countryName, t } from './i18n.js';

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

  let width, height, radius, lat = 18, lon = -32, zoom = 1, animation;
  function draw() {
    const scale = radius*zoom;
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
    positions.sort((a,b) => b.region.models.size-a.region.models.size);
    for (const {x,y,z,label,region} of positions) {
      const w = region.name.length*3.4+6;
      if (z < .24 || Math.abs(x)+w > width/2-8 || Math.abs(y-19) > height/2-42 ||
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
    radius = Math.min(width*.46,height*.445);
    renderer.setSize(width,height);
    draw();
  });
  resize.observe(container);
  resize.observe(legend);

  const spin = container.querySelector('#spin');
  let rotating, previous;
  function translate() {
    canvas.setAttribute('aria-label', t('globe'));
    spin.title = t(rotating ? 'pause' : 'resume');
    tip.hidden = true;
  }
  function rotate(now) {
    if (width && now-previous >= 1000/30) {
      lon += Math.min(now-previous,100)*.002;
      previous = now;
      draw();
    }
    animation = requestAnimationFrame(rotate);
  }
  function setRotation(enabled) {
    if (rotating === enabled) return;
    rotating = enabled;
    cancelAnimationFrame(animation);
    spin.setAttribute('aria-pressed',enabled);
    translate();
    spin.textContent = enabled ? 'Ⅱ' : '▶';
    if (enabled) {
      previous = performance.now();
      animation = requestAnimationFrame(rotate);
    }
  }
  function pause() { setRotation(false); }
  spin.onclick = () => setRotation(!rotating);
  reduced.addEventListener('change',pause);
  setRotation(!reduced.matches);

  function focus(a,b,k) {
    pause();
    cancelAnimationFrame(animation);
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
    }
    frame(start);
  }
  function changeZoom(factor) {
    pause();
    cancelAnimationFrame(animation);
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
    if (nearest) {
      if (click) return onRegion(nearest);
      tip.textContent = `${nearest.name} · ${nearest.models.size} ${t(nearest.models.size === 1 ? 'model' : 'models')}`;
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
    pause();
    cancelAnimationFrame(animation);
    if (e.isTrusted) canvas.setPointerCapture(e.pointerId);
    tip.hidden = true;
    drag = {x:e.clientX, y:e.clientY, lat, lon};
  };
  canvas.onpointermove = e => {
    if (!e.isPrimary) return;
    if (!drag) {
      hit(e,false);
      if (!tip.hidden) pause();
      return;
    }
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    if (Math.hypot(dx,dy)>4) drag.moved = true;
    if (!drag.moved) return;
    lon = drag.lon-dx*75/(radius*zoom);
    lat = clamp(drag.lat+dy*75/(radius*zoom),-90,90);
    draw();
  };
  canvas.onpointerup = e => {
    if (!e.isPrimary) return;
    if (drag && !drag.moved) hit(e,true);
    drag = null;
  };
  canvas.onpointercancel = () => { drag = null; };
  canvas.onpointerleave = () => { tip.hidden = true; };
  canvas.onwheel = e => {
    e.preventDefault();
    changeZoom(Math.exp(-e.deltaY*.001));
  };
  return {focus, pause, translate, zoom:changeZoom, update(countries,selection) {
    paint(countries,selection);
    if (width) draw();
  }};
}
