// app/map.tsx
import { View, StyleSheet, Pressable, Text } from "react-native";
import MapView, { Polyline, Marker } from "react-native-maps";
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";

type Stop = {
  id: string;
  latitude: number;
  longitude: number;
  timestamp: number;
};

export default function MapScreen() {
  const router = useRouter();

  const [stops, setStops] = useState<Stop[]>([]);
  const [route, setRoute] = useState<Array<{ latitude: number; longitude: number }>>([]);

  // Load persisted stops + route (the route is reconstructed from stops for simplicity)
  useEffect(() => {
    (async () => {
      const savedStops = await AsyncStorage.getItem("@stops");
      if (savedStops) {
        const parsed: Stop[] = JSON.parse(savedStops);
        setStops(parsed);
        // Build a simple polyline from stop locations (you could also use the raw GPS points)
        const poly = parsed.map((s) => ({
          latitude: s.latitude,
          longitude: s.longitude,
        }));
        setRoute(poly);
      }
    })();
  }, []);

  // Center map on the first stop (or a default location)
  const initialRegion = stops[0]
    ? {
        latitude: stops[0].latitude,
        longitude: stops[0].longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }
    : {
        latitude: 37.78825,
        longitude: -122.4324,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      };

  return (
    <View style={styles.container}>
      <MapView style={styles.map} initialRegion={initialRegion}>
        {/* Route polyline */}
        {route.length > 1 && (
          <Polyline coordinates={route} strokeColor="#0066cc" strokeWidth={4} />
        )}

        {/* Stop markers */}
        {stops.map((stop) => (
          <Marker
            key={stop.id}
            coordinate={{ latitude: stop.latitude, longitude: stop.longitude }}
            title={`Stop #${stops.findIndex((s) => s.id === stop.id) + 1}`}
            description={new Date(stop.timestamp).toLocaleTimeString()}
          />
        ))}
      </MapView>

      {/* Back button */}
      <Pressable style={styles.backBtn} onPress={() => router.back()}>
        <Text style={styles.backText}>← Back to Survey</Text>
      </Pressable>
    </View>
  );
}

/* ------------------------------------------------- */
/* Styles                                            */
const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  backBtn: {
    position: "absolute",
    top: 40,
    left: 12,
    backgroundColor: "#fff",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    elevation: 4,
  },
  backText: { color: "#0066cc", fontWeight: "600" },
});