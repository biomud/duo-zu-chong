import MapView, { Marker } from "react-native-maps";

import { useFilteredGyms, type Gym } from "@/hooks/useFilteredGyms";
import {
  getGymStatus,
  getStatusColor,
  getStatusLabel,
  type GymStatus,
} from "@/lib/gymStatus";

interface Props {
  gyms: Gym[];
  filter: GymStatus[];
  searchQuery: string;
  onSelectGym: (gym: Gym) => void;
}

const SHANGHAI_REGION = {
  latitude: 31.2304,
  longitude: 121.4737,
  latitudeDelta: 0.3,
  longitudeDelta: 0.3,
};

export function GymMap({ gyms, filter, searchQuery, onSelectGym }: Props) {
  const filteredGyms = useFilteredGyms(gyms, searchQuery, filter);
  // Remount the native map when markers change to avoid stale marker state in Expo Go.
  const mapInstanceKey = filteredGyms.map((gym) => gym.id).join(":");

  return (
    <MapView
      key={mapInstanceKey}
      style={{ flex: 1 }}
      initialRegion={SHANGHAI_REGION}
      showsUserLocation
    >
      {filteredGyms.map((gym) => {
        const status = getGymStatus(gym);

        return (
          <Marker
            key={gym.id}
            coordinate={{
              latitude: gym.latitude,
              longitude: gym.longitude,
            }}
            pinColor={getStatusColor(status)}
            title={gym.name}
            description={getStatusLabel(status)}
            onPress={() => onSelectGym(gym)}
          />
        );
      })}
    </MapView>
  );
}
