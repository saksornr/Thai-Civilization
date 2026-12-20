// Regional palettes for the model village and lightweight illustration.
// The miniature is a stage set for each game. Geography lives in the atlas.
const regionStyles={
  North:     {roof:'#a3402e',paint:'#844835',trim:'#f7b95f',tree:'#3a834d',bloom:'#dd7b9b',gable:'cross'},
  Northeast: {roof:'#915437',paint:'#a35332',trim:'#edbd78',tree:'#73963c',bloom:'#ffc448',gable:'straw'},
  Central:   {roof:'#c14e28',paint:'#9c4932',trim:'#ffd87c',tree:'#438444',bloom:'#f6a343',gable:'spike'},
  East:      {roof:'#327786',paint:'#c88757',trim:'#f6ce81',tree:'#21865f',bloom:'#eb695b',gable:'porch'},
  West:      {roof:'#78392a',paint:'#824833',trim:'#f7bb6e',tree:'#377e50',bloom:'#f79661',gable:'cross'},
  South:     {roof:'#ba6036',paint:'#4c8a87',trim:'#ffe3a0',tree:'#169174',bloom:'#fb7095',gable:'porch'},
}
export function villageStyle(venue){
  const region=venue.region??'Central'
  return {...regionStyles[region]??regionStyles.Central,
    palms:['East','South','Central'].includes(region),
    river:venue.type==='river',coast:['South','East'].includes(region),region}
}
// Keep a sightline down the middle. Every viewpoint has a waterside house,
// a walk into the square, groups of trees and a few low flowers in front.
export const houses=[
  [-14,-6,.49,.94],[-8.1,-10,.24,1],[.3,-13.2,-.15,.94],[7.8,-10.1,-.53,1.12],
  [14.6,-6.6,-.86,1.24],[13.5,1.06,-1.81,.98],[-14.25,2.48,1.92,.94],
  [-20,-14,.8,1.15],[20,-12,-.62,1.12],
]
export const trees=[
  [-9,-5.9,1.16],[-11.2,-6.95,.89],[-4.7,-10.2,.94],[-2.8,-10.95,1.13],
  [3.7,-10.72,1.1],[5.05,-11.6,.86],[10.25,-7.03,.94],[11.3,-6.5,1.01],
  [11.77,-3.95,.81],[-11.91,-2.03,1.2],[-10.12,-2.5,.87],[-12.04,.54,.75],
  [12.3,3.6,.95],[10.32,4.5,.88],[-11.31,5.05,.93],[-10.1,4.16,.87],
  [10.45,7.2,.78],[-9.12,7.85,.83],
]
export const shrubs=[
  [-7.51,-4.4],[-8.1,-3.5],[7.74,-4.25],[8.11,-2.8],[8.21,1.38],
  [-8.17,1.71],[8.73,2.51],[-7.67,3.87],[6.46,5.9],[-5.86,6.11],[8.85,6.4],
  [-2.85,6.46],[4.85,6.84],[-6.54,8.73],[2.68,8.07],[-3.09,8.3],
]
export const lilyBeds=[[-7,.18],[-7.69,-1.63],[-7.1,2.82],[7.75,-.98],[6.76,2.74],
  [7.29,3.82],[4.38,4.42],[-4.15,4.13],[-3.46,-5.41],[4.6,-6.55],[.44,-7.5],[-6.38,-6.5]]
// Keep the two moorings clear, with pads along the bank instead of through a hull.
export const riverBeds=lilyBeds.map(([x,z])=>[Math.abs(x)>6&&z>-4?Math.sign(x)*8.62:x,z])
export const canopies=['#db4236','#199987','#dda02c','#4f7daa']

// Wind the footpaths around the canal. The rear orchard only exists on
// the narrower channel, a little higher than the banks along the sides.
export function footpaths(t){
  const paths=[]
  const edge=t.river?9.25:7.73
  for(const side of [-1,1]){
    paths.push({height:-.708,half:.64,points:[
      [1.95,9.62],[4.5,8.72],[7.5,7.86],[edge+1.41,6.64],[edge+1.39,5.15],
      [edge+1.32,3.25],[11.35,1.55],[11.32,-.12],[10.7,-2.1],[10.03,-4.3]
    ].map(([x,z])=>[side*x,z])})
  }
  if(!t.river)paths.push({height:-.536,half:.54,points:[[.2,-9.36],[.25,-7.82],[.82,-6.3],[.91,-5.32],[1.38,-4.17]]})
  return paths
}
export function marketBoats(venue,time,add){
  // The vendors bob at anchor in the canal outside the playable water.
  const home={North:0,Northeast:2,East:3,West:1,Central:0,South:1}[venue.region]??0
  for(const side of [-1,1]){
    const phase=time*.74+side*2.1
    const x=side*7.32+.09*Math.sin(phase)
    const z=side*.94+.38*Math.cos(phase*.8)
    const yaw=side*.18+.08*Math.sin(phase*.63)
    const lift=-1.115+.035*Math.cos(phase*2)
    const pose=(home+(side===1?1:0))%4
    add('market-boat',x,z,1,{yaw,lift,pose})
    if(venue.night)add('paper-light',x+1.37*Math.sin(yaw),z+1.37*Math.cos(yaw),.64,{lift:lift+.64,color:'#ff9a3b'})
    for(const s of [-1,1]){
      const d=1.08+.48*Math.sin(phase+s)
      add('water-glint',x+s*.65, z+d,.76+.3*Math.cos(phase+s),{lift:-1.17,yaw:yaw+1.93})
    }
  }
}
export function gardenRandom(seed){
  let state=seed>>>0
  return ()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296}
}
