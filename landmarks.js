import * as T from './vendor/build/three.module.min.js';

// City coordinates are independent of the Azure deployment markers.
const cities = [
  ['brazilsouth','Rio de Janeiro','Cristo Redentor',-22.952,-43.21,'christ'],
  ['brazilsouth','São Paulo','Ponte Estaiada',-23.61,-46.7,'cables'],
  ['canadacentral','Toronto','CN Tower',43.64,-79.39,'cn'],
  ['canadaeast','Québec','Château Frontenac',46.81,-71.2,'chateau'],
  ['westus','San Francisco','Golden Gate Bridge',37.82,-122.48,'golden'],
  ['westus2','Seattle','Space Needle',47.62,-122.35,'needle'],
  ['westus3','Phoenix','Camelback Mountain',33.51,-111.96,'desert'],
  ['northcentralus','Chicago','Willis Tower',41.88,-87.64,'willis'],
  ['centralus','Des Moines','Iowa State Capitol',41.59,-93.6,'capitol'],
  ['eastus','Richmond','Main Street Station',37.53,-77.43,'station'],
  ['eastus2','Virginia Beach','Cape Henry Lighthouse',36.93,-76.01,'lighthouse'],
  ['southcentralus','San Antonio','The Alamo',29.43,-98.49,'alamo'],
  ['westcentralus','Cheyenne','Cheyenne Depot',41.13,-104.81,'train'],
  ['francecentral','Paris','Tour Eiffel',48.86,2.29,'eiffel'],
  ['uksouth','London','Elizabeth Tower · Big Ben',51.5,-.12,'bigben'],
  ['italynorth','Milan','Duomo di Milano',45.46,9.19,'duomo'],
  ['spaincentral','Madrid','Puerta de Alcalá',40.42,-3.69,'gate'],
  ['westeurope','Amsterdam','Grachtenhuizen',52.37,4.89,'canal'],
  ['germanywestcentral','Frankfurt','Commerzbank Tower',50.11,8.67,'frankfurt'],
  ['northeurope','Dublin','Samuel Beckett Bridge',53.35,-6.24,'harp'],
  ['norwayeast','Oslo','Operahuset',59.91,10.75,'opera'],
  ['polandcentral','Warsaw','Palace of Culture and Science',52.23,21.01,'palace'],
  ['swedencentral','Stockholm','Stadshuset',59.33,18.05,'hall'],
  ['swedencentral','Gävle','Gävlebocken',60.67,17.14,'goat'],
  ['switzerlandnorth','Zürich','Grossmünster',47.37,8.54,'twin'],
  ['switzerlandwest','Geneva','Jet d’Eau',46.21,6.15,'fountain'],
  ['ukwest','Cardiff','Wales Millennium Centre',51.46,-3.16,'cardiff'],
  ['australiaeast','Sydney','Sydney Opera House',-33.86,151.22,'sails'],
  ['japaneast','Tokyo','Tokyo Tower',35.66,139.75,'tokyo'],
  ['japanwest','Osaka','Osaka Castle',34.69,135.53,'castle'],
  ['koreacentral','Seoul','N Seoul Tower',37.55,126.99,'seoul'],
  ['southeastasia','Singapore','Marina Bay Sands',1.28,103.86,'marina'],
  ['southindia','Chennai','Chennai Central',13.08,80.28,'chennai'],
  ['southafricanorth','Johannesburg','Hillbrow Tower',-26.19,28.05,'hillbrow'],
  ['southafricanorth','Pretoria','Union Buildings',-25.74,28.21,'union'],
  ['uaenorth','Dubai','Burj Khalifa',25.2,55.27,'burj'],
  ['uaenorth','Abu Dhabi','Sheikh Zayed Grand Mosque',24.41,54.47,'mosque']
];

const ivory = 0xf9f1d9, gold = 0xffbb53, red = 0xe76145, copper = 0x53b6a0;
const glass = 0x89cced, slate = 0x38516d, brick = 0xb95442, stone = 0xd3af86;
const material = new T.MeshLambertMaterial({vertexColors:true,flatShading:true});

