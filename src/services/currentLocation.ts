import * as Location from 'expo-location';

// A recent kilometre-level position is enough for search/approximate distance.
// Never persist this cache: the OS owns permission and freshness checks.
export async function currentLocation() {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) throw new Error('Permita a localização ou escolha uma cidade no mapa.');
  const cached = await Location.getLastKnownPositionAsync({ maxAge: 120000, requiredAccuracy: 2000 }).catch(() => null);
  if (cached) return cached;
  return new Promise<Location.LocationObject>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('A localização demorou para responder. Tente novamente ou escolha uma cidade no mapa.')), 10000);
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).then(
      value => { clearTimeout(timer); resolve(value); },
      () => { clearTimeout(timer); reject(new Error('Não foi possível obter a localização. Confira a permissão e o GPS ou escolha no mapa.')); },
    );
  });
}
