import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
 
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { getTripHistory } from "../utils/storageHelper"; // Adjust path if needed
import MapComponent from "../components/MapComponent"; // Reusing your existing map
import { Trip, Stop } from "../../types"; // Adjust path to types
import { SafeAreaView } from "react-native-safe-area-context";

export default function TripDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [trip, setTrip] = useState<Trip | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadTripDetail = async () => {
      try {
        const history = await getTripHistory();
        const foundTrip = history.find((t) => t.id === id);
        if (foundTrip) {
          setTrip(foundTrip);
        }
      } catch (error) {
        console.error("Error loading trip details:", error);
      } finally {
        setIsLoading(false);
      }
    };

    if (id) {
      loadTripDetail();
    }
  }, [id]);

  // Helpers for formatting
  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const getDurationInMinutes = (start: Date, end?: Date) => {
    if (!end) return "Ongoing";
    const diffMs = end.getTime() - start.getTime();
    const diffMins = Math.round(diffMs / 60000);
    return `${diffMins} min`;
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  if (!trip) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Trip not found.</Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.headerButton}
        >
          <Text style={styles.headerButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Trip Details</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        {/* Map Section */}
        <View style={styles.mapContainer}>
          <MapComponent
            route={trip.route}
            stops={trip.stops}
            // We don't pass currentLocation here because it's a historical view
          />
        </View>

        <View style={styles.content}>
          {/* Summary Card */}
          <View style={styles.summaryCard}>
            <Text style={styles.dateText}>{formatDate(trip.startTime)}</Text>
            <Text style={styles.timeText}>
              {formatTime(trip.startTime)} -{" "}
              {trip.endTime ? formatTime(trip.endTime) : "Ongoing"}
            </Text>

            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {getDurationInMinutes(trip.startTime, trip.endTime)}
                </Text>
                <Text style={styles.statLabel}>Duration</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{trip.stops.length}</Text>
                <Text style={styles.statLabel}>Stops</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{trip.totalPassengers}</Text>
                <Text style={styles.statLabel}>Passengers</Text>
              </View>
            </View>
          </View>

          {/* Stops Timeline */}
          <Text style={styles.sectionTitle}>Stop Timeline</Text>

          {trip.stops.length === 0 ? (
            <Text style={styles.emptyText}>
              No stops recorded for this trip.
            </Text>
          ) : (
            <View style={styles.timeline}>
              {trip.stops.map((stop: Stop, index: number) => (
                <View key={stop.id} style={styles.stopItem}>
                  {/* Timeline Line & Dot */}
                  <View style={styles.timelineGraphic}>
                    <View style={styles.dot} />
                    {index !== trip.stops.length - 1 && (
                      <View style={styles.line} />
                    )}
                  </View>

                  {/* Stop Details */}
                  <View style={styles.stopDetails}>
                    <View style={styles.stopHeader}>
                      <Text style={styles.stopName}>Stop {stop.sequence}</Text>
                      <Text style={styles.stopTime}>
                        {formatTime(stop.arrivalTime)}
                      </Text>
                    </View>

                    <View style={styles.passengerBox}>
                      <View style={styles.passengerStat}>
                        <Text style={styles.boardingIcon}>↑</Text>
                        <Text style={styles.passengerCount}>
                          {stop.passengers.boarding} Boarding
                        </Text>
                      </View>
                      <View style={styles.passengerStat}>
                        <Text style={styles.alightingIcon}>↓</Text>
                        <Text style={styles.passengerCount}>
                          {stop.passengers.alighting} Alighting
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    padding: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    zIndex: 10,
  },
  headerButton: {
    padding: 8,
  },
  headerButtonText: {
    color: "#3B82F6",
    fontSize: 16,
    fontWeight: "500",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#111827",
  },
  mapContainer: {
    height: 300,
    width: "100%",
    backgroundColor: "#E5E7EB",
  },
  content: {
    padding: 16,
  },
  summaryCard: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 20,
    marginTop: -20, // Overlap the map slightly
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 24,
  },
  dateText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#111827",
  },
  timeText: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 4,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    borderRadius: 12,
    padding: 16,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#3B82F6",
  },
  statLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 4,
  },
  divider: {
    width: 1,
    height: 30,
    backgroundColor: "#D1D5DB",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 16,
  },
  emptyText: {
    color: "#6B7280",
    fontStyle: "italic",
    textAlign: "center",
    marginTop: 20,
  },
  timeline: {
    paddingLeft: 8,
  },
  stopItem: {
    flexDirection: "row",
    marginBottom: 16,
  },
  timelineGraphic: {
    alignItems: "center",
    width: 24,
    marginRight: 12,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#3B82F6",
    borderWidth: 3,
    borderColor: "#DBEAFE",
    zIndex: 1,
  },
  line: {
    width: 2,
    flex: 1,
    backgroundColor: "#E5E7EB",
    position: "absolute",
    top: 16,
    bottom: -16, // Connect to the next dot
  },
  stopDetails: {
    flex: 1,
    backgroundColor: "white",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  stopHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  stopName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#111827",
  },
  stopTime: {
    fontSize: 14,
    color: "#6B7280",
  },
  passengerBox: {
    flexDirection: "row",
    gap: 16,
  },
  passengerStat: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  boardingIcon: {
    color: "#059669", // Green
    marginRight: 6,
    fontWeight: "bold",
  },
  alightingIcon: {
    color: "#DC2626", // Red
    marginRight: 6,
    fontWeight: "bold",
  },
  passengerCount: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
  },
  errorText: {
    fontSize: 18,
    color: "#DC2626",
    marginBottom: 16,
  },
  backButton: {
    backgroundColor: "#3B82F6",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: "white",
    fontWeight: "600",
  },
});
