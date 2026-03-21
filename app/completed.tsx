import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { getTripHistory } from "./utils/storageHelper"; // Adjust path if necessary
import { Trip } from "../types"; // Adjust path if necessary
import { SafeAreaView } from "react-native-safe-area-context";

export default function CompletedScreen() {
  const router = useRouter();
  const [lastTrip, setLastTrip] = useState<Trip | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadLastTrip = async () => {
      try {
        const history = await getTripHistory();
        if (history && history.length > 0) {
          // Grab the most recently saved trip (the last one in the array)
          setLastTrip(history[history.length - 1]);
        }
      } catch (error) {
        console.error("Error loading completed trip:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadLastTrip();
  }, []);

  // Helper to calculate the duration of the trip
  const getDurationInMinutes = (start: Date, end: Date) => {
    const diffMs = end.getTime() - start.getTime();
    const diffMins = Math.round(diffMs / 60000);
    return `${diffMins} min${diffMins !== 1 ? "s" : ""}`;
  };

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.successIconContainer}>
          <Text style={styles.successIcon}>🎉</Text>
        </View>

        <Text style={styles.title}>Survey Completed!</Text>
        <Text style={styles.subtitle}>
          Your transit survey has been successfully recorded and saved.
        </Text>

        {lastTrip && lastTrip.endTime && (
          <View style={styles.statsCard}>
            <Text style={styles.statsTitle}>Trip Summary</Text>

            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Duration</Text>
              <Text style={styles.statValue}>
                {getDurationInMinutes(lastTrip.startTime, lastTrip.endTime)}
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Total Stops</Text>
              <Text style={styles.statValue}>{lastTrip.stops.length}</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Total Passengers</Text>
              <Text style={styles.statValue}>{lastTrip.totalPassengers}</Text>
            </View>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.primaryButton}
          // Using .replace() instead of .push() so the user can't use the native back button
          // to accidentally return to the success screen once they start a new survey.
          onPress={() => router.replace("/")}
        >
          <Text style={styles.primaryButtonText}>Start New Survey</Text>
        </TouchableOpacity>
      </View>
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
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  successIconContainer: {
    width: 80,
    height: 80,
    backgroundColor: "#DEF7EC",
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  successIcon: {
    fontSize: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 40,
    lineHeight: 24,
  },
  statsCard: {
    backgroundColor: "white",
    borderRadius: 16,
    padding: 20,
    width: "100%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 16,
  },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },
  statLabel: {
    fontSize: 16,
    color: "#6B7280",
  },
  statValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
  divider: {
    height: 1,
    backgroundColor: "#E5E7EB",
    marginVertical: 8,
  },
  footer: {
    padding: 24,
    paddingBottom: 40,
  },
  primaryButton: {
    backgroundColor: "#3B82F6",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  primaryButtonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
  },
});
