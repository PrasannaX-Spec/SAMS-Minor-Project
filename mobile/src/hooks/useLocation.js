import { useState } from 'react';
import { Platform } from 'react-native';

let Location;
try {
  Location = require('expo-location');
} catch {
  Location = null;
}

const getBrowserPosition = (options) =>
  new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('GPS service unavailable in this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });

export const useLocation = () => {
  const [coords, setCoords] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const getCurrentLocation = async () => {
    setLoading(true);
    setError(null);

    // On web, use navigator.geolocation directly with fast timeouts & indoor Wi-Fi/cell fallback
    if (Platform.OS === 'web' || !Location) {
      try {
        let pos;
        try {
          pos = await getBrowserPosition({
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 60000,
          });
        } catch (highAccErr) {
          // If GPS satellite lock times out indoors (code 3) or is unavailable (code 2),
          // fall back immediately to fast network/Wi-Fi location (never hang).
          if (highAccErr?.code === 1) {
            throw new Error('Location permission was denied. Please allow location access in your browser.');
          }
          pos = await getBrowserPosition({
            enableHighAccuracy: false,
            timeout: 6000,
            maximumAge: 120000,
          });
        }

        const locationData = {
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
          accuracy: pos.coords.accuracy,
        };
        setCoords(locationData);
        setLoading(false);
        return locationData;
      } catch (err) {
        const errMsg =
          err?.code === 1
            ? 'Location permission was denied. Please allow location access in your browser.'
            : err?.message || 'Unable to acquire GPS location. Please turn on device Location/GPS.';
        setError(errMsg);
        setLoading(false);
        throw new Error(errMsg);
      }
    }

    // Native iOS / Android path
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        const errMsg = 'Location permission was denied. You must grant GPS permission to verify attendance check-in/out and emergency alerts.';
        setError(errMsg);
        setLoading(false);
        throw new Error(errMsg);
      }

      const isEnabled = await Location.hasServicesEnabledAsync();
      if (!isEnabled) {
        const errMsg = 'Device GPS / Location Services are turned off. Please turn on GPS on your device.';
        setError(errMsg);
        setLoading(false);
        throw new Error(errMsg);
      }

      let loc;
      try {
        loc = await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          new Promise((_, reject) => setTimeout(() => reject(new Error('GPS_TIMEOUT')), 8000)),
        ]);
      } catch {
        loc = await Location.getLastKnownPositionAsync();
        if (!loc) {
          throw new Error('Unable to acquire GPS lock. Please step near a window or retry.');
        }
      }

      const locationData = {
        latitude: Number(loc.coords.latitude.toFixed(6)),
        longitude: Number(loc.coords.longitude.toFixed(6)),
        accuracy: loc.coords.accuracy,
      };

      setCoords(locationData);
      setLoading(false);
      return locationData;
    } catch (err) {
      const errMsg = err.message || 'Failed to determine GPS location.';
      setError(errMsg);
      setLoading(false);
      throw new Error(errMsg);
    }
  };

  return { coords, loading, error, getCurrentLocation, setError };
};
