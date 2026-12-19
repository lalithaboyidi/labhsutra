
import { supabase } from "../lib/supabase";

export type LedgerCustomer = {
  id: string;
  name: string;
  phone: string;
  outstanding: number;
};

export type LedgerTransaction = {
  id: string;
  customer_id: string;
  type: "credit" | "payment";
  amount: number;
  note: string | null;
  created_at: string;
};

export type OverdueReminder = {
  customer_id: string;
  customer_name: string;
  phone: string;
  overdue_amount: number;
  oldest_due_date: string;
  days_overdue: number;
};

async function getShopId(): Promise<string> {
  const { data, error } = await supabase
    .from("shops")
    .select("id")
    .single();

  if (error) throw error;

  return data.id;
}

export async function getLedgerData() {
  const { data: customerRows, error: customerError } = await supabase
    .from("customers")
    .select("id, name, phone, created_at")
    .order("created_at", { ascending: false });

  if (customerError) throw customerError;

  const { data: transactionRows, error: transactionError } = await supabase
    .from("ledger_transactions")
    .select("id, customer_id, type, amount, note, created_at")
    .order("created_at", { ascending: false });

  if (transactionError) throw transactionError;

  const balances = new Map<string, number>();

  for (const transaction of transactionRows ?? []) {
    const amount = Number(transaction.amount);
    const change =
      transaction.type === "credit" ? amount : -amount;

    balances.set(
      transaction.customer_id,
      (balances.get(transaction.customer_id) ?? 0) + change
    );
  }

  const customers: LedgerCustomer[] = (customerRows ?? []).map(
    (customer) => ({
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      outstanding: balances.get(customer.id) ?? 0,
    })
  );

  const transactions: LedgerTransaction[] = (
    transactionRows ?? []
  ).map((transaction) => ({
    ...transaction,
    amount: Number(transaction.amount),
  }));

  return { customers, transactions };
}

export async function addCustomer(name: string, phone: string) {
  const shopId = await getShopId();

  const { data, error } = await supabase
    .from("customers")
    .insert({
      shop_id: shopId,
      name: name.trim(),
      phone: phone.trim(),
    })
    .select("id, name, phone")
    .single();

  if (error) throw error;

  return data;
}

export async function recordLedgerTransaction(data: {
  customerId: string;
  type: "credit" | "payment";
  amount: number;
  note?: string;
}) {
  const { data: transactionId, error } = await supabase.rpc(
    "record_ledger_transaction",
    {
      p_customer_id: data.customerId,
      p_type: data.type,
      p_amount: data.amount,
      p_note: data.note?.trim() || null,
    }
  );

  if (error) throw error;

  return transactionId;
}

export async function getOverdueReminders(): Promise<OverdueReminder[]> {
  const { customers, transactions } = await getLedgerData();

  const now = new Date();
  const overdueReminders: OverdueReminder[] = [];

  for (const customer of customers) {
    const customerTransactions = transactions
      .filter((transaction) => transaction.customer_id === customer.id)
      .sort(
        (a, b) =>
          new Date(a.created_at).getTime() -
          new Date(b.created_at).getTime()
      );

    const creditLots: {
      remaining: number;
      created_at: string;
    }[] = [];

    for (const transaction of customerTransactions) {
      if (transaction.type === "credit") {
        creditLots.push({
          remaining: transaction.amount,
          created_at: transaction.created_at,
        });
      } else {
        let payment = transaction.amount;

        for (const lot of creditLots) {
          if (payment <= 0) break;

          const used = Math.min(lot.remaining, payment);
          lot.remaining -= used;
          payment -= used;
        }
      }
    }

    const overdueLots = creditLots.filter((lot) => {
      const age =
        now.getTime() - new Date(lot.created_at).getTime();

      return (
        age >= 15 * 24 * 60 * 60 * 1000 &&
        lot.remaining > 0
      );
    });

    const overdueAmount = overdueLots.reduce(
      (total, lot) => total + lot.remaining,
      0
    );

    if (overdueAmount > 0) {
      const oldest = overdueLots[0];

      const daysOverdue = Math.floor(
        (now.getTime() - new Date(oldest.created_at).getTime()) /
          (24 * 60 * 60 * 1000)
      );

      overdueReminders.push({
        customer_id: customer.id,
        customer_name: customer.name,
        phone: customer.phone,
        overdue_amount: overdueAmount,
        oldest_due_date: oldest.created_at,
        days_overdue: daysOverdue,
      });
    }
  }

  return overdueReminders.sort(
    (a, b) => b.overdue_amount - a.overdue_amount
  );
}
