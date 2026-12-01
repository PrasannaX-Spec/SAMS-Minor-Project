import { useState } from 'react';
let Location;
try {
  Location = require('expo-location');
} catch {
  Location = null;
}

export const useLocation = () => {
  const [coords, setCoords] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const getCurrentLocation = async () => {
    setLoading(true);
    setError(null);

    if (!Location) {
      // Fallback for web or dev environment without expo-location
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        return new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const locationData = {
                latitude: Number(pos.coords.latitude.toFixed(6)),
                longitude: Number(pos.coords.longitude.toFixed(6)),
                accuracy: pos.coords.accuracy,
              };
              setCoords(locationData);
              setLoading(false);
              resolve(locationData);
            },
            (err) => {
              const errMsg = `GPS Error: ${err.message}`;
              setError(errMsg);
              setLoading(false);
              reject(new Error(errMsg));
            },
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
          );
        });
      }
      const errMsg = 'GPS service unavailable on this device.';
      setError(errMsg);
      setLoading(false);
      throw new Error(errMsg);
    }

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

      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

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
