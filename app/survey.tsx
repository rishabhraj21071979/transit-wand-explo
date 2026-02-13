import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Alert, StyleSheet, PermissionsAndroid, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import MapComponent from './components/MapComponent';
import PassengerCounter from './components/PassengerCounter';
import ControlPanel from './components/ControlPanel';
import { Stop, Trip } from '../types';
import { saveTrip, getCurrentTrip, updateCurrentTrip } from './utils/storageHelper';
import { isNearStop } from './utils/locationHelper';

export default function SurveyScreen() {
  const router = useRouter();
  
  const [trip, setTrip] = useState<Trip>(() => getCurrentTrip() || {
    id: Date.now().toString(),
    startTime: new Date(),
    route: [],
    stops: [],
    totalPassengers: 0,
  });
  
  const [currentLocation, setCurrentLocation] = useState<Location.LocationObjectCoords>();
  const [isAtStop, setIsAtStop] = useState(false);
  const [currentStop, setCurrentStop] = useState<Stop | null>(null);
  const [locationSubscription, setLocationSubscription] = useState<Location.LocationSubscription>();

  // Request location permissions
  const requestLocationPermission = async () => {
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === 'granted';
  };

  // Initialize location tracking
  useEffect(() => {
    const initLocation = async () => {
      const hasPermission = await requestLocationPermission();
      if (!hasPermission) {
        Alert.alert('Permission Required', 'Location permission is needed for this app to work.');
        router.back();
        return;
      }

      // Get initial location
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setCurrentLocation(location.coords);

      // Watch position changes
      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 2000,     // Update every 2 seconds
          distanceInterval: 5,    // Or every 5 meters
        },
        (newLocation) => {
          setCurrentLocation(newLocation.coords);
          
          // Add to route (throttle to avoid too many points)
          setTrip(prev => ({
            ...prev,
            route: [...prev.route, {
              latitude: newLocation.coords.latitude,
              longitude: newLocation.coords.longitude,
              timestamp: new Date(),
            }],
          }));

          // Check if near any existing stop
          checkNearStops(newLocation.coords);
        }
      );

      setLocationSubscription(subscription);
    };

    initLocation();

    return () => {
      if (locationSubscription) {
        locationSubscription.remove();
      }
    };
  }, []);

  // Check if current location is near any stop
  const checkNearStops = useCallback((coords: Location.LocationObjectCoords) => {
    if (!currentLocation) return;

    // Check if we're near the current stop being recorded
    if (currentStop) {
      const nearCurrentStop = isNearStop(
        coords.latitude,
        coords.longitude,
        currentStop.location.latitude,
        currentStop.location.longitude,
        30 // 30 meter threshold
      );
      setIsAtStop(nearCurrentStop);
      return;
    }

    // Check all recorded stops
    const nearbyStop = trip.stops.find(stop => 
      isNearStop(
        coords.latitude,
        coords.longitude,
        stop.location.latitude,
        stop.location.longitude,
        30
      )
    );
    
    setIsAtStop(!!nearbyStop);
  }, [currentLocation, currentStop, trip.stops]);

  // Mark a new stop
  const markStop = () => {
    if (!currentLocation) return;

    const newStop: Stop = {
      id: Date.now().toString(),
      sequence: trip.stops.length + 1,
      location: {
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
      },
      arrivalTime: new Date(),
      passengers: {
        boarding: 0,
        alighting: 0,
      },
    };

    const updatedTrip = {
      ...trip,
      stops: [...trip.stops, newStop],
    };

    setTrip(updatedTrip);
    setCurrentStop(newStop);
    setIsAtStop(true);
    updateCurrentTrip(updatedTrip);
  };

  // Update passenger counts for current stop
  const updatePassengers = (type: 'boarding' | 'alighting', increment: number) => {
    if (!currentStop) return;

    const updatedStops = trip.stops.map(stop => {
      if (stop.id === currentStop.id) {
        return {
          ...stop,
          passengers: {
            ...stop.passengers,
            [type]: stop.passengers[type] + increment,
          },
        };
      }
      return stop;
    });

    const updatedTrip = {
      ...trip,
      stops: updatedStops,
      totalPassengers: updatedStops.reduce(
        (sum, stop) => sum + stop.passengers.boarding + stop.passengers.alighting,
        0
      ),
    };

    setTrip(updatedTrip);
    setCurrentStop(updatedStops.find(s => s.id === currentStop.id) || null);
    updateCurrentTrip(updatedTrip);
  };

  // Move to next stop
  const nextStop = () => {
    if (currentStop) {
      // Set departure time for current stop
      const updatedStops = trip.stops.map(stop => {
        if (stop.id === currentStop.id) {
          return {
            ...stop,
            departureTime: new Date(),
          };
        }
        return stop;
      });

      const updatedTrip = {
        ...trip,
        stops: updatedStops,
      };

      setTrip(updatedTrip);
      setCurrentStop(null);
      setIsAtStop(false);
      updateCurrentTrip(updatedTrip);
    }
  };

  // End the trip
  const endTrip = async () => {
    Alert.alert(
      'End Trip',
      'Are you sure you want to end this survey trip?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Trip',
          style: 'destructive',
          onPress: async () => {
            const completedTrip: Trip = {
              ...trip,
              endTime: new Date(),
            };
            
            await saveTrip(completedTrip);
            router.push('/completed');
          },
        },
      ]
    );
  };

  const currentStopData = trip.stops.find(s => s.id === currentStop?.id);

  return (
    <View style={styles.container}>
      {/* Map takes most of the screen */}
      <View style={styles.mapContainer}>
        <MapComponent
          route={trip.route}
          stops={trip.stops}
          currentLocation={currentLocation}
        />
      </View>

      {/* Stop info overlay */}
      {currentStop && (
        <View style={styles.stopInfo}>
          <Text style={styles.stopText}>
            STOP {currentStop.sequence} • {currentStop.arrivalTime.toLocaleTimeString()}
          </Text>
        </View>
      )}

      {/* Bottom controls */}
      <View style={styles.controls}>
        {isAtStop && currentStop ? (
          <PassengerCounter
            boarding={currentStop.passengers.boarding}
            alighting={currentStop.passengers.alighting}
            onBoardingPress={() => updatePassengers('boarding', 1)}
            onAlightingPress={() => updatePassengers('alighting', 1)}
            onBoardingReset={() => updatePassengers('boarding', -currentStop.passengers.boarding)}
            onAlightingReset={() => updatePassengers('alighting', -currentStop.passengers.alighting)}
          />
        ) : (
          <View style={styles.waitingMessage}>
            <Text style={styles.waitingText}>
              {isAtStop 
                ? 'Tap "MARK STOP" to record this stop' 
                : 'Traveling... Map will update automatically'
              }
            </Text>
          </View>
        )}

        <ControlPanel
          onMarkStop={markStop}
          onNextStop={nextStop}
          onEndTrip={endTrip}
          isMarkingStop={!!currentStop}
          currentStopNumber={trip.stops.length}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  mapContainer: {
    flex: 1,
  },
  stopInfo: {
    position: 'absolute',
    top: 50,
    left: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  stopText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  controls: {
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  waitingMessage: {
    padding: 16,
    alignItems: 'center',
  },
  waitingText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
});