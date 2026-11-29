-- 仅编辑在场记录，保留原有计费和进离场事实。
create function public.update_session_vehicle(
  p_session_id uuid, p_plate text, p_phone text, p_photo_path text default null
) returns text language plpgsql security invoker set search_path = ''
as $$
declare
  v_plate text;
  v_phone text;
  v_current public.parking_sessions%rowtype;
  v_other_slot text;
begin
  if not public.is_family_account() then
    raise exception '无权操作' using errcode='42501',detail='FAMILY_REQUIRED';
  end if;
  v_plate := nullif(pg_catalog.upper(pg_catalog.regexp_replace(
    coalesce(p_plate,''),'[·[:space:]]','','g')), '');
  v_phone := nullif(pg_catalog.btrim(coalesce(p_phone,'')), '');
  if p_session_id is null
     or (v_plate is not null and pg_catalog.char_length(v_plate) not between 2 and 10)
     or (v_phone is not null and v_phone !~ '^\+?[0-9]{6,20}$') then
    raise exception '车辆信息无效' using errcode='P0001',detail='INVALID_INPUT';
  end if;

  if v_plate is not null then
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended('check-in-plate:' || v_plate,0));
  end if;
  select * into v_current from public.parking_sessions
    where id=p_session_id for update;
  if not found or v_current.left_at is not null then
    raise exception '停车记录不在场' using errcode='P0001',detail='SESSION_UNAVAILABLE';
  end if;

  if p_photo_path is not null then
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended('edit-vehicle-photo:' || p_photo_path,0));
  end if;
  if p_photo_path is not null and (
    p_photo_path !~ '^[0-9]{4}/(0[1-9]|1[0-2])/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$'
    or not exists (
      select 1 from storage.objects
      where bucket_id='plate-photos' and name=p_photo_path
    )
    or exists (
      select 1 from public.parking_sessions
      where photo_path=p_photo_path and id <> p_session_id
    )
  ) then
    raise exception '车辆信息无效' using errcode='P0001',detail='INVALID_INPUT';
  end if;
  if v_plate is null and v_phone is null
     and coalesce(p_photo_path,v_current.photo_path) is null then
    raise exception '车辆信息无效' using errcode='P0001',detail='INVALID_INPUT';
  end if;

  if v_plate is not null then
    select s.name into v_other_slot from public.parking_sessions ps
      join public.slots s on s.code=ps.slot_code
      where ps.plate=v_plate and ps.left_at is null and ps.id <> p_session_id;
    if found then
      raise exception '车牌已在场' using errcode='P0001',
        detail='PLATE_PRESENT',hint=v_other_slot;
    end if;
  end if;

  update public.parking_sessions
    set plate=v_plate, phone=v_phone,
        photo_path=coalesce(p_photo_path,v_current.photo_path)
    where id=p_session_id;

  if p_photo_path is not null and p_photo_path is distinct from v_current.photo_path then
    return v_current.photo_path;
  end if;
  return null;
exception when unique_violation then
  select s.name into v_other_slot from public.parking_sessions ps
    join public.slots s on s.code=ps.slot_code
    where ps.plate=v_plate and ps.left_at is null and ps.id <> p_session_id;
  raise exception '车牌已在场' using errcode='P0001',
    detail='PLATE_PRESENT',hint=coalesce(v_other_slot,'');
end;
$$;
revoke execute on function public.update_session_vehicle(uuid,text,text,text) from public,anon;
grant execute on function public.update_session_vehicle(uuid,text,text,text) to authenticated;
