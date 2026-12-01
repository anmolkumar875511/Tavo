const VERBS = { created: 'added', updated: 'edited', deleted: 'removed' };
const NOUNS = {
  destination: 'a destination',
  activity: 'an activity',
  expense: 'an expense',
  trip: 'the trip details',
};
const PLURALS = { destination: 'the destinations', activity: 'activities' };

// Turns a change event into a short sentence, e.g. "Ana added an activity"
export const describeChange = ({ by, entity, action }) => {
  if (entity === 'member') return `${by.name} joined the trip`;
  if (action === 'reordered') return `${by.name} reordered ${PLURALS[entity] ?? entity}`;
  return `${by.name} ${VERBS[action] ?? action} ${NOUNS[entity] ?? entity}`;
};
