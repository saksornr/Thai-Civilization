// Work in log scale so equal intervals feel the same at every zoom level.
// A destination can change between frames without restarting an easing curve.
export function approachZoom(current, target, elapsed) {
  const remaining = Math.log(target / current) * Math.exp(-Math.max(0, elapsed) / 40)
  return Math.abs(remaining) < 0.001 ? target : target * Math.exp(-remaining)
}
