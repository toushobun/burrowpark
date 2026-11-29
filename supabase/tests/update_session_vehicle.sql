begin;
select plan(14);
insert into public.slots(code,name,yard,kind,sort_order,is_active) values
 ('vehicle-1','81号','outer','regular',801,true),
 ('vehicle-2','82号','outer','regular',802,true);

select ok(not has_function_privilege('anon',
 'public.update_session_vehicle(uuid,text,text,text)','execute'),
 '匿名用户不能编辑车辆');
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000031';
insert into public.parking_sessions(slot_code,phone,billing_type) values
 ('vehicle-1','13800138000','hourly');
insert into public.parking_sessions(slot_code,plate,billing_type) values
 ('vehicle-2','辽A82001','hourly');

select lives_ok($$select public.update_session_vehicle(
 (select id from public.parking_sessions where slot_code='vehicle-1'),
 '辽a·81001','13800138000',null)$$,'可以补录车牌');
select is((select plate from public.parking_sessions where slot_code='vehicle-1'),
 '辽A81001','存储规范化车牌');
select lives_ok($$select public.update_session_vehicle(
 (select id from public.parking_sessions where slot_code='vehicle-1'),
 '辽A81001','',null)$$,'可以清空手机号');
select is((select phone from public.parking_sessions where slot_code='vehicle-1'),
 null::text,'手机号已清空');
select throws_ok($$select public.update_session_vehicle(
 (select id from public.parking_sessions where slot_code='vehicle-1'),
 null,null,null)$$,'P0001','车辆信息无效','三项全空拒绝');
select throws_ok($$select public.update_session_vehicle(
 (select id from public.parking_sessions where slot_code='vehicle-1'),
 '辽A82001',null,null)$$,'P0001','车牌已在场','拒绝其他车位车牌');
select throws_ok($$select public.update_session_vehicle(
 (select id from public.parking_sessions where slot_code='vehicle-1'),
 '辽A81001',null,'2026/11/00000000-0000-4000-8000-000000000081.jpg')$$,
 'P0001','车辆信息无效','不存在的照片拒绝');
insert into storage.objects(bucket_id,name) values
 ('plate-photos','2026/11/00000000-0000-4000-8000-000000000081.jpg'),
 ('plate-photos','2026/11/00000000-0000-4000-8000-000000000082.jpg');
select is(public.update_session_vehicle(
 (select id from public.parking_sessions where slot_code='vehicle-1'),
 null,null,'2026/11/00000000-0000-4000-8000-000000000081.jpg'),
 null::text,'仅照片保存且首次没有旧路径');
select is(public.update_session_vehicle(
 (select id from public.parking_sessions where slot_code='vehicle-1'),
 null,null,'2026/11/00000000-0000-4000-8000-000000000082.jpg'),
 '2026/11/00000000-0000-4000-8000-000000000081.jpg','换照片返回旧路径');
select is((select photo_path from public.parking_sessions where slot_code='vehicle-1'),
 '2026/11/00000000-0000-4000-8000-000000000082.jpg','新照片路径已保存');
select throws_ok($$select public.update_session_vehicle(
 (select id from public.parking_sessions where slot_code='vehicle-2'),
 '辽A82001',null,'2026/11/00000000-0000-4000-8000-000000000082.jpg')$$,
 'P0001','车辆信息无效','不能绑定其他停车记录的照片');
update public.parking_sessions set left_at=now() where slot_code='vehicle-1';
select throws_ok($$select public.update_session_vehicle(
 (select id from public.parking_sessions where slot_code='vehicle-1'),
 '辽A81001',null,null)$$,'P0001','停车记录不在场','已离场记录不能编辑');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000099';
select throws_ok($$select public.update_session_vehicle(
 '00000000-0000-4000-8000-000000000001','辽A81001',null,null)$$,
 '42501','无权操作','非家庭账号不能编辑车辆');
select * from finish();
rollback;
