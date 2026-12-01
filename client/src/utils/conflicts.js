// Overlap and travel warnings sit on the later activity; overload belongs to the whole day
export const indexConflicts = (data) => {
  const byActivity = {};
  const byDay = {};
  for (const conflict of data.conflicts) {
    if (conflict.type === 'overload') {
      (byDay[conflict.day] ??= []).push(conflict);
    } else {
      (byActivity[conflict.activityIds.at(-1)] ??= []).push(conflict);
    }
  }
  return { ...data, byActivity, byDay };
};