// Bake the small primitive parts into one colored mesh per landmark.
function miniature(kind, tone) {
  const vertices = [], colors = [];
  function part(geometry,color,x,y,z,tilt=0) {
    geometry.rotateZ(tilt).translate(x,y,z);
    const points = geometry.attributes.position;
    const tint = new T.Color(color);
    for (let i=0;i<geometry.index.count;i++) {
      const j = geometry.index.getX(i);
      vertices.push(points.getX(j),points.getY(j),points.getZ(j));
      colors.push(tint.r,tint.g,tint.b);
    }
    geometry.dispose();
  }
  const box = (x,y,w,h,d,c,z=0,a=0) => part(new T.BoxGeometry(w,h,d),c,x,y,z,a);
  const taper = (x,y,b,t,h,c,n=12,z=0) => part(new T.CylinderGeometry(t,b,h,n),c,x,y,z);
  const dome = (x,y,r,c,z=0) => part(new T.SphereGeometry(r,12,8),c,x,y,z);
  const beam = (x,y,u,v,w,c,z=0) =>
    box((x+u)/2,(y+v)/2,w,Math.hypot(u-x,v-y),w,c,z,Math.atan2(x-u,v-y));
  const sides = [-1,1];
  function clock(x,y,z) {
    dome(x,y,1.5,ivory,z);
    beam(x,y,x,y+1,.25,slate,z+1.5);
    beam(x,y,x+.8,y-.3,.25,slate,z+1.5);
  }
  function windows(x,y,count,z) {
    for(let i=0;i<count;i++) box(x+i*2,y,.85,2,.25,slate,z);
  }
  switch(kind) {
    case 'christ':
      taper(0,2,9,3,5,copper,7);
      box(0,5,5,2,4,slate);
      taper(0,11,2.9,1.5,11,ivory,8);
      for(const s of sides) {
        beam(0,15,9*s,16,1.7,ivory);
        beam(1*s,13,7*s,15.7,1.3,ivory);
        dome(9*s,16,.85,ivory);
      }
      dome(0,17.9,1.65,ivory);
      break;
    case 'cables':
    case 'harp':
    case 'golden':
      box(0,1,24,1,5,glass);
      box(0,5,25,1.3,3,kind==='golden'?red:ivory);
      for(const s of sides) {
        if(kind==='golden') {
          box(7*s,8,1.6,16,3,red);
          for(let i=0;i<=10;i++) {
            const h = x => x<=7 ? 8+x*x/8 : 14-(x-7)*1.7;
            beam(s*i,h(i),s*(i+1),h(i+1),.55,red,1.6);
            if(i%2) beam(s*i,5,s*i,h(i),.3,red,1.6);
          }
        } else if(kind==='cables') {
          beam(-s*3,1,s*3,18,1.2,ivory);
          for(let i=0;i<5;i++) beam(s*3,17-i*1.5,s*(11-i*2),5,.34,gold,1);
        }
      }
      if(kind==='harp') {
        beam(-7,1,-3,13,1.5,ivory);
        beam(-3,13,3,18,1.25,ivory);
        for(let i=0;i<7;i++) beam(3-i,18-i*.85,11-2*i,5,.35,ivory);
      }
      break;
    case 'cn': case 'needle': case 'hillbrow': case 'seoul': {
      const base = kind==='seoul' ? 5 : 0;
      if(base) taper(0,2,8,2,6,copper,7);
      taper(0,7+base/2,1.9,.75,14-base,ivory);
      if(kind==='needle') for(const s of sides) {
        beam(4*s,0,s,9,.8,ivory);
        beam(s,9,s*4,14,.8,ivory);
      }
      const r = {cn:3.6,needle:6,hillbrow:3,seoul:2.7}[kind];
      taper(0,14,1.5,r,2,ivory);
      taper(0,15.5,r,r,1.4,kind==='seoul'?red:slate);
      taper(0,16.7,r+.4,1,1.4,kind==='needle'?gold:ivory);
      if(kind==='hillbrow') taper(0,12,3,3,1,slate);
      taper(0,20,.6,.17,6,red);
      break;
    }
    case 'eiffel': case 'tokyo': {
      const c = kind==='tokyo'?red:gold;
      for(const s of sides) {
        beam(7*s,0,2*s,10,1.6,c);
        beam(2*s,10,.4*s,19,1.3,c);
        beam(s*5,3,-s*2,10,.55,c);
        beam(s*2,10,-s,15,.55,c);
      }
      for(const y of [5,10,17]) box(0,y,11-y*.44,1.25,3,kind==='tokyo'?ivory:c);
      taper(0,20,.6,.1,5,c);
      break;
    }
    case 'willis': case 'frankfurt': case 'burj': case 'palace':
      for(let i=-2;i<=2;i++) {
        const h = [7,13,21,16,9][i+2];
        const x = i*(kind==='burj'?1.6:2.8);
        const c = kind==='willis'?slate:kind==='palace'?stone:glass;
        box(x,h/2,kind==='burj'?2:3,h,4,c);
        for(let y=2;y<h;y+=3) box(x,y,2,.4,.3,ivory,2);
      }
      if(kind==='palace') taper(0,22,2.6,0,5,copper,4);
      if(kind==='frankfurt') box(0,18,3,2,4.3,gold);
      for(const x of kind==='willis'?[-1,1]:[0]) beam(x,20,x,26,.5,ivory);
      break;
    case 'lighthouse':
      for(let i=0;i<6;i++) taper(0,i*2.6+1.3,4-i*.4,3.6-i*.4,2.6,i%2?ivory:slate,8);
      taper(0,16,3,3,1,slate);
      dome(0,17.5,1.8,gold);
      taper(0,19,2.5,0,2,slate);
      break;
    case 'desert':
      taper(-3,4,9,3,8,brick,6);
      taper(4,3,7,3,6,stone,6);
      box(4,8,2,16,2,copper,5);
      for(const s of sides) {
        box(4+s*2,8+s,5,1.6,1.6,copper,5);
        box(4+s*4,10+s,1.6,5,1.6,copper,5);
      }
      break;
    case 'bigben': case 'station': case 'train': case 'chennai': case 'hall': {
      const c = kind==='bigben'?stone:brick;
      if(kind!=='bigben') {
        box(0,3.5,20,7,5,c);
        windows(-9,4,10,2.5);
        box(0,7,21,1,6,ivory);
      }
      const x = kind==='hall'?6:kind==='train'?-5:0;
      box(x,8,5,16,6,c);
      box(x,12,5.5,.7,6.3,gold);
      if(kind==='bigben') {
        for(const s of sides) box(x+s*2,6,.45,12,.5,gold,3);
        box(x,14,4.6,4,.4,slate,3);
        box(x,16,5.6,.55,6.3,gold);
      }
      if(kind!=='hall') clock(x,14,3.35);
      taper(x,18.5,4,0,6,kind==='bigben'?slate:copper,4);
      if(kind==='hall') for(const s of [-1,0,1]) dome(x+1.4*s,21.5,.65,gold);
      if(kind==='train') {
        box(4,3,10,3,3,slate,5);
        box(1,5,4,4,3,slate,5);
        taper(7,5,1,1.5,3,slate,8,5);
        for(const i of [1,4,7]) dome(i,1,1.25,gold,6);
      }
      break;
    }
    case 'chateau': case 'duomo': case 'twin': case 'mosque': case 'capitol': case 'union':
      box(0,3,20,6,7,kind==='chateau'?brick:ivory);
      windows(-9,3,10,3.5);
      if(kind==='union') for(let i=0;i<3;i++) box(0,i,24-i*2,1,13-i*2,copper);
      if(kind==='mosque'||kind==='capitol') {
        dome(0,7,5,kind==='capitol'?gold:ivory);
        taper(0,13,.7,0,3,gold);
        for(const s of sides) dome(s*6,6,2.5,ivory);
      }
      if(kind==='chateau') {
        box(0,9,10,9,6,brick);
        taper(0,16,7,2,6,copper,4);
        windows(-4,11,5,3);
      }
      for(const s of sides) {
        const x = s*(kind==='twin'?5:9);
        const h = {twin:15,mosque:16,chateau:11,union:10,capitol:7,duomo:9}[kind];
        const w = kind==='mosque'?1.4:4;
        box(x,h/2,w,h,w,kind==='chateau'?brick:stone,2);
        taper(x,h+2,w*.68,0,5,kind==='mosque'||kind==='duomo'?ivory:copper,8,2);
        if(kind==='twin') box(x,12,1.5,3,1,slate,4);
      }
      if(kind==='duomo') for(let i=-3;i<=3;i++) {
        const h = 12-Math.abs(i)*1.5;
        box(i*2,h/2,1.9,h,5,ivory);
        taper(i*2,h+2,1.2,0,i===0?10:5,ivory,5);
      }
      break;
    case 'alamo': case 'gate':
      box(0,5,22,10,5,stone);
      for(const x of kind==='gate'?[-8,-4,0,4,8]:[0]) {
        box(x,3,3,6,1,slate,2.6);
        dome(x,6,1.5,slate,2.6);
      }
      if(kind==='alamo') {
        dome(0,9,4,stone);
        for(const s of sides) box(s*4,5,1,10,1,ivory,3);
      } else box(0,11,10,3,5,ivory);
      break;
    case 'canal':
      box(0,0,24,1,12,glass);
      for(const i of [-1,0,1]) {
        const h = 12+i*2;
        box(i*7,h/2,6.5,h,5,[brick,stone,slate][i+1]);
        taper(i*7,h+1,4.6,0,5,slate,4);
        for(let j=2;j<h;j+=4) windows(i*7-2,j,3,2.5);
      }
      for(let i=-5;i<5;i++) beam(i*2,4-i*i*.15,(i+1)*2,4-(i+1)**2*.15,1.6,ivory,6);
      break;
    case 'opera': case 'cardiff': case 'sails': case 'marina':
      box(0,1,24,2,8,stone);
      if(kind==='sails') {
        for(let i=0;i<3;i++) {
          const h=14-i*3;
          const sail = new T.SphereGeometry(1,16,10,0,Math.PI);
          sail.scale(4,h*.55,4);
          part(sail,ivory,i*6-6,h*.48,2,i===2?-.5:.5);
        }
      } else if(kind==='marina') {
        for(const x of [-8,0,8]) box(x,8,4.5,15,6,glass,0,-.08);
        box(0,16,25,2,7,ivory);
        box(0,17,23,1,6,copper);
      } else if(kind==='opera') {
        box(2,5,11,9,6,glass);
        beam(-12,2,6,11,2,ivory,4);
        beam(5,11,12,3,2,ivory,4);
      } else {
        box(0,5,22,9,7,slate);
        const roof = new T.SphereGeometry(1,16,10);
        roof.scale(12,6,5);
        part(roof,stone,0,9,0,-.18);
        for(let i=-4;i<=4;i++) box(i*2,9-i*.35,1,1.5,1,gold,5);
      }
      break;
    case 'castle':
      for(let i=0;i<4;i++) {
        box(0,2+i*4,16-i*3,4,10-i*2,ivory);
        taper(0,4+i*4,15-i*2.5,6-i,3,copper,4);
      }
      dome(0,18,1,gold);
      break;
    case 'goat':
      box(0,8,13,6,6,gold);
      for(const s of sides) {
        box(s*5,4,2,8,4,gold);
        box(s*3,8,1.5,6.3,6.3,red);
      }
      beam(4,9,7,16,4,gold);
      box(8,16,7,4,4,gold);
      beam(6,17,0,21,1.4,ivory);
      beam(0,21,-3,17,1.4,ivory);
      box(6,13,5,1.6,5,red);
      break;
    case 'fountain':
      taper(0,1,10,10,1,glass);
      for(let i=-2;i<=2;i++) {
        beam(0,1,i,18-Math.abs(i)*2,1,ivory);
        dome(i,20-Math.abs(i)*2,.75,glass);
      }
      break;
    default: throw Error(`Unknown landmark: ${kind}`);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  const size = geometry.boundingBox.getSize(new T.Vector3());
  geometry.center();
  const mesh = new T.Mesh(geometry,material);
  mesh.scale.setScalar(1/Math.max(size.x,size.y));
  const base = new T.Mesh(new T.CylinderGeometry(.48,.42,.06,24),new T.MeshLambertMaterial({color:tone}));
  base.position.y = -size.y/2-.5;
  base.scale.setScalar(Math.max(size.x,size.y)*.85);
  mesh.add(base);
  return mesh;
}

export function createLandmarks(scene, regions, areas, caption) {
  const sun = new T.DirectionalLight(0xfff5df,2.3);
  sun.position.set(-3,5,4);
  scene.add(sun,new T.HemisphereLight(0xe2f4ff,0x92aace,1.8));
  const sites = cities.map(([id,city,title,lat,lon,kind]) => {
    const region = regions.find(r => r.id === id);
    const tone = areas[region.area].tone;
    const mesh = miniature(kind,tone);
    mesh.name = city;
    const label = caption(city);
    label.renderOrder = 3;
    const point = new T.Vector3().setFromSphericalCoords(1,(90-lat)*Math.PI/180,lon*Math.PI/180);
    const line = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),
      new T.LineBasicMaterial({color:tone,transparent:true,opacity:.65}));
    line.frustumCulled = false;
    scene.add(mesh,label,line);
    return {region,city,title,kind,mesh,label,line,point,anchor:new T.Vector3(),unit:mesh.scale.x};
  });
  let time = 0;
  const placed = [];
  function layout(rotation,scale,zoom,width,height,pins,dt) {
    time += dt;
    const detail = zoom >= 1.3;
    const dense = pins.length > 5;
    const size = detail ? Math.min(dense?46:90,zoom*37,width*.17) : Math.min(36,width*.075);
    const countries = new Set();
    placed.length = 0;
    for(const site of sites) {
      const {mesh,label,line,region,anchor,point,unit,city,kind} = site;
      mesh.visible = label.visible = line.visible = false;
      if(!region.models.size || (!detail && countries.has(region.code))) continue;
      anchor.copy(point).applyEuler(rotation);
      if(anchor.z < .25) continue;
      const ax = anchor.x*scale, ay = anchor.y*scale;
      if(Math.abs(ax)>width/2 || Math.abs(ay)>height/2) continue;
      // Try short callouts first, leaving the actual deployment pins untouched.
      const w = detail ? Math.max(size*.6,city.length*3.5+4) : size*.58;
      const h = size*.63+(detail?11:0);
      const side = kind==='christ' ? 1 : kind==='cables' ? -1 : Math.sign(ax)||1;
      const offsets = detail
        ? [[side,1],[-side,1],[side,-1],[-side,-1],[0,1.65],[0,-1.65],[side*1.8,0],[-side*1.8,0],
           [side*2,1.7],[-side*2,1.7],[side*2,-1.7],[-side*2,-1.7]]
        : [[0,1],[side,.5],[-side,.5],[0,-1]];
      for(const [dx,dy] of offsets) {
        const x = ax+dx*(w+10), y = ay+dy*(h+12);
        if(Math.abs(x)+w>width/2-5 || Math.abs(y)+h>height/2-6 ||
            (x+w>width/2-60 && y+h>height/2-195) ||
            (x-w<155-width/2 && y+h>height/2-48) ||
            pins.some(p=>Math.abs(x-p.x)<w+11 && Math.abs(y-p.y)<h+11) ||
            placed.some(p=>Math.abs(x-p.x)<w+p.w && Math.abs(y-p.y)<h+p.h)) continue;
        Object.assign(site,{x,y,w,h});
        placed.push(site);
        countries.add(region.code);
        mesh.visible = line.visible = true;
        mesh.position.set(x/scale,(y+(detail?9:0))/scale,1.5);
        mesh.rotation.set(.23,.3+anchor.x*.35,0);
        mesh.scale.setScalar(size*unit/scale);
        if(kind==='fountain') mesh.scale.y *= 1+.065*Math.sin(time*2);
        const ends = line.geometry.attributes.position;
        ends.setXYZ(0,anchor.x,anchor.y,1.03);
        ends.setXYZ(1,x/scale,y/scale,1.04);
        ends.needsUpdate = true;
        label.visible = detail;
        label.position.set(x/scale,(y-size*.61)/scale,1.8);
        label.scale.set(150/scale,26/scale,1);
        break;
      }
    }
    return placed;
  }
  function at(x,y) {
    return placed.find(p=>Math.abs(p.x-x)<p.w && Math.abs(p.y-y)<p.h);
  }
  return {layout,at};
}
