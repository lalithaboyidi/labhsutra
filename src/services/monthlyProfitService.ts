
import { supabase } from "../lib/supabase";

export interface MonthlyProfitSummary {
  month: number;
  year: number;
  revenue: number;
  purchaseCost: number | null;
  profit: number | null;
  totalItems: number;
  incompleteCostItems: number;
  isCostComplete: boolean;
}

export async function getMonthlyProfit(
  year: number,
  month: number
): Promise<MonthlyProfitSummary> {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    month < 0 ||
    month > 11
  ) {
    throw new Error("Invalid month or year.");
  }

  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 1);

  const { data: shop, error: shopError } = await supabase
    .from("shops")
    .select("id")
    .single();

  if (shopError) {
    throw new Error(`Unable to identify shop: ${shopError.message}`);
  }

  let allItems: {
    quantity: number;
    line_total: number;
    unit_cost: number | null;
  }[] = [];

  // Fetch records in batches to avoid the default 1,000-row limit.
  const pageSize = 1000;
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("bill_items")
      .select("quantity, line_total, unit_cost")
      .eq("shop_id", shop.id)
      .gte("created_at", start.toISOString())
      .lt("created_at", end.toISOString())
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error(`Unable to fetch monthly sales: ${error.message}`);
    }

    const page = data ?? [];
    allItems = allItems.concat(page);

    if (page.length < pageSize) break;

    offset += pageSize;
  }

  let revenue = 0;
  let purchaseCost = 0;
  let incompleteCostItems = 0;

  for (const item of allItems) {
    const quantity = Number(item.quantity);
    const lineTotal = Number(item.line_total);

    const unitCost =
      item.unit_cost === null || item.unit_cost === undefined
        ? null
        : Number(item.unit_cost);

    if (
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      !Number.isFinite(lineTotal)
    ) {
      throw new Error("Invalid billing data found.");
    }

    revenue += lineTotal;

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
    month,
    year,
    revenue,
    purchaseCost: isCostComplete ? purchaseCost : null,
    profit: isCostComplete ? revenue - purchaseCost : null,
    totalItems: allItems.length,
    incompleteCostItems,
    isCostComplete,
  };
}
