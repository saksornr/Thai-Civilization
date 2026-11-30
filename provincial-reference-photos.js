// Use a reference of the actual stop when the provincial collection contains one.
const selection = {
  '15-landmark':2,'20-landmark':2,'21-event':3,'21-landmark':3,'32-event':2,
  '34-landmark':3,'36-event':2,'42-landmark':3,'43-landmark':2,'45-landmark':3,
  '47-event':2,'47-landmark':4,'48-landmark':3,'57-landmark':3,'70-event':1,
  '70-landmark':2,'72-landmark':2,'76-event':3,'84-landmark':3,'86-landmark':2,'96-landmark':4,
}

export function provincialPhoto(place) {
  if(!place.references?.length)return null
  const scene=place.provinceId+'-'+place.provincialKind
  const index=selection[scene]
  return {
    ...place.references[index??0],
    subjectMatch:index!==undefined||scene==='10-landmark',
    preview:'./assets/provincial-reference/'+(index===undefined?place.provinceId:scene)+'.webp',
  }
}
