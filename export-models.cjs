/* Original scene mesh to standard GLB export, using the SAME source mesh library
 * as the browser runtime. No external downloads and no proprietary assets. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..'),box={console,Math,Array,Float32Array,Uint32Array,Map,Set,JSON};box.window=box;vm.createContext(box);
for(const f of ['data.js','content.js','engine.js','art.js','../assets/forge/cast.js','forge.js','premium-art.js'])vm.runInContext(fs.readFileSync(path.join(root,'src',f),'utf8'),box,{filename:f});
const {Art,KD:D,K3}=box,dir=path.join(root,'assets/models');fs.mkdirSync(dir,{recursive:true});
function exportMesh(name,m){
 const p=[],n=[],c=[],idx=[],map=new Map(),mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity],v=m.data;
 for(let i=0;i<v.length;i+=9){
  const x=v.slice(i,i+9),key=x.map(a=>Math.round(a*100000)).join(',');let j=map.get(key);
  if(j===undefined){j=p.length/3;map.set(key,j);for(let k=0;k<3;k++){p.push(x[k]);n.push(x[k+3]);c.push(Math.round(Math.max(0,Math.min(1,x[k+6]))*255));mn[k]=Math.min(mn[k],x[k]);mx[k]=Math.max(mx[k],x[k]);}}
  idx.push(j);
 }
 const buffers=[],views=[];let offset=0;
 function append(b,target){let start=offset;buffers.push(b);offset+=b.length;let pad=(4-offset%4)%4;if(pad){buffers.push(Buffer.alloc(pad));offset+=pad}views.push({buffer:0,byteOffset:start,byteLength:b.length,target});return views.length-1}
 function fl(a){return Buffer.from(new Float32Array(a).buffer)}
 const pv=append(fl(p),34962),nv=append(fl(n),34962),cv=append(Buffer.from(c),34962),iv=append(Buffer.from(new Uint32Array(idx).buffer),34963);
 const bin=Buffer.concat(buffers);
 const gltf={asset:{version:'2.0',generator:'The Faded Crown original procedural mesh exporter'},scene:0,scenes:[{nodes:[0]}],nodes:[{name,mesh:0}],meshes:[{name,primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},indices:3,material:0}]}],materials:[{name:'Faded Crown vertex-painted material',doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:.06,roughnessFactor:.86}}],buffers:[{byteLength:bin.length}],bufferViews:views,accessors:[{bufferView:pv,componentType:5126,count:p.length/3,type:'VEC3',min:mn,max:mx},{bufferView:nv,componentType:5126,count:n.length/3,type:'VEC3'},{bufferView:cv,componentType:5121,count:c.length/3,type:'VEC3',normalized:true},{bufferView:iv,componentType:5125,count:idx.length,type:'SCALAR',min:[0],max:[p.length/3-1]}]};
 // GLTF COLOR_0 VEC3 normalized unsigned bytes has a 3-byte vertex element
 // which must align to four bytes in a vertex buffer. Use FLOAT colors instead.
 const cf=fl(c.map(v=>v/255)); // replace color view by full float buffer; build fresh views
 let arrays=[fl(p),fl(n),cf,Buffer.from(new Uint32Array(idx).buffer)],off=0;gltf.bufferViews=arrays.map((b,i)=>{let q={buffer:0,byteOffset:off,byteLength:b.length,target:i===3?34963:34962};off+=b.length;return q});let bytes=Buffer.concat(arrays);gltf.buffers[0].byteLength=bytes.length;gltf.accessors[2].componentType=5126;delete gltf.accessors[2].normalized;
 let json=Buffer.from(JSON.stringify(gltf)),jp=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,0x20)]),header=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(12+8+jp.length+8+bytes.length,8);jh.writeUInt32LE(jp.length,0);jh.writeUInt32LE(0x4e4f534a,4);bh.writeUInt32LE(bytes.length,0);bh.writeUInt32LE(0x004e4942,4);fs.writeFileSync(path.join(dir,name+'.glb'),Buffer.concat([header,jh,jp,bh,bytes]));console.log(name,'triangles',idx.length/3,'unique vertices',p.length/3);
 return {name,triangles:idx.length/3,vertices:p.length/3,bytes:fs.statSync(path.join(dir,name+'.glb')).size};
}
const manifest=[];
for(let [k,d] of Object.entries(D.buildings)){
 let levels=Art.premiumCore.includes(k)?Array.from({length:d.max},(_,i)=>i+1):[1];for(let level of levels){const m=new K3.Mesh();Art.building(m,{type:k,x:-d.foot/2,z:-d.foot/2,rot:0,level},{});manifest.push(exportMesh(k+'-L'+level,m))}
}
for(let k of [...Object.keys(D.troops),'hero','pet']){let m=new K3.Mesh();Art.unit(m,{type:k,x:0,z:0,angle:0,id:1,moving:false},{},0);manifest.push(exportMesh(k,m))}
fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify({version:'0.4',format:'glTF 2.0 binary; original procedural meshes; color is vertex color; static pose meshes, not rigged',models:manifest},null,2));
console.log('EXPORTED',manifest.length,'GLB files');
