import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { journeyCatalogue } from '../journey-catalogue.js'
import { raceClock } from '../mastery.js'
import { paintings } from '../journey-art.js'
import { notes } from '../journey-notes.js'
import { createJourneyBook, journalKey, stampKey } from '../journeys.js'

const data = name => JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const groups = journeyCatalogue(data('provinces').provinces, data('provincial-culture'))
function memory(ids=[]) {
  const map = new Map([[stampKey,JSON.stringify(ids)]])
  return {getItem:key=>map.get(key)??null, setItem:(key,value)=>map.set(key,value)}
}
const start = (storage=memory()) => createJourneyBook(groups, storage)
const storage=memory()
let book=start(storage)
assert.equal(book.routes.length,23)
assert.equal(Object.keys(notes).length,23)
for(const language of [0,1])assert.equal(new Set(book.routes.map(r=>notes[r.id][language])).size,23)
assert.equal(new Set(book.routes.map(r=>r.id)).size,23)
const images=book.routes.map(r=>paintings.get(r.id))
assert.equal(new Set(images.map(art=>art.file+'#'+art.row)).size,23)
for(const file of new Set(images.map(art=>art.file))){
  const sheet=readFileSync(new URL('../'+file,import.meta.url))
  assert.equal(sheet.subarray(8,12).toString(),'WEBP')
}
assert.equal(new Set(book.routes.map(r=>r.region)).size,6)
assert.equal(book.games.size,81)
assert.equal(groups.filter(g=>g.games.length===2).length,4)
assert.deepEqual(book.routes.flatMap(r=>r.stops).sort(),groups.map(g=>g.province.id).sort())
for(const route of book.routes){
  assert([3,4].includes(route.stops.length))
  assert(route.title.every(Boolean)&&route.story.every(Boolean))
  assert(notes[route.id][0].length>60&&/[ก-ฮ]/.test(notes[route.id][1]))
  for(const group of route.groups){
    assert(group.games.length)
    assert.equal(group.province.region,route.region)
    assert.equal(book.routeOf.get(group.province.id),route)
    assert(book.games.has(book.featured(group).id))
  }
  if(route.firstGame)assert.equal(book.next(route).id,route.firstGame)
}
assert.deepEqual(book.totals(),{stamps:0,games:0,gold:0,postcards:0})
assert.equal(book.findMali('chon-buri-buffalo'),null)
assert.equal(book.pawprints(),0)
const [north,east]=book.routes
const race='chon-buri-buffalo',mask='dan-sai-phi-ta-khon',mortar='province-20-landmark'
book.select(east)
assert.equal(start(storage).next().id,race)
const first=book.complete(race,{won:false,ms:4620})
assert(first.firstStamp&&first.firstGame&&!first.firstGold&&first.best)
assert.equal(first.next.province.id,'21')
assert(!book.decorations().has(mortar))
const win=book.complete(race,{won:true,ms:3820})
assert(win.firstGold&&win.best&&!win.firstStamp&&!win.firstGame)
book=start(storage)
const replay=book.complete(race,{won:false,ms:4260})
assert.equal(replay.ms,4260)
assert.equal(replay.record,3820)
assert.equal(start(storage).last(race),4260)
assert.deepEqual([4099,4100,4101,4100.2,4260].map(raceClock),['4.099','4.10','4.101','4.101','4.26'])
assert(!replay.firstStamp&&!replay.firstGame&&!replay.best&&!replay.firstGold)
assert(book.decorations().get(race).gold)
assert.deepEqual(book.totals(),{stamps:1,games:1,gold:1,postcards:0})
assert(!book.complete(mortar,{won:true}).firstStamp)
assert.deepEqual(book.totals(),{stamps:1,games:2,gold:2,postcards:0})
book.complete(mask,{won:true,colors:[0,2,1]})
book.complete(mask,{colors:[1,0,3]})
assert.deepEqual(start(storage).colors(mask),[1,0,3])
assert(start(storage).won(mask))

// A previous passport can contain a landmark, the event and duplicates.
const legacy=memory([...north.groups.flatMap(g=>g.stops.map(s=>s.id)),mortar,mortar,'removed'])
const prior=start(legacy)
assert.equal(prior.totals().stamps,4)
assert.equal(prior.totals().postcards,1)
assert.equal(prior.active().id,'coast')
assert.equal(prior.totals().gold,0)
assert(!prior.decorations().has(race))
assert(!prior.complete(race).firstStamp)
assert(!prior.complete(north.groups[0].games[0].id).postcard)
assert.equal(prior.active().id,'coast')
assert(JSON.parse(legacy.getItem(stampKey)).includes(north.groups[0].stops[0].id))
const bad=memory()
bad.setItem(stampKey,'{')
bad.setItem(journalKey,JSON.stringify({gold:[race,'other'],active:'unknown',records:{[race]:-34},designs:{[mask]:[99]}}))
assert.deepEqual(start(bad).totals(),{stamps:0,games:0,gold:0,postcards:0})
const broken=()=>{throw Error('Unavailable')}
const offline=start({getItem:broken,setItem:broken})
assert(!offline.complete(race,{won:true,ms:3890}).stored)
assert.equal(offline.complete(race,{ms:4200}).record,3890)
assert(offline.won(race))
const tabs=memory()
const a=start(tabs),b=start(tabs)
a.complete(race,{ms:3540,won:true})
b.complete(mask,{colors:[0,0,0]})
b.complete(race,{ms:4444})
a.reload()
assert.equal(a.best(race),3540)
assert.equal(a.last(race),4444)
assert(a.won(race)&&a.played(mask))

