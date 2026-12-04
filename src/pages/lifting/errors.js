// The shared api layer rejects with UnifiedAPIError: the server's JSON is in e.data (and e.originalError.response),
// not e.response. These read it either way, so the real reason ("fill in X", "needs a permit") reaches the user.
export const errData = (e) => (e && ((e.response && e.response.data) || e.data || (e.originalError && e.originalError.response && e.originalError.response.data))) || {};

// Offline = the request never reached the server (no reply at all), not "the server said no".
export const isOffline = (e) => (typeof navigator !== 'undefined' && navigator.onLine === false)
  || !!(e && (e.isNetworkError || e.isTimeoutError))
  || !(e && (e.response || e.data || (e.originalError && e.originalError.response)));
