export const expenseView = (e) => ({
  id: e._id.toString(),
  tripId: e.tripId.toString(),
  title: e.title,
  amount: e.amount,
  category: e.category,
  paidBy: e.paidBy.toString(),
  splitAmong: e.splitAmong.map((s) => ({ userId: s.userId.toString(), share: s.share })),
  date: e.date,
  version: e.version,
  createdAt: e.createdAt,
});

export const summaryView = (trip, summary) => ({
  tripId: trip._id.toString(),
  currency: trip.currency,
  ...summary,
});
