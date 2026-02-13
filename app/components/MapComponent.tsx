import React, { useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import MapView, { Polyline, Marker, Circle } from 'react-native-maps';
import * as Location from 'expo-location';

interface MapComponentProps {
  route: Array<{latitude: number; longitude: number; timestamp: Date}>;
  stops: Array<{
    id: string;
    location: {latitude: number; longitude: number};
    passengers: {boarding: number; alighting: number};
  }>;
  currentLocation?: Location.LocationObjectCoords;
  showCurrentLocation?: boolean;
}

export default function MapComponent({
  route,
  stops,
  currentLocation,
  showCurrentLocation = true
}: MapComponentProps) {
  const mapRef = useRef<MapView>(null);

  // Center map on current location
  useEffect(() => {
    if (currentLocation && mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      }, 1000);
    }
  }, [currentLocation]);

  const region = currentLocation ? {
    latitude: currentLocation.latitude,
    longitude: currentLocation.longitude,
    latitudeDelta: 0.005,
    longitudeDelta: 0.005,
  } : undefined;

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        region={region}
        showsUserLocation={showCurrentLocation}
        followsUserLocation={showCurrentLocation}
        showsMyLocationButton={true}
        showsCompass={true}
        showsScale={true}
      >
        {/* Draw route polyline */}
        {route.length > 1 && (
          <Polyline
            coordinates={route.map(point => ({
              latitude: point.latitude,
              longitude: point.longitude,
            }))}
            strokeWidth={4}
            strokeColor="#3B82F6"
          />
        )}

        {/* Stop markers */}
        {stops.map((stop, index) => (
          <View key={stop.id}>
            <Marker
              coordinate={stop.location}
              title={`Stop ${index + 1}`}
              description={`Boarding: ${stop.passengers.boarding}, Alighting: ${stop.passengers.alighting}`}
              pinColor="#EF4444"
            />
            {/* 50m radius circle around stop */}
            <Circle
              center={stop.location}
              radius={50}
              strokeColor="rgba(239, 68, 68, 0.5)"
              fillColor="rgba(239, 68, 68, 0.1)"
            />
          </View>
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: '100%',
    height: '100%',
  },
});