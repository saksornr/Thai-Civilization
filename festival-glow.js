import * as THREE from './vendor/three.module.min.js'

// One camera-facing, depth-tested draw call for the entire festival. The
// falloff is evaluated in the fragment shader, independent of screen density.
const emitters={
  'paper-light':[.3,1.85], 'wick-light':[.14,1.12],
  'sky-lantern':[.42,3.12], 'festival-spark':[.12,1.35],
  star:[1.58,2.86], lantern:[2.18,1.79],firefly:[.062,1.26],
}

export function festivalGlow(scene){
  const material=new THREE.ShaderMaterial({
    transparent:true,depthTest:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      varying vec2 point;
      void main(){
        vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        float size=length(instanceMatrix[0].xyz);
        center.xy+=position.xy*size;
        center.z+=size*.14;
        point=uv-.5;
        gl_Position=projectionMatrix*center;
      }
    `,
    fragmentShader:`
      varying vec2 point;
      void main(){
        float f=clamp(1.-length(point)*2.,0.,1.);
        float light=pow(f,2.7)*.72;
        gl_FragColor=vec4(1.,.58,.16,light);
      }
    `,
  })
  const lights=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),material,48)
  lights.name='Festival lantern glow'
  lights.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  lights.frustumCulled=false
  lights.visible=false
  lights.count=0
  lights.renderOrder=3
  scene.add(lights)
  const matrix=new THREE.Matrix4()
  function paint(items,floor){
    lights.count=0
    if(floor!=null)for(const item of items){
      const emitter=emitters[item.kind]
      if(!emitter)continue
      const [lift,radius]=emitter
      const scale=item.size*radius
      const dx=item.kind==='lantern'?.51*item.size:0
      matrix.makeScale(scale,scale,scale).setPosition(
        item.x+dx*Math.cos(item.yaw),floor+item.lift+item.size*lift,item.z-dx*Math.sin(item.yaw))
      lights.setMatrixAt(lights.count++,matrix)
      if(lights.count===lights.instanceMatrix.count)break
    }
    lights.visible=lights.count>0
    if(lights.visible)lights.instanceMatrix.needsUpdate=true
  }
  function dispose(){
    scene.remove(lights)
    lights.geometry.dispose()
    lights.dispose()
    material.dispose()
  }
  return {paint,dispose}
}
