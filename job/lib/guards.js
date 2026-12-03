// Decides whether a source that returned nothing is broken or legitimately empty.
// A source that suddenly returns 0 records is more likely broken than empty, so the old file is kept,
// except right after New Year: the year's files start empty (the House index is per year).
export function suspiciousEmpty({ count, prevCount, prevYear, year }) {
  if (count > 0 || !prevCount) return false;
  if (prevYear && prevYear < year) return false;   // new year: an empty list is expected
  return true;
}
