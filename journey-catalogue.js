import { provincialGame } from './provincial-activities.js'
import { provincialDirections } from './provincial-directions.js'

/** Two cultural sites per province. Only the playable sites award stamps. */
export function journeyCatalogue(provinces, catalogue) {
  const provinceById = new Map(provinces.map(p => [p.id, p]))
  return catalogue.map(row => {
    const province = provinceById.get(row.provinceId)
    const stops = [row.landmark, row.event].map(subject => {
      const game = provincialGame({provinceId: province.id, provincialKind: subject.kind})
      return {...subject, province, game, direction: provincialDirections.get(province.id)[subject.kind], images: row.images}
    })
    return {province, stops, games: stops.filter(stop => stop.game)}
  })
}
