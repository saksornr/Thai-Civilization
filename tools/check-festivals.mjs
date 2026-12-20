// Build each 3D stage with the same scene data used by the browser. Geometry
// checks run without a GPU. The browser suite covers textures and camera fit.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Scene } from '../vendor/three.module.min.js'
import { createCultureWorld } from '../culture-world.js'
import { createFestivalVillage } from '../festival-village.js'
import { hideout } from '../mali.js'
import { createCultureField, cultureAnchor } from '../culture-scenes.js'
import { combineProvincialPlaces } from '../provincial-culture.js'
import { culturePlaces } from '../culture-places.js'
import { journeyCatalogue } from '../journey-catalogue.js'
import { createJourneyBook } from '../journeys.js'
import { venuePlan } from '../festival-stage.js'
import { designKey, pigments } from '../festival-rewards.js'
import { designLengths, palettes } from '../mastery.js'

const data=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const catalogue=data('provincial-culture'),provinces=data('provinces').provinces
const places=combineProvincialPlaces([...data('places'),...culturePlaces],catalogue)
const field=createCultureField(places,provinces,data('rivers'))
const book=createJourneyBook(journeyCatalogue(provinces,catalogue),{getItem(){},setItem(){}})
const scene=new Scene()
const view=createCultureWorld(scene,field,(x,z)=>Math.sin(x)*Math.cos(z))
let revision=0,designs=0
const builds=new Set(),venues=new Map()
const villages=new Map()
function draw(options){
  view.paint(options,++revision)
  for(const mesh of scene.children.filter(b=>b.visible)){
    if(builds.has(mesh.name))continue
    const positions=mesh.geometry.attributes.position
    assert(positions.count>0,mesh.name+' has empty geometry')
    assert(positions.array.every(Number.isFinite),mesh.name+' has invalid vertices')
    assert(mesh.instanceMatrix.array.every(Number.isFinite),mesh.name+' has invalid transforms')
    builds.add(mesh.name)
  }
  return field.collect(options)
}
for(const [id,game] of book.games){
  const place=places.find(s=>s.id===id)
  const steps=game.game.steps
  const venue=venuePlan(place,steps,cultureAnchor(place))
  venue.region=game.province.region
  const shape=venue.region+(venue.type==='river'?'-river':'-garden')
  if(!villages.has(shape))villages.set(shape,venue)
  venues.set(venue.type,(venues.get(venue.type)??0)+1)
  const assembly=venue.craft==='fireboat'?{frame:false,lamps:[]}:
    venue.craft==='salak-tree'?{hung:[]}:null
  const progress={id,venue,pieces:[],lit:[],assembly,awards:book.decorations()}
  const options={level:2,center:place.coordinates,visible:()=>true,visitId:id,time:3.51,fieldProgress:progress}
  const opening=draw(options)
  assert(opening.some(i=>i.kind==='court:'+venue.type))
  assert(!opening.some(i=>i.celebration))
  const vendors=opening.filter(i=>i.kind==='market-boat')
  assert.equal(vendors.length,venue.type==='river'?2:0)
  assert(vendors.every(i=>Math.abs(i.x-venue.x)>7&&Math.abs(i.x-venue.x)<8))
  const craft=venue.craft
  if(assembly){
    const boat=craft==='fireboat'
    const part=boat?'oil-lamp':'offering-gift'
    assert(!opening.some(i=>i.kind===part||i.kind==='bamboo-frame'))
    if(boat)assembly.frame=true
    const values=boat?assembly.lamps:assembly.hung
    for(const index of boat?[6,4,2,0,5,1,3]:[3,2,1,4,0]){
      values[index]=true
      const now=draw(options)
      const active=now.filter(i=>i.kind===part)
      assert.equal(active.length,values.filter(Boolean).length)
      assert(active.some(i=>boat?Math.abs(i.x-venue.x-.38*Math.sin(options.time*.54)-(index-3)*.79)<.07:i.pose===index))
      if(boat)assert(!now.some(i=>i.kind==='wick-light'))
    }
    progress.assembly=null
  }
  const colors=designLengths[craft]?Array.from({length:designLengths[craft]},(_,i)=>i%3):undefined
  if(colors){
    designs++
    progress.design={craft,colors:colors.map((c,i)=>i?c:null)}
    const preview=draw(options).find(i=>designKey(i)&&i.award===progress.design)
    assert(preview,id+' has no live design')
    assert.equal(pigments(preview.award)[1],palettes[craft][1])
    assert.equal(book.colors(id),undefined)
    progress.design=null
  }
  book.complete(id,{colors})
  progress.awards=book.decorations()
  progress.pieces=venue.keys
  const ordinary=draw({...options,coarse:true,time:0})
  assert(ordinary.some(i=>i.celebration&&!i.award.gold),id+' needs a local reward')
  book.complete(id,{won:true,colors})
  progress.awards=book.decorations()
  const festival=draw(options)
  if(craft==='fireboat')assert.equal(festival.filter(i=>i.kind==='wick-light').length,7)
  if(craft==='salak-tree')assert.equal(festival.filter(i=>i.kind==='offering-gift').length,5)
  assert(festival.some(i=>i.celebration&&i.award.gold))
  assert(festival.every(i=>[i.x,i.z,i.yaw,i.lift,i.size].every(Number.isFinite)),id+' invalid position')
  for(const found of [false,true]){
    progress.mali=hideout(venue,game.province.id,found)
    for(const pet of [false,true]){
      progress.mali.pet=pet
      const cat=draw(options).find(i=>i.kind==='mali')
      assert(cat&&Number.isFinite(cat.x+cat.z+cat.lift))
      assert.equal(cat.pose===4,pet)
    }
  }
  progress.mali=null
  if(colors){
    const work=festival.find(i=>i.kind!=='souvenir-cloth'&&designKey(i))
    assert(work,id+' no artwork at finished venue')
    assert.deepEqual(pigments(work.award),colors.map(c=>palettes[craft][c]))
  }
  const local=draw({...options,fieldProgress:{awards:progress.awards}})
  assert(local.some(i=>i.id===id&&i.celebration&&i.award.gold),id+' missing from free map')
  if(colors)assert(local.some(i=>i.id===id&&i.kind!=='souvenir-cloth'&&designKey(i)),id+' missing design on free map')
}
view.clear()
assert.equal(scene.children.filter(x=>x.visible).length,0)
view.dispose()
assert.equal(scene.children.length,0)
assert.equal(designs,7)
assert.equal(book.games.size,81)
const village=createFestivalVillage(scene)
for(const venue of villages.values()){
  village.update(venue,1.42,3)
  const root=scene.getObjectByName('Festival surroundings')
  assert(root.visible)
  for(const mesh of root.children){
    const positions=mesh.geometry.attributes.position
    assert(positions.count>0&&positions.array.every(Number.isFinite),mesh.name+' invalid village geometry')
  }
}
village.update(null)
assert(!scene.getObjectByName('Festival surroundings').visible)
village.dispose()
assert.equal(scene.children.length,0)
console.log('Festivals OK ·',builds.size,'meshes ·',designs,'live designs ·',Object.fromEntries(venues))
