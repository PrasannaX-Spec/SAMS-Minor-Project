/**
 * Input validators
 */
export const isValidEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
};

export const isValidCoordinates = (lat, lng) => {
  const numLat = parseFloat(lat);
  const numLng = parseFloat(lng);
  return (
    !isNaN(numLat) &&
    !isNaN(numLng) &&
    numLat >= -90 &&
    numLat <= 90 &&
    numLng >= -180 &&
    numLng <= 180
  );
};

export const isValidTimeRange = (startTime, endTime) => {
  if (!startTime || !endTime) return false;
  return startTime < endTime;
};

export const extractApiError = (error, fallbackMessage = 'An error occurred') => {
  if (!error) return fallbackMessage;
  if (error.response?.data) {
    const data = error.response.data;
    if (typeof data === 'string') return data;
    const errObj = data.errors && typeof data.errors === 'object' ? data.errors : data;
    if (errObj.detail) return errObj.detail;
    if (errObj.non_field_errors) {
      return Array.isArray(errObj.non_field_errors)
        ? errObj.non_field_errors.join(' ')
        : errObj.non_field_errors;
    }
    const firstKey = Object.keys(errObj).find((k) => !['success', 'message', 'data'].includes(k));
    if (firstKey && Array.isArray(errObj[firstKey])) {
      return `${firstKey}: ${errObj[firstKey].join(', ')}`;
    }
    if (firstKey && typeof errObj[firstKey] === 'string') {
      return `${firstKey}: ${errObj[firstKey]}`;
    }
    if (data.message) return data.message;
  }
  return error.message || fallbackMessage;
};
