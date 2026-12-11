// Who counts as calling staff (tele-calling / counselling).
// Only these people see call numbers in the roster and reports; trainers,
// developers, marketing etc. don't make calls, so "0 calls" for them is noise.
//
// Someone is calling staff when their department / designation / role
// mentions tele-calling or counselling, OR they made calls recently (so people
// like managers who actually call are included automatically).

const CALLING_RE = /tele\s*-?\s*call|telecall|caller|calling|counsel|councel|counsl/i;

export function isCallingRole(person = {}) {
  const fields = [person.department, person.designation, person.role, person.displayName]
    .filter(Boolean)
    .join(' ');
  return CALLING_RE.test(fields);
}

/** recentCallerIds: Set of user ids with calls in the last ~30 days. */
export function isCallingStaff(person = {}, recentCallerIds = new Set()) {
  return isCallingRole(person) || recentCallerIds.has(String(person._id || person.id || ''));
}
