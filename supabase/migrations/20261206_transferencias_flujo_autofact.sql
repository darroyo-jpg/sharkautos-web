-- Flujo estilo Autofact: primero se cobra el servicio con datos mínimos; los datos de vendedor y comprador se piden después del pago 1.
alter table tr_transferencias
  add column if not exists datos_completos boolean not null default false,
  add column if not exists contacto_telefono text;
alter table tr_partes add column if not exists direccion jsonb;

-- Crea el trámite con datos mínimos (patente, precio, quién inicia, correo y celular). Sin partes todavía.
create or replace function public.tr_iniciar_min(p jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare c tr_config%rowtype; t tr_transferencias%rowtype; dg jsonb:=p->'desglose';
        recientes int; global int; iph text:=coalesce(nullif(p->>'ip_hash',''),md5('sin_ip'));
        pat text:=upper(regexp_replace(coalesce(p->>'patente',''),'[^A-Za-z0-9]','','g'));
        stot int:=coalesce((p->>'servicios_total')::int,0);
begin
  select * into c from tr_config where id=1;
  if not c.activo then return jsonb_build_object('error','servicio_no_disponible'); end if;
  if pat !~ '^[A-Z0-9]{5,8}$' then return jsonb_build_object('error','patente_invalida'); end if;
  if dg is null or coalesce((dg->>'precio')::bigint,0)<=0 then return jsonb_build_object('error','precio_invalido'); end if;
  if coalesce((dg->>'tasacion')::bigint,0)<=0 then return jsonb_build_object('error','tasacion_no_disponible'); end if;
  select count(*) into recientes from tr_transferencias where created_at>now()-interval '1 hour' and ip_hash=iph;
  if recientes>=8 then return jsonb_build_object('error','demasiados_intentos'); end if;
  select count(*) into global from tr_transferencias where created_at>now()-interval '1 hour';
  if global>=200 then return jsonb_build_object('error','demasiados_intentos'); end if;
  insert into tr_transferencias(patente,precio,tasacion,quien_paga,impuesto,arancel_rc,servicio,notaria,total,ip_hash,tasacion_version,tasacion_fuente,vehiculo,km,desglose,confirmaciones,modo_prueba,verificaciones,
     pagador_rol,pagador_email,contacto_telefono,servicios_extra,servicios_total)
  values (pat,(dg->>'precio')::bigint,(dg->>'tasacion')::bigint,coalesce(nullif(p->>'pagador_rol',''),'comprador'),(dg->>'impuesto')::numeric,(dg->>'arancel_rc')::int,(dg->>'servicio')::int,nullif(dg->>'notaria','')::int,
     (dg->>'total')::numeric+stot,iph,p->>'tasacion_version','SII (informe-patente)',p->'vehiculo',nullif(p->>'km','')::int,dg,p->'confirmaciones',c.modo_prueba,
     jsonb_build_object('alimentos','pendiente','documentos','pendientes'),
     coalesce(nullif(p->>'pagador_rol',''),'comprador'),lower(left(p->>'pagador_email',120)),left(p->>'telefono',20),coalesce(p->'servicios_extra','[]'::jsonb),stot)
  returning * into t;
  insert into tr_eventos(transferencia_id,tipo,detalle) values (t.id,'iniciada',jsonb_build_object('patente',pat,'precio',(dg->>'precio')::bigint,'minimo',true,'modo_prueba',c.modo_prueba));
  return jsonb_build_object('ok',true,'token',t.token,'total',t.total,'modo_prueba',c.modo_prueba,'id',t.id);
end $function$;

-- Completa los datos de las partes (después del pago 1). Una sola vez.
create or replace function public.tr_completar_srv(p jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare t tr_transferencias%rowtype; x jsonb; ruts text[]:='{}'; r text; docs jsonb:=coalesce(p->'docs','[]'::jsonb);
begin
  select * into t from tr_transferencias where id=(p->>'id')::uuid for update;
  if not found then return jsonb_build_object('error','no_existe'); end if;
  if t.datos_completos then return jsonb_build_object('error','ya_completado'); end if;
  if not exists (select 1 from tr_pagos where transferencia_id=t.id and tipo='servicio' and estado='pagado') then return jsonb_build_object('error','falta_pago_servicio'); end if;
  if jsonb_typeof(p->'partes')<>'array' or jsonb_array_length(p->'partes')<2 then return jsonb_build_object('error','datos_incompletos'); end if;
  for x in select * from jsonb_array_elements(p->'partes') loop
    r:=upper(coalesce(x->>'rut',''));
    if not tr_rut_ok(r) then return jsonb_build_object('error','rut_invalido','rol',x->>'rol'); end if;
    if r=any(ruts) then return jsonb_build_object('error','rut_repetido','rol',x->>'rol'); end if;
    ruts:=ruts||r;
    if coalesce(x->>'nombre','')='' or coalesce(x->>'email','')='' then return jsonb_build_object('error','datos_incompletos','rol',x->>'rol'); end if;
  end loop;
  for x in select * from jsonb_array_elements(p->'partes') loop
    insert into tr_partes(transferencia_id,rol,tipo,nombre,razon_social,rut,email,telefono,domicilio,direccion,estado_civil,regimen,firma_requerida)
    values (t.id,x->>'rol',coalesce(x->>'tipo','persona'),left(x->>'nombre',120),left(x->>'razon_social',160),upper(x->>'rut'),lower(x->>'email'),left(x->>'telefono',20),left(x->>'domicilio',250),x->'direccion',nullif(x->>'estado_civil',''),nullif(x->>'regimen',''),coalesce((x->>'firma_requerida')::boolean,true));
  end loop;
  for x in select * from jsonb_array_elements(docs) loop
    insert into tr_documentos(transferencia_id,parte_rol,tipo) values (t.id,x->>'rol',x->>'tipo');
  end loop;
  update tr_transferencias set datos_completos=true, verificaciones=jsonb_build_object('alimentos','pendiente','documentos',case when jsonb_array_length(docs)>0 then 'pendientes' else 'no_aplica' end), updated_at=now() where id=t.id;
  insert into tr_eventos(transferencia_id,tipo,detalle) values (t.id,'datos_completados','{}'::jsonb);
  return jsonb_build_object('ok',true);
end $function$;

create or replace function public.tr_estado(p_token text) returns jsonb
language sql stable security definer set search_path to 'public' as $function$
  select jsonb_build_object('patente',t.patente,'estado',t.estado,'pago',t.pago_estado,'total',t.total,'creada',t.created_at,
    'modo_prueba',t.modo_prueba,'desglose',t.desglose,'quien_paga',t.quien_paga,'bloqueo_motivo',t.bloqueo_motivo,'verificaciones',t.verificaciones,
    'firmak_url',t.firmak_url,'servicios_total',t.servicios_total,'servicios_extra',t.servicios_extra,'vehiculo',t.vehiculo,
    'datos_completos',t.datos_completos,'pagador_rol',t.pagador_rol,'pagador_email',t.pagador_email,'telefono',t.contacto_telefono,
    'pagos',(select jsonb_agg(jsonb_build_object('tipo',g.tipo,'estado',g.estado,'monto',g.monto,'nominal',g.monto_nominal,'at',g.pagado_at)) from tr_pagos g where g.transferencia_id=t.id),
    'partes',(select jsonb_agg(jsonb_build_object('rol',x.rol,'firma',x.firma_estado,'firma_at',x.firma_at,'requerida',x.firma_requerida) order by x.rol) from tr_partes x where x.transferencia_id=t.id and x.firma_requerida),
    'documentos',(select jsonb_agg(jsonb_build_object('rol',d.parte_rol,'tipo',d.tipo,'estado',d.estado)) from tr_documentos d where d.transferencia_id=t.id),
    'eventos',(select jsonb_agg(jsonb_build_object('tipo',e.tipo,'at',e.created_at) order by e.created_at) from tr_eventos e where e.transferencia_id=t.id))
  from tr_transferencias t where t.token=p_token
$function$;
