import * as THREE from "../../assets/vendor/three-r160/three.module.js";

// Cached orthographic city: one batched mesh for all building roofs and walls.
// Coordinates match the 2D simulation (map x, minus map y, elevation).
export function createCityRenderer(canvas, onLost) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:"low-power"});
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x171e23);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xf3f0df, 0x525e65, 1.25));
  const sun = new THREE.DirectionalLight(0xffefd4, 1.4);
  sun.position.set(-500, 600, 1100); scene.add(sun);
  const camera = new THREE.OrthographicCamera(-500,500,500,-500,.1,8000);
  let city=null, ground=null, texture=null, key="";
  function clear() {
    if(city){scene.remove(city);city.geometry.dispose();city.material.dispose();city=null}
    if(ground){scene.remove(ground);ground.geometry.dispose();ground.material.dispose();ground=null}
    texture?.dispose();texture=null;
  }
  function load(map, source) {
    clear();key="";
    texture=new THREE.CanvasTexture(source);texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    ground=new THREE.Mesh(new THREE.PlaneGeometry(1000,1000),new THREE.MeshBasicMaterial({map:texture}));
    ground.position.set(500,-500,0);scene.add(ground);
    const positions=[],normals=[],colors=[];
    for(let i=0;i<map.buildings.length;i++){
      const polygon=map.buildings[i];
      if(polygon.length<3||polygon.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))continue;
      if(polygon.every(p=>p.x<0)||polygon.every(p=>p.x>1000)||polygon.every(p=>p.y<0)||polygon.every(p=>p.y>1000))continue;
      const shape=new THREE.Shape();
      polygon.forEach((p,j)=>j?shape.lineTo(p.x,-p.y):shape.moveTo(p.x,-p.y));
      shape.closePath();
      const geom=new THREE.ExtrudeGeometry(shape,{depth:map.heights[i]||5,bevelEnabled:false,curveSegments:1});
      const ps=geom.attributes.position, ns=geom.attributes.normal;
      const color=new THREE.Color(i%7===0?0xb2ad9a:i%3===0?0x9fa39b:0xb8b6a7);
      for(let k=0;k<ps.count;k++){
        positions.push(ps.getX(k),ps.getY(k),ps.getZ(k));
        normals.push(ns.getX(k),ns.getY(k),ns.getZ(k));
        colors.push(color.r,color.g,color.b);
      }
      geom.dispose();
    }
    if(positions.length){
      const geo=new THREE.BufferGeometry();
      geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
      geo.setAttribute("normal",new THREE.Float32BufferAttribute(normals,3));
      geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
      city=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));
      scene.add(city);
    }
  }
  function render(v, center) {
    const next=[v.width,v.height,v.k,v.x,v.y,v.yaw,v.pitch].join(":");
    if(next===key)return;
    key=next;
    renderer.setSize(v.width,v.height,false);
    const halfW=v.width/(2*v.k),halfH=v.height/(2*v.k);
    camera.left=-halfW;camera.right=halfW;camera.top=halfH;camera.bottom=-halfH;
    camera.updateProjectionMatrix();
    const c=Math.cos(v.yaw),s=Math.sin(v.yaw),f=Math.cos(v.pitch),p=Math.sin(v.pitch),distance=3000;
    camera.position.set(center.x-s*p*distance,-center.y-c*p*distance,f*distance);
    camera.up.set(s*f,c*f,p);
    camera.lookAt(center.x,-center.y,0);
    renderer.render(scene,camera);
  }
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();onLost()});
  return {load,render,dispose(){clear();renderer.dispose()}};
}
