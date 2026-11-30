import { provincialDirections } from './provincial-directions.js'

export function combineProvincialPlaces(existing, catalogue) {
  const places = new Map(existing.map(place => [place.id, place]))
  for (const province of catalogue) {
    const [eventLon,eventLat] = province.event.coordinates
    const [landmarkLon,landmarkLat] = province.landmark.coordinates
    const together = Math.hypot(eventLon-landmarkLon,eventLat-landmarkLat) < .04
    for (const subject of [province.event, province.landmark]) {
      const prior = places.get(subject.id)
      const direction = provincialDirections.get(province.provinceId)[subject.kind]
      places.set(subject.id, {
        id: subject.id,
        name: subject.name,
        nameTh: subject.thai || subject.name,
        coordinates: subject.coordinates,
        provinceId: province.provinceId,
        reason: subject.description,
        url: subject.url,
        authority: new URL(subject.url).hostname,
        ...prior,
        localityTh: direction.localityTh,
        reasonTh: prior?.reasonTh || direction.descriptionTh,
        interests: [...new Set([...(prior?.interests || []), 'culture', ...(subject.kind === 'landmark' ? ['history'] : [])])],
        activity: prior?.activity || (prior?.model ? undefined :
          subject.kind === 'event' ? 'provincial-event' : 'provincial-landmark'),
        model: true,
        locality: subject.locality,
        stageOffset: together && subject.kind === 'event' && !prior?.activity ? [-4,2] : undefined,
        direction,
        provincialStyle: subject.style,
        provincialKind: subject.kind,
        references: province.images,
      })
    }
  }
  return [...places.values()]
}
