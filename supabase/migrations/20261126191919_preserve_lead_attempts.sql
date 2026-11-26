create index if not exists leads_normalized_email_idx
  on public.leads (lower(btrim(email)));

create table if not exists public.lead_attempts (
  id bigint generated always as identity primary key,
  lead_id bigint not null references public.leads(id) on delete cascade,
  created_at timestamptz not null default now(),
  es_prueba boolean not null,
  result jsonb not null,
  request_id text,
  unique (lead_id, request_id)
);

alter table public.lead_attempts enable row level security;
revoke all on table public.lead_attempts from public, anon, authenticated;
grant insert, select on table public.lead_attempts to service_role;
grant usage on sequence public.lead_attempts_id_seq to service_role;

create or replace function public.record_lead_attempt(contact jsonb, result_data jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  submitted public.leads;
  normalized_email text;
  contact_id bigint;
  contact_is_test boolean;
begin
  submitted := jsonb_populate_record(null::public.leads, contact);
  normalized_email := lower(btrim(submitted.email));

  -- Serialize attempts for one address, including mixed-case historical contacts.
  perform pg_advisory_xact_lock(hashtextextended(normalized_email, 0));

  select id, es_prueba
    into contact_id, contact_is_test
    from public.leads
    where lower(btrim(email)) = normalized_email
    order by es_prueba, id
    limit 1;

  if contact_id is null then
    insert into public.leads (
      email, nombre, celular, consentimiento,
      puntaje_intereses, puntaje_personalidad, puntaje_habilidades, puntaje_motivacion,
      arquetipo, modality, confidence, aptitude_vec,
      values_vec, ranking, carrera_1, compatibilidad_1,
      carrera_2, compatibilidad_2, carrera_3, compatibilidad_3,
      respuestas_raw, riasec_r, riasec_i, riasec_a,
      riasec_s, riasec_e, riasec_c, request_id,
      es_prueba
    ) values (
      normalized_email, submitted.nombre, submitted.celular, submitted.consentimiento,
      submitted.puntaje_intereses, submitted.puntaje_personalidad, submitted.puntaje_habilidades, submitted.puntaje_motivacion,
      submitted.arquetipo, submitted.modality, submitted.confidence, submitted.aptitude_vec,
      submitted.values_vec, submitted.ranking, submitted.carrera_1, submitted.compatibilidad_1,
      submitted.carrera_2, submitted.compatibilidad_2, submitted.carrera_3, submitted.compatibilidad_3,
      submitted.respuestas_raw, submitted.riasec_r, submitted.riasec_i, submitted.riasec_a,
      submitted.riasec_s, submitted.riasec_e, submitted.riasec_c, submitted.request_id,
      submitted.es_prueba
    ) returning id into contact_id;
  elsif contact_is_test and not submitted.es_prueba then
    -- A test fixture must never block a student's first real contact.
    update public.leads as lead
    set (
      nombre, celular, consentimiento, puntaje_intereses,
      puntaje_personalidad, puntaje_habilidades, puntaje_motivacion, arquetipo,
      modality, confidence, aptitude_vec, values_vec,
      ranking, carrera_1, compatibilidad_1, carrera_2,
      compatibilidad_2, carrera_3, compatibilidad_3, respuestas_raw,
      riasec_r, riasec_i, riasec_a, riasec_s,
      riasec_e, riasec_c, request_id, es_prueba
    ) = (
      submitted.nombre, submitted.celular, submitted.consentimiento, submitted.puntaje_intereses,
      submitted.puntaje_personalidad, submitted.puntaje_habilidades, submitted.puntaje_motivacion, submitted.arquetipo,
      submitted.modality, submitted.confidence, submitted.aptitude_vec, submitted.values_vec,
      submitted.ranking, submitted.carrera_1, submitted.compatibilidad_1, submitted.carrera_2,
      submitted.compatibilidad_2, submitted.carrera_3, submitted.compatibilidad_3, submitted.respuestas_raw,
      submitted.riasec_r, submitted.riasec_i, submitted.riasec_a, submitted.riasec_s,
      submitted.riasec_e, submitted.riasec_c, submitted.request_id, submitted.es_prueba
    ), timestamp = now()
    where lead.id = contact_id;
  end if;

  insert into public.lead_attempts (lead_id, es_prueba, result, request_id)
  values (contact_id, submitted.es_prueba, result_data, submitted.request_id)
  on conflict (lead_id, request_id) do nothing;
end;
$$;

revoke all on function public.record_lead_attempt(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.record_lead_attempt(jsonb, jsonb) to service_role;
