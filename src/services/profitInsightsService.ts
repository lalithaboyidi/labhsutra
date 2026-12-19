import { supabase } from "../lib/supabase";

export interface TopSellingProduct {
  product_name: string;
  quantity_sold: number;
  sales_revenue: number;
}

export async function getWeeklyTopProducts(): Promise<TopSellingProduct[]> {
  // Get the authenticated shop's ID.
  const { data: shop, error: shopError } = await supabase
    .from("shops")
    .select("id")
    .single();

  if (shopError) throw shopError;

  // Calculate the rolling seven-day period.
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  // Fetch actual billing items from Supabase.
  const { data, error } = await supabase
    .from("bill_items")
    .select("product_name, quantity, line_total")
    .eq("shop_id", shop.id)
    .gte("created_at", sevenDaysAgo.toISOString());

  if (error) throw error;

  // Aggregate sales by product.
  const totals = new Map<string, TopSellingProduct>();

  for (const item of data ?? []) {
    const name = item.product_name;

    const existing = totals.get(name) ?? {
      product_name: name,
      quantity_sold: 0,
      sales_revenue: 0,
    };

    existing.quantity_sold += Number(item.quantity);
    existing.sales_revenue += Number(item.line_total);

    totals.set(name, existing);
  }

  return Array.from(totals.values())
    .sort((a, b) => b.quantity_sold - a.quantity_sold)
    .slice(0, 10);
}
