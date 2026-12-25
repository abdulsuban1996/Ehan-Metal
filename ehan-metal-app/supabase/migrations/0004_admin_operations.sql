-- Milestone 4: admin operations. All functions are callable by the service role only.

-- Status flow: new -> confirmed -> processing -> shipped -> delivered; cancelled from any open state.
create or replace function public.set_order_status(p_order_id uuid, p_status order_status, p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_cur order_status;
  flow order_status[] := array['new','confirmed','processing','shipped','delivered']::order_status[];
begin
  select status into v_cur from orders where id = p_order_id for update;
  if v_cur is null then raise exception 'অর্ডার পাওয়া যায়নি।'; end if;
  if v_cur in ('delivered','cancelled') then raise exception 'এই অর্ডারের অবস্থা আর বদলানো যাবে না।'; end if;
  if p_status = 'cancelled' then
    perform cancel_order(p_order_id, p_user_id);
    return;
  end if;
  if array_position(flow, p_status) <= array_position(flow, v_cur) then
    raise exception 'অবস্থা শুধু সামনের দিকে বদলানো যায়।';
  end if;
  update orders set status = p_status where id = p_order_id;
  insert into order_status_log (order_id, status, changed_by) values (p_order_id, p_status, p_user_id);
end $$;

-- Counter / phone sale (memo). Price per line may be overridden by staff.
create or replace function public.create_manual_sale(
  p_items jsonb,            -- [{"product_id":"..","quantity":1,"price":1234}]
  p_customer_id uuid, p_name text, p_phone text, p_address text,
  p_discount numeric, p_paid numeric, p_method text, p_user_id uuid
) returns table (order_id uuid, order_no text)
language plpgsql security definer set search_path = public as $$
declare
  v_item jsonb; v_prod products%rowtype; v_qty int; v_price numeric(12,2);
  v_subtotal numeric(12,2) := 0; v_total numeric(12,2); v_cust uuid := p_customer_id;
  v_order orders%rowtype; v_ids uuid[]; v_due numeric(12,2); v_limit numeric(12,2); v_cur_due numeric(12,2);
begin
  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'অন্তত একটি পণ্য যোগ করুন।'; end if;
  p_discount := greatest(coalesce(p_discount, 0), 0);
  p_paid := greatest(coalesce(p_paid, 0), 0);

  select array_agg(distinct (e->>'product_id')::uuid order by (e->>'product_id')::uuid) into v_ids from jsonb_array_elements(p_items) e;
  perform 1 from products where id = any (v_ids) order by id for update;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::int; v_price := (v_item->>'price')::numeric;
    if v_qty is null or v_qty < 1 or v_price is null or v_price < 0 then raise exception 'পরিমাণ বা দাম সঠিক নয়।'; end if;
    select * into v_prod from products where id = (v_item->>'product_id')::uuid;
    if not found then raise exception 'একটি পণ্য পাওয়া যায়নি।'; end if;
    if v_prod.stock < v_qty then
      raise exception '"%" এর স্টক যথেষ্ট নেই (আছে % টি)।', v_prod.name, v_prod.stock;
    end if;
    v_subtotal := v_subtotal + v_price * v_qty;
  end loop;

  if p_discount > v_subtotal then raise exception 'ছাড় মোট দামের চেয়ে বেশি হতে পারে না।'; end if;
  v_total := v_subtotal - p_discount;
  if p_paid > v_total then raise exception 'জমা টাকা মোট দামের চেয়ে বেশি হতে পারে না।'; end if;
  v_due := v_total - p_paid;

  if v_cust is null and (coalesce(trim(p_name),'') <> '') then
    insert into customers (name, phone, address) values (trim(p_name), nullif(trim(p_phone),''), nullif(trim(p_address),''))
      returning id into v_cust;
  end if;
  if v_due > 0 and v_cust is null then raise exception 'বাকি রাখতে হলে কাস্টমার বেছে নিন বা নাম দিন।'; end if;

  if v_due > 0 then
    select due_limit into v_limit from customers where id = v_cust;
    select due into v_cur_due from customer_balances where customer_id = v_cust;
    if v_limit is not null and coalesce(v_cur_due,0) + v_due > v_limit then
      raise exception 'বাকির সীমা (৳%) ছাড়িয়ে যাচ্ছে। মালিকের অনুমতি লাগবে।', v_limit;
    end if;
  end if;

  insert into orders (user_id, customer_id, customer_name, phone, subtotal, discount, delivery_charge, total,
                      paid_amount, due_amount, payment_method, status, source)
  values (null, v_cust, coalesce(nullif(trim(p_name),''), 'ওয়াক-ইন কাস্টমার'), coalesce(nullif(trim(p_phone),''), '-'),
          v_subtotal, p_discount, 0, v_total, p_paid, v_due, coalesce(p_method,'cash'), 'delivered', 'manual')
  returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::int; v_price := (v_item->>'price')::numeric;
    select * into v_prod from products where id = (v_item->>'product_id')::uuid;
    insert into order_items (order_id, product_id, name_snapshot, price_snapshot, cost_snapshot, quantity)
      values (v_order.id, v_prod.id, v_prod.name, v_price, v_prod.cost_price, v_qty);
    update products set stock = stock - v_qty where id = v_prod.id;
    insert into inventory_movements (product_id, change, reason, order_id, created_by)
      values (v_prod.id, -v_qty, 'sale', v_order.id, p_user_id);
  end loop;

  if p_paid > 0 and v_cust is not null then
    insert into payments (customer_id, order_id, amount, method, received_by)
      values (v_cust, v_order.id, p_paid, case when p_method in ('cash','bkash','bank') then p_method else 'cash' end, p_user_id);
  end if;
  insert into order_status_log (order_id, status, changed_by) values (v_order.id, 'delivered', p_user_id);

  return query select v_order.id, v_order.order_no;
end $$;

create or replace function public.adjust_stock(p_product_id uuid, p_change int, p_reason text, p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_stock int;
begin
  if p_reason not in ('purchase','damage','correction') then raise exception 'কারণ সঠিক নয়।'; end if;
  if p_change = 0 then raise exception 'পরিবর্তন ০ হতে পারে না।'; end if;
  select stock into v_stock from products where id = p_product_id for update;
  if v_stock is null then raise exception 'পণ্য পাওয়া যায়নি।'; end if;
  if v_stock + p_change < 0 then raise exception 'স্টক ০-এর নিচে নামানো যাবে না (এখন আছে % টি)।', v_stock; end if;
  update products set stock = stock + p_change where id = p_product_id;
  insert into inventory_movements (product_id, change, reason, created_by) values (p_product_id, p_change, p_reason, p_user_id);
end $$;

revoke execute on function public.set_order_status(uuid, order_status, uuid) from public, anon, authenticated;
revoke execute on function public.create_manual_sale(jsonb, uuid, text, text, text, numeric, numeric, text, uuid) from public, anon, authenticated;
revoke execute on function public.adjust_stock(uuid, int, text, uuid) from public, anon, authenticated;
grant execute on function public.set_order_status(uuid, order_status, uuid) to service_role;
grant execute on function public.create_manual_sale(jsonb, uuid, text, text, text, numeric, numeric, text, uuid) to service_role;
grant execute on function public.adjust_stock(uuid, int, text, uuid) to service_role;
