export type SearchDestination = { destino: string; latitude: number; longitude: number; raioKm?: number };
export function recentDestinations(previous: SearchDestination[], current: SearchDestination): SearchDestination[] {
  return [current, ...previous.filter(p => Math.abs(p.latitude - current.latitude) > 0.001 || Math.abs(p.longitude - current.longitude) > 0.001)].slice(0, 5);
}
export function selectDestination<T extends object>(filters: T, place: SearchDestination) {
  return { ...filters, ...place, raioKm: place.raioKm ?? (filters as { raioKm?: number }).raioKm ?? 50, local: 'qualquer' as const, cidade: '', estado: '' };
}