// Save on one device, preview on another, then merge without overwriting
// a local motif or a better time. Opening the file alone changes nothing.
const source=start()
const mosaic=[...source.games.values()].find(g=>g.game.steps.at(-1).craft==='arun-mosaic').id
source.complete(mask,{won:true,colors:[0,2,1]})
source.complete(mosaic,{measure:{unit:'turns',value:10}})
source.complete(race,{ms:3720,won:true})
source.findMali(mask)
const file=source.backup()
const destination=memory(),player=start(destination)
player.complete(mask,{colors:[1,1,3]})
player.complete(mosaic,{measure:{unit:'turns',value:6},won:true})
player.complete(race,{ms:4850})
const snapshot=player.backup()
const preview=player.previewBackup(file)
assert.equal(preview.stamps,3)
assert.equal(preview.gold,2)
assert.equal(preview.pawprints,1)
assert.equal(snapshot,player.backup())
start(destination).complete(mortar)
assert(preview.merge())
assert(player.previewBackup(file).merge())
const merged=start(destination)
assert.equal(merged.best(race),3720)
assert.equal(merged.last(race),4850)
assert.deepEqual(merged.colors(mask),[1,1,3])
assert.deepEqual(merged.measure(mosaic),{unit:'turns',value:6})
assert(merged.played(mortar)&&merged.won(mask))
assert.deepEqual(merged.totals(),{stamps:3,games:4,gold:3,postcards:0})
assert.equal(merged.pawprints(),1)
const fresh=start()
assert(fresh.previewBackup(file).merge())
assert.equal(fresh.active().id,source.active().id)
assert.equal(fresh.backup(),file)
const oldFile=start()
assert(oldFile.previewBackup(legacy.getItem(stampKey)).merge())
assert.deepEqual(oldFile.totals(),prior.totals())
assert.equal(oldFile.totals().gold,0)
assert.equal(oldFile.pawprints(),0)
for(const bad of ['oops',' '.repeat(70000),'{}','null','[]','["removed"]','{"format":"ThaiCiv","version":2}',
  JSON.stringify({...JSON.parse(file),version:2})])assert.equal(fresh.previewBackup(bad),null)
const damaged=JSON.parse(file)
damaged.journeys.measures[mosaic]={unit:'error',value:0}
damaged.journeys.records[race]=-123
damaged.journeys.designs[mask]=['red','red','red']
damaged.journeys.gold.push(mortar,'__proto__')
damaged.journeys.pawprints.push(mortar)
const clean=start()
assert(clean.previewBackup(JSON.stringify(damaged)).merge())
assert.equal(clean.won(mortar),false)
assert.equal(clean.best(race),undefined)
assert.equal(clean.colors(mask),undefined)
assert.equal(clean.measure(mosaic),undefined)
assert.equal(clean.pawprints(),1)
const partial=memory()
const working=partial.setItem
const quota=start(partial)
quota.complete(mask,{colors:[1,1,1]})
partial.setItem=broken
assert(!quota.complete(mask,{colors:[2,2,2]}).stored)
quota.reload()
assert(!quota.previewBackup(file).merge())
assert.deepEqual(quota.colors(mask),[2,2,2])
assert.equal(quota.best(race),3720)
assert.equal(JSON.parse(quota.backup()).journeys.records[race],3720)
partial.setItem=working
quota.select(quota.routes[0])
assert(quota.stored())
assert.equal(start(partial).best(race),3720)
assert.deepEqual(start(partial).colors(mask),[2,2,2])

for(const reverse of [false,true]){
  const store=memory()
  const journal=start(store)
  const cards=new Set(),regions=new Set()
  let all=0
  // Either game counts, in any order. No medals needed for the entire adventure.
  const list=journal.routes.flatMap(r=>r.groups)
  if(reverse)list.reverse()
  for(const group of list){
    const game=reverse?group.games.at(-1):journal.featured(group)
    const result=journal.complete(game.id)
    assert(result.firstStamp&&result.firstGame)
    if(result.postcard)cards.add(result.route.id)
    if(result.region)regions.add(result.route.region)
    if(result.all)all++
    if(result.next)assert(!journal.played(result.next.id))
    assert(!journal.complete(game.id).postcard)
  }
  assert.equal(all,1)
  assert.equal(regions.size,6)
  assert.equal(cards.size,23)
  assert.equal(journal.next(),null)
  assert.equal(journal.pawprints(),0)
  for(const [i,route] of journal.routes.entries()){
    const first=route.groups[0].games.find(game=>journal.played(game.id))
    const other=route.groups[1].games.find(game=>journal.played(game.id))
    const result=journal.findMali(first.id)
    assert.equal(result.count,i+1)
    assert.equal(journal.findMali(other.id).stop.id,first.id)
    assert.equal(start(store).sighting(route).id,first.id)
  }
  assert.equal(start(store).pawprints(),23)
  assert.deepEqual(start(store).totals(),{stamps:77,games:77,gold:0,postcards:23})
  for(const id of journal.games.keys()){
    const result=journal.complete(id,{won:true})
    assert(result.firstGold&&!result.firstStamp&&!result.postcard&&!result.all)
    assert(!journal.complete(id,{won:true}).firstGold)
  }
  assert.deepEqual(start(store).totals(),{stamps:77,games:81,gold:81,postcards:23})
  const copy=start()
  assert(copy.previewBackup(journal.backup()).merge())
  assert.deepEqual(copy.totals(),journal.totals())
  assert.equal(copy.pawprints(),23)
}
console.log('Journeys OK · 6 regions · 23 postcards · 77 stamps · 81 games · legacy, offline, concurrent saves and backups')
