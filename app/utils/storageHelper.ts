import AsyncStorage from '@react-native-async-storage/async-storage';
import { Trip } from '@/types';

const STORAGE_KEYS = {
  CURRENT_TRIP: '@transport_survey_current_trip',
  TRIP_HISTORY: '@transport_survey_trip_history',
};

export const saveCurrentTrip = async (trip: Trip): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.CURRENT_TRIP, JSON.stringify(trip));
  } catch (error) {
    console.error('Error saving current trip:', error);
  }
};

export const getCurrentTrip = (): Trip | null => {
  try {
    const tripJson = AsyncStorage.getItem(STORAGE_KEYS.CURRENT_TRIP);
    return tripJson ? JSON.parse(tripJson) : null;
  } catch (error) {
    console.error('Error getting current trip:', error);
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
    history.push(trip);
    await AsyncStorage.setItem(STORAGE_KEYS.TRIP_HISTORY, JSON.stringify(history));
  } catch (error) {
    console.error('Error saving completed trip:', error);
  }
};

export const getTripHistory = async (): Promise<Trip[]> => {
  try {
    const historyJson = await AsyncStorage.getItem(STORAGE_KEYS.TRIP_HISTORY);
    return historyJson ? JSON.parse(historyJson) : [];
  } catch (error) {
    console.error('Error getting trip history:', error);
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