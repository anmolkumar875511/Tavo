const VERBS = {
  created: 'added',
  updated: 'edited',
  deleted: 'removed',
  proposed: 'proposed',
  voted: 'voted on',
  approved: 'approved',
};
const NOUNS = {
  destination: 'a destination',
  activity: 'an activity',
  expense: 'an expense',
  trip: 'the trip details',
};
const PLURALS = { destination: 'the destinations', activity: 'activities' };

const ROLE_PHRASES = { editor: 'an editor', viewer: 'a viewer' };

const describeMember = ({ by, action, target, role }, myId) => {
  if (action === 'role') {
    const who = target.id === myId ? 'you' : target.name;
    return `${by.name} made ${who} ${ROLE_PHRASES[role] ?? role}`;
  }
  if (action === 'removed') return `${by.name} removed ${target.name} from the trip`;
  return `${by.name} joined the trip`;
};

// Turns a change event into a short sentence, e.g. "Ana added an activity"
export const describeChange = (event, myId) => {
  const { by, entity, action } = event;
  if (entity === 'member') return describeMember(event, myId);
  if (entity === 'itinerary') return `${by.name} added an AI draft to the plan`;
  if (entity === 'settlement') {
    return action === 'deleted'
      ? `${by.name} undid a payment`
      : `${by.name} marked a payment as settled`;
  }
  if (action === 'reordered') return `${by.name} reordered ${PLURALS[entity] ?? entity}`;
  return `${by.name} ${VERBS[action] ?? action} ${NOUNS[entity] ?? entity}`;
};
