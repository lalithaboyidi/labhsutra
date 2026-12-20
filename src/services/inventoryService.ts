import { supabase } from "../lib/supabase";
import { secureRpc } from "../lib/secureRpc";

export type InventoryProduct = {
  id: string;
  name: string;
  category: string | null;
  quantity: number;
  reorder_level: number;
  unit_price: number;
  created_at: string;
};

export async function getInventoryProducts() {
  const { data, error } = await supabase
    .from("products")
    .select(
      "id, name, category, quantity, reorder_level, unit_price, created_at"
    )
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((product) => ({
    ...product,
    unit_price: Number(product.unit_price),
  })) as InventoryProduct[];
}

export async function createInventoryProduct(product: {
  name: string;
  category: string;
  quantity: number;
  reorderLevel: number;
  unitPrice: number;
}) {
  return secureRpc("create_product", {
    p_name: product.name.trim(),
    p_category: product.category.trim() || null,
    p_quantity: product.quantity,
    p_reorder_level: product.reorderLevel,
    p_unit_price: product.unitPrice,
  });
}

export async function recordInventoryMovement(movement: {
  productId: string;
  movementType: "stock_in" | "stock_out" | "adjustment";
  quantityDelta: number;
  note?: string;
}) {
  return secureRpc("record_inventory_movement", {
    p_product_id: movement.productId,
    p_movement_type: movement.movementType,
    p_quantity_delta: movement.quantityDelta,
    p_note: movement.note?.trim() || null,
  });
}
