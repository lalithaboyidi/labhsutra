import { supabase } from "../lib/supabase";

export type DailyProductDemand = {
  productId: string;
  date: string;
  demand: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

export async function getProductDailyDemand(
  productIds: string[],
  historyDays = 90
): Promise<DailyProductDemand[]> {
  if (productIds.length === 0) return [];

  if (!Number.isInteger(historyDays) || historyDays < 7) {
    throw new Error("History must cover at least 7 days.");
  }

  const { data: shop, error: shopError } = await supabase
    .from("shops")
    .select("id")
    .single();

  if (shopError) throw shopError;
  if (!shop?.id) throw new Error("Shop not found.");

  const today = new Date();
  const endDate = new Date(Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate()
  ));

  const startDate = new Date(
    endDate.getTime() - (historyDays - 1) * DAY_MS
  );

  const { data, error } = await supabase
    .from("bill_items")
    .select("product_id, quantity, created_at")
    .eq("shop_id", shop.id)
    .in("product_id", productIds)
    .gte("created_at", startDate.toISOString())
    .lt(
      "created_at",
      new Date(endDate.getTime() + DAY_MS).toISOString()
    )
    .order("created_at", { ascending: true });

  if (error) throw error;

  const demandMap = new Map<string, number>();

  for (const item of data ?? []) {
    const quantity = Number(item.quantity);

    if (!Number.isFinite(quantity) || quantity < 0) {
      throw new Error("Invalid billing quantity.");
    }

    const date = new Date(item.created_at)
      .toISOString()
      .slice(0, 10);

    const key = `${item.product_id}|${date}`;

    demandMap.set(
      key,
      (demandMap.get(key) ?? 0) + quantity
    );
  }

  const results: DailyProductDemand[] = [];

  for (const productId of productIds) {
    for (let i = 0; i < historyDays; i++) {
      const date = new Date(
        startDate.getTime() + i * DAY_MS
      ).toISOString().slice(0, 10);

      results.push({
        productId,
        date,
        demand: demandMap.get(`${productId}|${date}`) ?? 0
      });
    }
  }

  return results;
}
