// app/hooks/useLocationPermission.ts
import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import { Platform, Alert } from 'react-native';

/**
 * Returns:
 *   - `granted`  → true when permission is granted
 *   - `request`  → a function you can call to trigger the permission dialog again
 *   - `error`    → any error message (e.g., user denied)
 */
export const useLocationPermission = () => {
  const [granted, setGranted] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState<boolean>(true);

  const request = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        setGranted(true);
        setError(null);
      } else {
        setGranted(false);
        setError('Permission denied. You need to enable location services.');
      }
    } catch (e) {
      console.error(e);
      setError('Unexpected error while requesting permission.');
    } finally {
      setChecking(false);
    }
  };

  // Run once on mount
  useEffect(() => {
    request();
  }, []);

  // Optional: show a friendly alert when denied
  useEffect(() => {
    if (!granted && error) {
      Alert.alert(
        'Location Permission',
        error,
        [
          {
            text: 'Open Settings',
            onPress: () => Location.openSettings(),
          },
          { text: 'Retry', onPress: request },
        ],
        { cancelable: true }
      );
    }
  }, [granted, error]);

  return { granted, request, error, checking };
};