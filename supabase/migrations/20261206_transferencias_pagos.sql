-- Transferencias: pagos (servicio / impuestos), contactos, documentos notariados. Migración ADITIVA.
alter table tr_config
  add column if not exists monto_prueba int,                       -- si modo_prueba y no es null, Flow cobra este monto (pagos de prueba reales y pequeños)
  add column if not exists servicios_precio int not null default 5900,
  add column if not exists email_soporte text not null default 'soporte@sharkazul.com';

alter table tr_transferencias
  add column if not exists servicios_extra jsonb not null default '[]'::jsonb,
  add column if not exists servicios_total int not null default 0,
  add column if not exists pagador_rol text,
  add column if not exists pagador_email text,
  add column if not exists firmak_pendiente boolean not null default false,
  add column if not exists docs_enviados_at timestamptz;

create table if not exists tr_pagos (
  id uuid primary key default gen_random_uuid(),
  transferencia_id uuid not null references tr_transferencias(id) on delete cascade,
  tipo text not null check (tipo in ('servicio','impuestos')),
  monto int not null,                -- lo que realmente se cobra en Flow
  monto_nominal int not null,        -- lo que corresponde según tarifas (difiere solo en modo prueba)
  estado text not null default 'pendiente' check (estado in ('pendiente','pagado','rechazado','anulado')),
  intento int not null default 1,
  flow_token text, flow_orden text, medio text,
  pagado_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (transferencia_id, tipo)
);
create table if not exists tr_contactos (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('automotora','consulta')),
  nombre text, empresa text, telefono text, email text, mensaje text, ip_hash text,
  created_at timestamptz not null default now()
);
create table if not exists tr_notariados (
  id uuid primary key default gen_random_uuid(),
  transferencia_id uuid not null references tr_transferencias(id) on delete cascade,
  nombre text not null, ruta text not null,
  origen text not null default 'manual' check (origen in ('firmak','manual')),
  recibido_at timestamptz not null default now(),
  enviado_at timestamptz, enviado_a jsonb not null default '[]'::jsonb,
  subido_por text
);
alter table tr_pagos enable row level security;
alter table tr_contactos enable row level security;
alter table tr_notariados enable row level security;   -- sin políticas: solo la clave de servicio (funciones) accede

-- Seguimiento público (por token): ahora incluye pagos y servicios
create or replace function public.tr_estado(p_token text) returns jsonb
language sql stable security definer set search_path to 'public' as $function$
  select jsonb_build_object('patente',t.patente,'estado',t.estado,'pago',t.pago_estado,'total',t.total,'creada',t.created_at,
    'modo_prueba',t.modo_prueba,'desglose',t.desglose,'quien_paga',t.quien_paga,'bloqueo_motivo',t.bloqueo_motivo,'verificaciones',t.verificaciones,
    'firmak_url',t.firmak_url,'servicios_total',t.servicios_total,'servicios_extra',t.servicios_extra,'vehiculo',t.vehiculo,
    'pagos',(select jsonb_agg(jsonb_build_object('tipo',g.tipo,'estado',g.estado,'monto',g.monto,'nominal',g.monto_nominal,'at',g.pagado_at)) from tr_pagos g where g.transferencia_id=t.id),
    'partes',(select jsonb_agg(jsonb_build_object('rol',x.rol,'firma',x.firma_estado,'firma_at',x.firma_at,'requerida',x.firma_requerida) order by x.rol) from tr_partes x where x.transferencia_id=t.id and x.firma_requerida),
    'documentos',(select jsonb_agg(jsonb_build_object('rol',d.parte_rol,'tipo',d.tipo,'estado',d.estado)) from tr_documentos d where d.transferencia_id=t.id),
    'eventos',(select jsonb_agg(jsonb_build_object('tipo',e.tipo,'at',e.created_at) order by e.created_at) from tr_eventos e where e.transferencia_id=t.id))
  from tr_transferencias t where t.token=p_token
$function$;
