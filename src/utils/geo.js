// Great-circle distance in metres between two coordinates.
export const distanceMeters = (lat1, lon1, lat2, lon2) => {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Returns { workplace, distance } for the nearest active workplace, or null.
export const nearestWorkplace = (workplaces, lat, lon) => {
  let best = null;
  (workplaces || []).forEach((w) => {
    if (w.isActive === false || typeof w.latitude !== 'number' || typeof w.longitude !== 'number') return;
    const distance = distanceMeters(lat, lon, w.latitude, w.longitude);
    if (!best || distance < best.distance) best = { workplace: w, distance };
  });
  return best;
};

export const formatDistance = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`);
