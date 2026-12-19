
import { supabase } from "../lib/supabase";

export interface DailyProfitSummary {
  revenue: number;
  purchaseCost: number | null;
  profit: number | null;
  totalItems: number;
  incompleteCostItems: number;
  isCostComplete: boolean;
}

/**
 * Calculates daily revenue, purchase cost and actual profit.
 *
 * Revenue = Sum of bill_items.line_total
 * Purchase Cost = Sum of quantity × unit_cost
 * Profit = Revenue - Purchase Cost
 *
 * If any item's purchase cost is missing or invalid,
 * purchase cost and profit are returned as null.
 */
export async function getDailyProfit(
  date: Date = new Date()
): Promise<DailyProfitSummary> {
  // Calculate the selected day's local date boundaries.
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  // Get the current shop ID using the existing project pattern.
  const { data: shop, error: shopError } = await supabase
    .from("shops")
    .select("id")
    .single();

  if (shopError) {
    throw new Error(`Unable to identify shop: ${shopError.message}`);
  }

  // Fetch actual billing records and historical purchase-cost snapshots.
  const { data: items, error } = await supabase
    .from("bill_items")
    .select("quantity, line_total, unit_cost")
    .eq("shop_id", shop.id)
    .gte("created_at", start.toISOString())
    .lt("created_at", end.toISOString());

  if (error) {
    throw new Error(`Unable to fetch daily sales: ${error.message}`);
  }

  const billItems = items ?? [];

  let revenue = 0;
  let purchaseCost = 0;
  let incompleteCostItems = 0;

  for (const item of billItems) {
    const quantity = Number(item.quantity);
    const lineTotal = Number(item.line_total);
    const unitCost =
      item.unit_cost === null || item.unit_cost === undefined
        ? null
        : Number(item.unit_cost);

    if (!Number.isFinite(quantity) || !Number.isFinite(lineTotal)) {
      throw new Error("Invalid quantity or sales amount in billing data.");
    }

    revenue += lineTotal;

    // Never assume a missing or invalid purchase cost is zero.
    if (
      unitCost === null ||
      !Number.isFinite(unitCost) ||
      unitCost < 0
    ) {
      incompleteCostItems++;
      continue;
    }

    purchaseCost += quantity * unitCost;
  }

  const isCostComplete = incompleteCostItems === 0;

  return {
    revenue,
    purchaseCost: isCostComplete ? purchaseCost : null,
    profit: isCostComplete ? revenue - purchaseCost : null,
    totalItems: billItems.length,
    incompleteCostItems,
    isCostComplete,
  };
}
