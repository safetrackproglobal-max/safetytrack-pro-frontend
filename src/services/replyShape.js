// A reply that is missing the parts a page needs (a proxy error page, a half-deployed server) is treated as a failed
// request, so the page shows its normal error message instead of falling over.
export const INCOMPLETE = 'The server sent an incomplete reply. Please reload the page in a moment.';

export const needParts = (d, ...keys) => {
  if (!d || typeof d !== 'object' || keys.some((k) => k.split('.').reduce((o, p) => (o == null ? undefined : o[p]), d) == null)) throw new Error(INCOMPLETE);
  return d;
};
