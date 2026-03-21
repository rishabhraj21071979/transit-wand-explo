import AsyncStorage from "@react-native-async-storage/async-storage";
import { Trip } from "@/types";

const STORAGE_KEYS = {
  CURRENT_TRIP: "@transport_survey_current_trip",
  TRIP_HISTORY: "@transport_survey_trip_history",
};

export const saveCurrentTrip = async (trip: Trip): Promise<void> => {
  try {
    // Convert dates to ISO strings for storage
    const tripToStore = {
      ...trip,
      startTime:
        trip.startTime instanceof Date
          ? trip.startTime.toISOString()
          : trip.startTime,
      endTime:
        trip.endTime instanceof Date
          ? trip.endTime.toISOString()
          : trip.endTime,
      route: trip.route.map((point) => ({
        ...point,
        timestamp:
          point.timestamp instanceof Date
            ? point.timestamp.toISOString()
            : point.timestamp,
      })),
      stops: trip.stops.map((stop) => ({
        ...stop,
        arrivalTime:
          stop.arrivalTime instanceof Date
            ? stop.arrivalTime.toISOString()
            : stop.arrivalTime,
        departureTime:
          stop.departureTime instanceof Date
            ? stop.departureTime.toISOString()
            : stop.departureTime,
      })),
    };

    await AsyncStorage.setItem(
      STORAGE_KEYS.CURRENT_TRIP,
      JSON.stringify(tripToStore),
    );
  } catch (error) {
    console.error("Error saving current trip:", error);
  }
};

// Make this async - it was the main problem
export const getCurrentTrip = async (): Promise<Trip | null> => {
  try {
    const tripJson = await AsyncStorage.getItem(STORAGE_KEYS.CURRENT_TRIP);
    if (!tripJson) return null;

    const parsedTrip = JSON.parse(tripJson);

    // Convert ISO strings back to Date objects
    return {
      ...parsedTrip,
      startTime: new Date(parsedTrip.startTime),
      endTime: parsedTrip.endTime ? new Date(parsedTrip.endTime) : undefined,
      route: parsedTrip.route.map((point: any) => ({
        ...point,
        timestamp: new Date(point.timestamp),
      })),
      stops: parsedTrip.stops.map((stop: any) => ({
        ...stop,
        arrivalTime: new Date(stop.arrivalTime),
        departureTime: stop.departureTime
          ? new Date(stop.departureTime)
          : undefined,
      })),
    };
  } catch (error) {
    console.error("Error getting current trip:", error);
    // If there's an error parsing, clear the corrupted data
    if (error instanceof SyntaxError) {
      await AsyncStorage.removeItem(STORAGE_KEYS.CURRENT_TRIP);
    }
    return null;
  }
};

export const updateCurrentTrip = async (trip: Trip): Promise<void> => {
  await saveCurrentTrip(trip);
};

export const saveCompletedTrip = async (trip: Trip): Promise<void> => {
  try {
    const historyJson = await AsyncStorage.getItem(STORAGE_KEYS.TRIP_HISTORY);
    const history: Trip[] = historyJson ? JSON.parse(historyJson) : [];

    // Convert dates to ISO strings for storage
    const tripToStore = {
      ...trip,
      startTime:
        trip.startTime instanceof Date
          ? trip.startTime.toISOString()
          : trip.startTime,
      endTime:
        trip.endTime instanceof Date
          ? trip.endTime.toISOString()
          : trip.endTime,
      route: trip.route.map((point) => ({
        ...point,
        timestamp:
          point.timestamp instanceof Date
            ? point.timestamp.toISOString()
            : point.timestamp,
      })),
      stops: trip.stops.map((stop) => ({
        ...stop,
        arrivalTime:
          stop.arrivalTime instanceof Date
            ? stop.arrivalTime.toISOString()
            : stop.arrivalTime,
        departureTime:
          stop.departureTime instanceof Date
            ? stop.departureTime.toISOString()
            : stop.departureTime,
      })),
    };

    history.push(tripToStore);
    await AsyncStorage.setItem(
      STORAGE_KEYS.TRIP_HISTORY,
      JSON.stringify(history),
    );
  } catch (error) {
    console.error("Error saving completed trip:", error);
  }
};

export const getTripHistory = async (): Promise<Trip[]> => {
  try {
    const historyJson = await AsyncStorage.getItem(STORAGE_KEYS.TRIP_HISTORY);
    if (!historyJson) return [];

    const parsedHistory = JSON.parse(historyJson);

    // Convert ISO strings back to Date objects for each trip
    return parsedHistory.map((trip: any) => ({
      ...trip,
      startTime: new Date(trip.startTime),
      endTime: trip.endTime ? new Date(trip.endTime) : undefined,
      route: trip.route.map((point: any) => ({
        ...point,
        timestamp: new Date(point.timestamp),
      })),
      stops: trip.stops.map((stop: any) => ({
        ...stop,
        arrivalTime: new Date(stop.arrivalTime),
        departureTime: stop.departureTime
          ? new Date(stop.departureTime)
          : undefined,
      })),
    }));
  } catch (error) {
    console.error("Error getting trip history:", error);
    return [];
  }
};

// Helper wrappers
export const saveTrip = async (trip: Trip): Promise<void> => {
  if (!trip.endTime) {
    await saveCurrentTrip(trip);
  } else {
    await saveCompletedTrip(trip);
    await AsyncStorage.removeItem(STORAGE_KEYS.CURRENT_TRIP);
  }
};

// Optional: Add this helper to clear current trip
export const clearCurrentTrip = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.CURRENT_TRIP);
  } catch (error) {
    console.error("Error clearing current trip:", error);
  }
};
