-- Milestone 3: transactional order placement (PRD section 10).
-- Called only from server code with the service role. Prices, names and delivery charge are
-- read from the database, never trusted from the client.

update settings set value = value || '{"inside_district":"ঢাকা"}'::jsonb where key = 'delivery';

create or replace function public.place_order(
  p_items jsonb,            -- [{"product_id": "...", "quantity": 2}, ...]
  p_name text, p_phone text, p_district text, p_area text, p_address text, p_note text,
  p_user_id uuid default null
) returns table (order_no text, public_token uuid)
language plpgsql security definer set search_path = public as $$
declare
  v_item jsonb;
  v_prod products%rowtype;
  v_qty int;
  v_subtotal numeric(12,2) := 0;
  v_delivery numeric(12,2);
  v_cfg jsonb;
  v_order orders%rowtype;
  v_price numeric(12,2);
  v_ids uuid[];
begin
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'কার্ট খালি। অন্তত একটি পণ্য যোগ করুন।';
  end if;

  -- lock the products in a stable order to avoid deadlocks
  select array_agg(distinct (e->>'product_id')::uuid order by (e->>'product_id')::uuid)
    into v_ids from jsonb_array_elements(p_items) e;
  perform 1 from products where id = any (v_ids) order by id for update;

  -- validate stock and total
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::int;
    if v_qty is null or v_qty < 1 or v_qty > 100 then
      raise exception 'পরিমাণ সঠিক নয়।';
    end if;
    select * into v_prod from products where id = (v_item->>'product_id')::uuid and is_active;
    if not found then
      raise exception 'একটি পণ্য আর পাওয়া যাচ্ছে না। কার্ট আপডেট করে আবার চেষ্টা করুন।';
    end if;
    if v_prod.stock < v_qty then
      raise exception '"%" এর স্টক যথেষ্ট নেই (আছে % টি)। পরিমাণ কমিয়ে আবার চেষ্টা করুন।', v_prod.name, v_prod.stock;
    end if;
    v_subtotal := v_subtotal + coalesce(v_prod.sale_price, v_prod.price) * v_qty;
  end loop;

  select value into v_cfg from settings where key = 'delivery';
  v_delivery := case when p_district = coalesce(v_cfg->>'inside_district', 'ঢাকা')
    then coalesce((v_cfg->>'inside_city')::numeric, 100)
    else coalesce((v_cfg->>'outside_city')::numeric, 200) end;
  if (v_cfg->>'free_above') is not null and v_subtotal >= (v_cfg->>'free_above')::numeric then
    v_delivery := 0;
  end if;

  insert into orders (user_id, customer_name, phone, district, area, address, note,
                      subtotal, delivery_charge, total, due_amount, payment_method, status, source)
  values (p_user_id, p_name, p_phone, p_district, p_area, p_address, p_note,
          v_subtotal, v_delivery, v_subtotal + v_delivery, v_subtotal + v_delivery, 'cod', 'new', 'web')
  returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::int;
    select * into v_prod from products where id = (v_item->>'product_id')::uuid;
    v_price := coalesce(v_prod.sale_price, v_prod.price);
    insert into order_items (order_id, product_id, name_snapshot, price_snapshot, cost_snapshot, quantity)
      values (v_order.id, v_prod.id, v_prod.name, v_price, v_prod.cost_price, v_qty);
    update products set stock = stock - v_qty where id = v_prod.id;
    insert into inventory_movements (product_id, change, reason, order_id, created_by)
      values (v_prod.id, -v_qty, 'sale', v_order.id, p_user_id);
  end loop;

  insert into order_status_log (order_id, status, changed_by) values (v_order.id, 'new', p_user_id);

  return query select v_order.order_no, v_order.public_token;
end $$;

revoke execute on function public.place_order(jsonb, text, text, text, text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.place_order(jsonb, text, text, text, text, text, text, uuid) to service_role;

-- Cancelling an order returns its stock (called from admin server code).
create or replace function public.cancel_order(p_order_id uuid, p_user_id uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_status order_status; r record;
begin
  select status into v_status from orders where id = p_order_id for update;
  if v_status is null then raise exception 'অর্ডার পাওয়া যায়নি।'; end if;
  if v_status = 'cancelled' then return; end if;
  for r in select product_id, quantity from order_items where order_id = p_order_id and product_id is not null loop
    update products set stock = stock + r.quantity where id = r.product_id;
    insert into inventory_movements (product_id, change, reason, order_id, created_by)
      values (r.product_id, r.quantity, 'cancel', p_order_id, p_user_id);
  end loop;
  update orders set status = 'cancelled' where id = p_order_id;
  insert into order_status_log (order_id, status, changed_by) values (p_order_id, 'cancelled', p_user_id);
end $$;

revoke execute on function public.cancel_order(uuid, uuid) from public, anon, authenticated;
grant execute on function public.cancel_order(uuid, uuid) to service_role;
