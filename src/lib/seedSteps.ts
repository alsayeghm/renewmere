import type { SupabaseClient } from "@supabase/supabase-js";
import { REVIEW_KEY } from "@/lib/catalogue";
import { renderStepWaitingEmail, sendEmail } from "@/lib/email";
import { templateFor } from "@/lib/stepTemplates";

/**
 * Creates the checklist for every purchased item on an order from the step
 * templates, so a paid order is never an empty project. Idempotent: items that
 * already have steps are skipped (webhooks can be delivered more than once).
 * Returns the item titles that had no template (should be none — only
 * templated products are sellable).
 */
export async function seedStepsForOrder(admin: SupabaseClient, orderId: string): Promise<string[]> {
  const { data: order } = await admin.from("orders").select("user_id").eq("id", orderId).single();
  const { data: items } = await admin
    .from("order_items")
    .select("id, item_key, title, module_name, order_item_steps(id)")
    .eq("order_id", orderId);

  let customerEmail: string | null = null;
  if (order?.user_id) {
    const { data: u } = await admin.auth.admin.getUserById(order.user_id);
    customerEmail = u.user?.email ?? null;
  }

  const untemplated: string[] = [];
  for (const item of items ?? []) {
    if ((item.order_item_steps ?? []).length > 0) continue;
    const template = templateFor(item.item_key);
    if (!template) {
      untemplated.push(item.title);
      continue;
    }
    const holdAll = item.item_key === REVIEW_KEY;
    const rows = template.map((t, position) => ({
      order_item_id: item.id,
      position,
      title: t.title,
      description: t.description,
      customer_prompt: t.customer_prompt ?? null,
      status: position === 0 && !holdAll ? (t.customer_prompt ? "waiting_on_customer" : "in_progress") : "not_started",
    }));
    const { error } = await admin.from("order_item_steps").insert(rows);
    if (error) {
      untemplated.push(`${item.title} (insert failed)`);
      continue;
    }
    if (!holdAll) {
      await admin.from("order_items").update({ fulfillment_status: "in_progress" }).eq("id", item.id);
    }
    const first = rows[0];
    if (first.status === "waiting_on_customer" && customerEmail) {
      await sendEmail(customerEmail, "We need something from you — Renewmere", {
        html: renderStepWaitingEmail({
          itemTitle: item.title,
          moduleName: item.module_name,
          stepTitle: first.title,
          customerPrompt: first.customer_prompt!,
        }),
      });
    }
  }
  return untemplated;
}
