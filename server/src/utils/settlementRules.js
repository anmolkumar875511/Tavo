import { fromCents, toCents } from './money.js';

// Net balance per person in cents. Positive: should receive. Negative: should pay.
// Payments already made count too: the payer owes less, the receiver is owed less.
export const computeBalances = ({ expenses, settlements = [], memberIds }) => {
  const balances = new Map(memberIds.map((id) => [String(id), 0]));
  const add = (id, cents) => balances.set(String(id), (balances.get(String(id)) ?? 0) + cents);

  for (const expense of expenses) {
    add(expense.paidBy, toCents(expense.amount));
    for (const split of expense.splitAmong) add(split.userId, -toCents(split.share));
  }
  for (const payment of settlements) {
    add(payment.fromUserId, toCents(payment.amount));
    add(payment.toUserId, -toCents(payment.amount));
  }
  return balances;
};

// Greedy: the biggest debtor pays the biggest creditor, as much as either can. Fewest payments.
export const suggestPayments = (balances) => {
  const debtors = [];
  const creditors = [];
  for (const [id, cents] of balances) {
    if (cents < 0) debtors.push({ id, cents: -cents });
    else if (cents > 0) creditors.push({ id, cents });
  }
  const biggest = (a, b) => b.cents - a.cents || a.id.localeCompare(b.id);

  const payments = [];
  while (debtors.length && creditors.length) {
    debtors.sort(biggest);
    creditors.sort(biggest);
    const [debtor, creditor] = [debtors[0], creditors[0]];
    const pay = Math.min(debtor.cents, creditor.cents);
    payments.push({ fromUserId: debtor.id, toUserId: creditor.id, amount: fromCents(pay) });
    debtor.cents -= pay;
    creditor.cents -= pay;
    if (debtor.cents === 0) debtors.shift();
    if (creditor.cents === 0) creditors.shift();
  }
  return payments;
};
