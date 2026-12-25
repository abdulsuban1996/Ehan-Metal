-- Milestone 5: customer dues, supplier purchases/payables, all callable by service role only.

create or replace function public.record_customer_payment(
  p_customer_id uuid, p_amount numeric, p_method text, p_note text, p_order_id uuid, p_user_id uuid
) returns void language plpgsql security definer set search_path = public as $$
declare v_due numeric; v_pid uuid;
begin
  if p_amount is null or p_amount <= 0 then raise exception 'টাকার পরিমাণ সঠিক নয়।'; end if;
  select b.due into v_due from customer_balances b where b.customer_id = p_customer_id;
  if v_due is null then raise exception 'কাস্টমার পাওয়া যায়নি।'; end if;
  if p_amount > v_due then raise exception 'বাকির (৳%) চেয়ে বেশি টাকা নেওয়া যাবে না।', v_due; end if;
  insert into payments (customer_id, order_id, amount, method, note, received_by)
    values (p_customer_id, p_order_id, p_amount,
            case when p_method in ('cash','bkash','bank') then p_method else 'cash' end, nullif(trim(p_note),''), p_user_id)
    returning id into v_pid;
  if p_order_id is not null then
    insert into payment_allocations (payment_id, order_id, amount) values (v_pid, p_order_id, p_amount);
  end if;
end $$;

create or replace function public.create_purchase(
  p_supplier_id uuid, p_date date, p_items jsonb, p_paid numeric, p_method text, p_note text,
  p_update_cost boolean, p_user_id uuid
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_item jsonb; v_qty int; v_cost numeric(12,2); v_total numeric(12,2) := 0; v_pid uuid;
begin
  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'অন্তত একটি পণ্য যোগ করুন।'; end if;
  p_paid := greatest(coalesce(p_paid,0),0);
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::int; v_cost := (v_item->>'cost_price')::numeric;
    if v_qty is null or v_qty < 1 or v_cost is null or v_cost < 0 then raise exception 'পরিমাণ বা ক্রয়মূল্য সঠিক নয়।'; end if;
    v_total := v_total + v_qty * v_cost;
  end loop;
  if p_paid > v_total then raise exception 'পরিশোধ মোটের চেয়ে বেশি হতে পারে না।'; end if;

  insert into purchases (supplier_id, purchase_date, total, paid_amount, status, note, created_by)
    values (p_supplier_id, coalesce(p_date, current_date), v_total, p_paid, 'active', nullif(trim(p_note),''), p_user_id)
    returning id into v_pid;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::int; v_cost := (v_item->>'cost_price')::numeric;
    insert into purchase_items (purchase_id, product_id, quantity, cost_price)
      values (v_pid, (v_item->>'product_id')::uuid, v_qty, v_cost);
    update products set stock = stock + v_qty,
      cost_price = case when p_update_cost then v_cost else cost_price end
      where id = (v_item->>'product_id')::uuid;
    if not found then raise exception 'একটি পণ্য পাওয়া যায়নি।'; end if;
    insert into inventory_movements (product_id, change, reason, created_by)
      values ((v_item->>'product_id')::uuid, v_qty, 'purchase', p_user_id);
  end loop;

  if p_paid > 0 then
    insert into supplier_payments (supplier_id, purchase_id, amount, method, note)
      values (p_supplier_id, v_pid, p_paid, p_method, 'ক্রয়ের সময় পরিশোধ');
  end if;
  return v_pid;
end $$;

create or replace function public.cancel_purchase(p_purchase_id uuid, p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_status text; r record; v_stock int;
begin
  select status into v_status from purchases where id = p_purchase_id for update;
  if v_status is null then raise exception 'ক্রয় পাওয়া যায়নি।'; end if;
  if v_status = 'cancelled' then return; end if;
  for r in select product_id, quantity from purchase_items where purchase_id = p_purchase_id loop
    select stock into v_stock from products where id = r.product_id for update;
    if v_stock < r.quantity then
      raise exception 'এই ক্রয়ের কিছু পণ্য ইতিমধ্যে বিক্রি হয়ে গেছে, তাই বাতিল করা যাচ্ছে না।';
    end if;
    update products set stock = stock - r.quantity where id = r.product_id;
    insert into inventory_movements (product_id, change, reason, created_by)
      values (r.product_id, -r.quantity, 'purchase_cancel', p_user_id);
  end loop;
  update purchases set status = 'cancelled' where id = p_purchase_id;
end $$;

create or replace function public.record_supplier_payment(
  p_supplier_id uuid, p_amount numeric, p_method text, p_note text
) returns void language plpgsql security definer set search_path = public as $$
declare v_pay numeric;
begin
  if p_amount is null or p_amount <= 0 then raise exception 'টাকার পরিমাণ সঠিক নয়।'; end if;
  select b.payable into v_pay from supplier_balances b where b.supplier_id = p_supplier_id;
  if v_pay is null then raise exception 'সাপ্লায়ার পাওয়া যায়নি।'; end if;
  if p_amount > v_pay then raise exception 'পাওনার (৳%) চেয়ে বেশি পরিশোধ করা যাবে না।', v_pay; end if;
  insert into supplier_payments (supplier_id, amount, method, note)
    values (p_supplier_id, p_amount, nullif(trim(p_method),''), nullif(trim(p_note),''));
end $$;

revoke execute on function public.record_customer_payment(uuid, numeric, text, text, uuid, uuid) from public, anon, authenticated;
revoke execute on function public.create_purchase(uuid, date, jsonb, numeric, text, text, boolean, uuid) from public, anon, authenticated;
revoke execute on function public.cancel_purchase(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.record_supplier_payment(uuid, numeric, text, text) from public, anon, authenticated;
grant execute on function public.record_customer_payment(uuid, numeric, text, text, uuid, uuid) to service_role;
grant execute on function public.create_purchase(uuid, date, jsonb, numeric, text, text, boolean, uuid) to service_role;
grant execute on function public.cancel_purchase(uuid, uuid) to service_role;
grant execute on function public.record_supplier_payment(uuid, numeric, text, text) to service_role;
