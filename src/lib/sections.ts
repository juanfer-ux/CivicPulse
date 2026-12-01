/** The right sidebar's sections in the person's order (owner, 2026-11-30). Pure, so tests can import it. */
export function arrange<T extends { id: string }>(sections: T[], order: string[]) {
  const at = (s: T) => (order.includes(s.id) ? order.indexOf(s.id) : order.length) // one not ordered yet keeps its place after them
  return [...sections].sort((a, b) => at(a) - at(b))
}
/** The list with `item` taken out and put back at `index`. */
export function moveTo<T>(list: T[], item: T, index: number) {
  const rest = list.filter((x) => x !== item)
  rest.splice(Math.max(0, index), 0, item)
  return rest
}
