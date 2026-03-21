import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  Alert,
  StyleSheet,
  // PermissionsAndroid,
  Platform,
  ActivityIndicator,
  AppState,
  Linking,
} from "react-native";
import { useRouter } from "expo-router";
import * as Location from "expo-location";
import MapComponent from "./components/MapComponent";
import PassengerCounter from "./components/PassengerCounter";
import ControlPanel from "./components/ControlPanel";
import { Stop, Trip } from "../types";
import {
  saveTrip,
  getCurrentTrip,
  updateCurrentTrip,
  clearCurrentTrip,
} from "./utils/storageHelper";
import { isNearStop } from "./utils/locationHelper";
import { SafeAreaView } from "react-native-safe-area-context";

export default function SurveyScreen() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [currentLocation, setCurrentLocation] =
    useState<Location.LocationObjectCoords>();
  const [isAtStop, setIsAtStop] = useState(false);
  const [currentStop, setCurrentStop] = useState<Stop | null>(null);
  const [locationSubscription, setLocationSubscription] =
    useState<Location.LocationSubscription>();
  const [hasLocationPermission, setHasLocationPermission] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Load existing trip or create new one
  useEffect(() => {
    const initializeTrip = async () => {
      try {
        const existingTrip = await getCurrentTrip();
        if (existingTrip) {
          // Resume existing trip
          setTrip(existingTrip);
          // If there's a current stop without departure time, set it as current
          const lastStop = existingTrip.stops[existingTrip.stops.length - 1];
          if (lastStop && !lastStop.departureTime) {
            setCurrentStop(lastStop);
            setIsAtStop(true);
          }
        } else {
          // Create new trip
          const newTrip: Trip = {
            id: Date.now().toString(),
            startTime: new Date(),
            route: [],
            stops: [],
            totalPassengers: 0,
          };
          setTrip(newTrip);
          await updateCurrentTrip(newTrip);
        }
      } catch (error) {
        console.error("Error initializing trip:", error);
        // Create a fresh trip if there's an error
        const newTrip: Trip = {
          id: Date.now().toString(),
          startTime: new Date(),
          route: [],
          stops: [],
          totalPassengers: 0,
        };
        setTrip(newTrip);
        await updateCurrentTrip(newTrip);
      } finally {
        setIsLoading(false);
      }
    };

    initializeTrip();
  }, []);

  // Request location permissions
  // Request location permissions
  const requestLocationPermission = async (): Promise<boolean> => {
    try {
      // 1. Request foreground permissions (Required for both platforms)
      const { status: foregroundStatus } =
        await Location.requestForegroundPermissionsAsync();

      if (foregroundStatus !== "granted") {
        return false;
      }

      // 2. Optional: Since your app.json includes UIBackgroundModes and ACCESS_BACKGROUND_LOCATION,
      // you may want to request background permissions here if you need to track while the screen is off.
      // Note: Background permissions can only be requested AFTER foreground is granted.
      // const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
      // return backgroundStatus === "granted";

      return true;
    } catch (error) {
      console.error("Error requesting location permission:", error);
      return false;
    }
  };

  // Check if location services are enabled
  const checkLocationServices = async (): Promise<boolean> => {
    const enabled = await Location.hasServicesEnabledAsync();
    if (!enabled) {
      Alert.alert(
        "Location Services Disabled",
        "Please enable location services in your device settings to use this app.",
        [
          { text: "OK", onPress: () => router.back() },
          {
            text: "Settings",
            onPress: () =>
              Location.enableNetworkProviderAsync().catch(console.error),
          },
        ],
      );
      return false;
    }
    return true;
  };

  // Initialize location tracking
  const initLocationTracking = useCallback(async () => {
    if (!trip) return;

    try {
      // Check if location services are enabled
      const servicesEnabled = await checkLocationServices();
      if (!servicesEnabled) {
        setLocationError("Location services are disabled");
        return;
      }

      // Request and check permissions
      const hasPermission = await requestLocationPermission();

      if (!hasPermission) {
        setLocationError("Location permission denied");
        Alert.alert(
          "Permission Required",
          "Location permission is needed to track survey routes. Please enable it in settings.",
          [
            { text: "Cancel", style: "cancel", onPress: () => router.back() },
            {
              text: "Settings",
              onPress: () => {
                if (Platform.OS === "ios") {
                  // iOS: Open app settings
                  Linking.openURL("app-settings:");
                } else {
                  // Android: Open app settings
                  IntentLauncher.startActivityAsync(
                    IntentLauncher.ActivityAction.APPLICATION_DETAILS_SETTINGS,
                    {
                      data: "package:" + Constants.manifest?.id,
                    },
                  );
                }
              },
            },
          ],
        );
        return;
      }

      setHasLocationPermission(true);
      setLocationError(null);

      // Get initial location with timeout
      const initialLocation = (await Promise.race([
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        }),
        new Promise((_, reject) =>
          setTimeout(
            () => reject(new Error("Location request timeout")),
            10000,
          ),
        ),
      ])) as Location.LocationObject;

      setCurrentLocation(initialLocation.coords);

      // Start watching position
      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 2000,
          distanceInterval: 5,
        },
        (newLocation) => {
          setCurrentLocation(newLocation.coords);

          // Add to route (throttle to avoid too many points)
          setTrip((prev) => {
            if (!prev) return prev;
            const updatedTrip = {
              ...prev,
              route: [
                ...prev.route,
                {
                  latitude: newLocation.coords.latitude,
                  longitude: newLocation.coords.longitude,
                  timestamp: new Date(),
                },
              ],
            };
            updateCurrentTrip(updatedTrip);
            return updatedTrip;
          });

          // Check if near any existing stop
          if (trip) {
            checkNearStops(newLocation.coords);
          }
        },
      );

      setLocationSubscription(subscription);
    } catch (error: any) {
      console.error("Error initializing location:", error);
      setLocationError(error.message || "Failed to get location");

      // Handle specific error cases
      if (
        error.code === "E_LOCATION_UNAUTHORIZED" ||
        error.message?.includes("unauthorized")
      ) {
        Alert.alert(
          "Location Access Denied",
          "Please enable location permissions in settings to use this feature.",
          [
            { text: "OK", onPress: () => router.back() },
            {
              text: "Settings",
              onPress: () => {
                if (Platform.OS === "ios") {
                  Linking.openURL("app-settings:");
                }
              },
            },
          ],
        );
      } else if (error.code === "E_LOCATION_SERVICES_DISABLED") {
        Alert.alert(
          "Location Services Disabled",
          "Please enable location services in your device settings.",
          [{ text: "OK", onPress: () => router.back() }],
        );
      }
    }
  }, [trip, router, checkNearStops]);

  // Initialize location when trip is ready
  useEffect(() => {
    if (trip && !locationSubscription && !locationError) {
      initLocationTracking();
    }

    return () => {
      if (locationSubscription) {
        locationSubscription.remove();
      }
    };
  }, [trip, initLocationTracking, locationSubscription, locationError]);

  // Handle app state changes (when app comes back to foreground)
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (
        nextAppState === "active" &&
        trip &&
        !locationSubscription &&
        !locationError
      ) {
        // Re-initialize location when app comes back to foreground
        initLocationTracking();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [trip, locationSubscription, locationError, initLocationTracking]);

  // Check if current location is near any stop
  const checkNearStops = useCallback(
    (coords: Location.LocationObjectCoords) => {
      if (!trip || !currentLocation) return;

      // Check if we're near the current stop being recorded
      if (currentStop) {
        const nearCurrentStop = isNearStop(
          coords.latitude,
          coords.longitude,
          currentStop.location.latitude,
          currentStop.location.longitude,
          30,
        );
        setIsAtStop(nearCurrentStop);
        return;
      }

      // Check all recorded stops
      const nearbyStop = trip.stops.find((stop) =>
        isNearStop(
          coords.latitude,
          coords.longitude,
          stop.location.latitude,
          stop.location.longitude,
          30,
        ),
      );

      setIsAtStop(!!nearbyStop);
    },
    [trip, currentLocation, currentStop],
  );

  // Mark a new stop
  const markStop = () => {
    if (!trip || !currentLocation) {
      Alert.alert("Error", "Unable to mark stop. Location not available.");
      return;
    }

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
  const updatePassengers = (
    type: "boarding" | "alighting",
    increment: number,
  ) => {
    if (!trip || !currentStop) return;

    const updatedStops = trip.stops.map((stop) => {
      if (stop.id === currentStop.id) {
        return {
          ...stop,
          passengers: {
            ...stop.passengers,
            [type]: Math.max(0, stop.passengers[type] + increment),
          },
        };
      }
      return stop;
    });

    const updatedTrip = {
      ...trip,
      stops: updatedStops,
      totalPassengers: updatedStops.reduce(
        (sum, stop) =>
          sum + stop.passengers.boarding + stop.passengers.alighting,
        0,
      ),
    };

    setTrip(updatedTrip);
    setCurrentStop(updatedStops.find((s) => s.id === currentStop.id) || null);
    updateCurrentTrip(updatedTrip);
  };

  // Move to next stop
  const nextStop = () => {
    if (!trip || !currentStop) return;

    // Set departure time for current stop
    const updatedStops = trip.stops.map((stop) => {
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
  };

  // End the trip
  const endTrip = async () => {
    if (!trip) return;

    Alert.alert("End Trip", "Are you sure you want to end this survey trip?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "End Trip",
        style: "destructive",
        onPress: async () => {
          const completedTrip: Trip = {
            ...trip,
            endTime: new Date(),
          };

          await saveTrip(completedTrip);
          await clearCurrentTrip();

          if (locationSubscription) {
            locationSubscription.remove();
          }

          router.push("/completed");
        },
      },
    ]);
  };

  if (isLoading || !trip) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={styles.loadingText}>Loading survey...</Text>
      </View>
    );
  }

  if (locationError) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorIcon}>📍</Text>
        <Text style={styles.errorTitle}>Location Error</Text>
        <Text style={styles.errorMessage}>{locationError}</Text>
        <Text style={styles.errorSubtext}>
          Please enable location services and permissions to continue.
        </Text>
        <View style={styles.buttonContainer}>
          <Text
            style={styles.retryButton}
            onPress={() => {
              setLocationError(null);
              initLocationTracking();
            }}
          >
            Retry
          </Text>
          <Text style={styles.cancelButton} onPress={() => router.back()}>
            Cancel
          </Text>
        </View>
      </View>
    );
  }

  if (!hasLocationPermission) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorIcon}>🔒</Text>
        <Text style={styles.errorTitle}>Permission Required</Text>
        <Text style={styles.errorMessage}>
          Location permission is needed to track survey routes.
        </Text>
        <Text
          style={styles.retryButton}
          onPress={() => {
            setLocationError(null);
            initLocationTracking();
          }}
        >
          Request Permission
        </Text>
      </View>
    );
  }

  return (
    
    <SafeAreaView style={styles.container}>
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
            STOP {currentStop.sequence} •{" "}
            {currentStop.arrivalTime.toLocaleTimeString()}
          </Text>
        </View>
      )}

      {/* Bottom controls */}
      <View style={styles.controls}>
        {isAtStop && currentStop ? (
          <PassengerCounter
            boarding={currentStop.passengers.boarding}
            alighting={currentStop.passengers.alighting}
            onBoardingPress={() => updatePassengers("boarding", 1)}
            onAlightingPress={() => updatePassengers("alighting", 1)}
            onBoardingReset={() =>
              updatePassengers("boarding", -currentStop.passengers.boarding)
            }
            onAlightingReset={() =>
              updatePassengers("alighting", -currentStop.passengers.alighting)
            }
          />
        ) : (
          <View style={styles.waitingMessage}>
            <Text style={styles.waitingText}>
              {isAtStop
                ? 'Tap "MARK STOP" to record this stop'
                : "Traveling... Map will update automatically"}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  mapContainer: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: "#6B7280",
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#DC2626",
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 16,
    color: "#374151",
    textAlign: "center",
    marginBottom: 8,
  },
  errorSubtext: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 24,
  },
  buttonContainer: {
    flexDirection: "row",
    gap: 12,
  },
  retryButton: {
    backgroundColor: "#3B82F6",
    color: "white",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    fontSize: 16,
    fontWeight: "600",
    overflow: "hidden",
  },
  cancelButton: {
    backgroundColor: "#9CA3AF",
    color: "white",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    fontSize: 16,
    fontWeight: "600",
    overflow: "hidden",
  },
  stopInfo: {
    position: "absolute",
    top: 50,
    left: 20,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  stopText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
  },
  controls: {
    backgroundColor: "white",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  waitingMessage: {
    padding: 16,
    alignItems: "center",
  },
  waitingText: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
  },
});
