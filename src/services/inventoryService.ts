
import { supabase } from "../lib/supabase";

export type InventoryProduct = {
  id: string;
  name: string;
  category: string | null;
  quantity: number;
  reorder_level: number;
  unit_price: number;
  average_cost: number | null;
  created_at: string;
  is_active: boolean;
  expiry_date: string | null;
};

export async function getInventoryProducts() {
  const { data, error } = await supabase
    .from("products")
    .select("id, name, category, quantity, reorder_level, unit_price, average_cost, created_at, is_active, expiry_date")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((product) => ({
    ...product,
    quantity: Number(product.quantity),
    reorder_level: Number(product.reorder_level),
    unit_price: Number(product.unit_price),
    average_cost: product.average_cost == null ? null : Number(product.average_cost),
  })) as InventoryProduct[];
}

export async function getArchivedInventoryProducts() {
  const { data, error } = await supabase
    .from("products")
    .select("id, name, category, quantity, reorder_level, unit_price, average_cost, created_at, is_active, expiry_date")
    .eq("is_active", false)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data ?? []).map((product) => ({
    ...product,
    quantity: Number(product.quantity),
    reorder_level: Number(product.reorder_level),
    unit_price: Number(product.unit_price),
    average_cost: product.average_cost == null ? null : Number(product.average_cost),
  })) as InventoryProduct[];
}

export async function createInventoryProduct(product: {
  name: string;
  category: string;
  quantity: number;
  reorderLevel: number;
  unitPrice: number;
  unitCost?: number;
  expiryDate?: string;
}) {
  const { data, error } = await supabase.rpc("create_product_with_cost", {
    p_name: product.name.trim(),
    p_category: product.category.trim() || null,
    p_quantity: product.quantity,
    p_reorder_level: product.reorderLevel,
    p_unit_price: product.unitPrice,
    p_unit_cost: product.unitCost ?? null,
  });

  if (error) throw error;

  if (product.expiryDate && data) {
    const { error: expiryError } = await supabase
      .from("products")
      .update({ expiry_date: product.expiryDate })
      .eq("id", data);

    if (expiryError) throw expiryError;
  }

  return data;
}

export async function updateInventoryProduct(
  productId: string,
  product: {
    name: string;
    category: string;
    reorderLevel: number;
    unitPrice: number;
    expiryDate?: string;
  }
) {
  const { data, error } = await supabase
    .from("products")
    .update({
      name: product.name.trim(),
      category: product.category.trim() || null,
      reorder_level: product.reorderLevel,
      unit_price: product.unitPrice,
      expiry_date: product.expiryDate || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", productId)
    .eq("is_active", true)
    .select("id")
    .single();

  if (error) throw error;
  return data;
}

export async function archiveInventoryProduct(productId: string) {
  const { data, error } = await supabase
    .from("products")
    .update({
      is_active: false,
      updated_at: new Date().toISOString(),
    })
    .eq("id", productId)
    .eq("is_active", true)
    .select("id")
    .single();

  if (error) throw error;
  return data;
}

export async function restoreInventoryProduct(productId: string) {
  const { data, error } = await supabase
    .from("products")
    .update({
      is_active: true,
      updated_at: new Date().toISOString(),
    })
    .eq("id", productId)
    .eq("is_active", false)
    .select("id")
    .single();

  if (error) throw error;
  return data;
}

export async function setProductAverageCost(
  productId: string,
  unitCost: number
) {
  const { data, error } = await supabase.rpc("set_product_average_cost", {
    p_product_id: productId,
    p_unit_cost: unitCost,
  });

  if (error) throw error;
  return data;
}

export async function recordInventoryMovement(movement: {
  productId: string;
  movementType: "stock_in" | "stock_out" | "adjustment";
  quantityDelta: number;
  note?: string;
  unitCost?: number;
}) {
  const { data, error } = await supabase.rpc(
    "record_inventory_movement_with_cost",
    {
      p_product_id: movement.productId,
      p_movement_type: movement.movementType,
      p_quantity_delta: movement.quantityDelta,
      p_note: movement.note?.trim() || null,
      p_unit_cost: movement.unitCost ?? null,
    }
  );

  if (error) throw error;
  return data;
}
