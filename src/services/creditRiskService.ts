
import type { LedgerCustomer, LedgerTransaction } from "./ledgerService";

export const DEFAULT_CREDIT_LIMIT = 1000;
export const CREDIT_RISK_DAYS = 30;

export type CreditRiskLevel = "high" | "safe";

export type CreditRiskCustomer = LedgerCustomer & {
  riskLevel: CreditRiskLevel;
  riskReasons: string[];
  overdueAmount: number;
  oldestUnpaidDate: string | null;
};

export function calculateCreditRisk(
  customers: LedgerCustomer[],
  transactions: LedgerTransaction[],
  creditLimit = DEFAULT_CREDIT_LIMIT,
  riskDays = CREDIT_RISK_DAYS,
  asOf = new Date()
): CreditRiskCustomer[] {
  const transactionsByCustomer = new Map<
    string,
    LedgerTransaction[]
  >();

  for (const transaction of transactions) {
    const existing =
      transactionsByCustomer.get(transaction.customer_id) ?? [];

    existing.push(transaction);
    transactionsByCustomer.set(transaction.customer_id, existing);
  }

  return customers.map((customer) => {
    const customerTransactions = [
      ...(transactionsByCustomer.get(customer.id) ?? []),
    ].sort(
      (a, b) =>
        new Date(a.created_at).getTime() -
        new Date(b.created_at).getTime()
    );

    // Track outstanding credits in chronological order.
    const unpaidCredits: {
      amount: number;
      createdAt: string;
    }[] = [];

    for (const transaction of customerTransactions) {
      const amount = Number(transaction.amount);

      if (!Number.isFinite(amount) || amount <= 0) continue;

      if (transaction.type === "credit") {
        unpaidCredits.push({
          amount,
          createdAt: transaction.created_at,
        });
      } else if (transaction.type === "payment") {
        let remainingPayment = amount;

        // Apply payment to the oldest unpaid credit first.
        for (const credit of unpaidCredits) {
          if (remainingPayment <= 0) break;

          const paid = Math.min(credit.amount, remainingPayment);

          credit.amount -= paid;
          remainingPayment -= paid;
        }
      }
    }

    const remainingCredits = unpaidCredits.filter(
      (credit) => credit.amount > 0
    );

    const overdueCredits = remainingCredits.filter((credit) => {
      const ageInDays =
        (asOf.getTime() - new Date(credit.createdAt).getTime()) /
        (1000 * 60 * 60 * 24);

      return ageInDays >= riskDays;
    });

    const overdueAmount = overdueCredits.reduce(
      (total, credit) => total + credit.amount,
      0
    );

    const oldestUnpaidDate =
      remainingCredits[0]?.createdAt ?? null;

    const riskReasons: string[] = [];

    if (customer.outstanding > creditLimit) {
      riskReasons.push(`Outstanding exceeds ₹${creditLimit}`);
    }

    if (overdueAmount > 0) {
      riskReasons.push(`${riskDays}+ days overdue`);
    }

    return {
      ...customer,
      riskLevel: riskReasons.length > 0 ? "high" : "safe",
      riskReasons,
      overdueAmount,
      oldestUnpaidDate,
    };
  });
}
