-- Correct email regex escaping while preserving stable persisted-row event IDs.
create or replace function public.submit_krovex_site_request(
  p_type text,
  p_email text,
  p_consent boolean,
  p_category text,
  p_name text,
  p_message text,
  p_ip_hash text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_attempts integer;
  v_email text;
  v_event_id uuid;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('ok', false, 'code', 'invalid_request');
  end if;

  insert into private.krovex_site_rate_limits as r (ip_hash, window_started_at, request_count)
  values (p_ip_hash, now(), 1)
  on conflict (ip_hash) do update
    set window_started_at = case
          when r.window_started_at < now() - interval '15 minutes' then now()
          else r.window_started_at end,
        request_count = case
          when r.window_started_at < now() - interval '15 minutes' then 1
          else r.request_count + 1 end
  returning request_count into v_attempts;

  if v_attempts > 5 then
    return jsonb_build_object('ok', false, 'code', 'rate_limited');
  end if;

  v_email := lower(btrim(coalesce(p_email, '')));

  if p_type = 'waitlist' then
    if p_consent is distinct from true
      or char_length(v_email) < 5
      or char_length(v_email) > 254
      or v_email !~* ('^[A-Z0-9.!#$%&''*+/=?^_`{|}~-]+@[A-Z0-9.-]+' || chr(92) || '[A-Z]{2,} then
      return jsonb_build_object('ok', false, 'code', 'invalid_waitlist');
    end if;

    insert into private.krovex_site_waitlist (email, consent_at)
    values (v_email, now())
    on conflict (email) do update set updated_at = now()
    returning id into v_event_id;

    return jsonb_build_object(
      'ok', true,
      'code', 'waitlist_saved',
      'event_id', v_event_id::text
    );
  elsif p_type = 'feedback' then
    if p_category not in ('suggestion','bug','partnership','other')
      or char_length(btrim(coalesce(p_message,''))) < 10
      or char_length(p_message) > 3000
      or char_length(coalesce(p_name,'')) > 80
      or char_length(v_email) > 254
      or (v_email <> '' and v_email !~* ('^[A-Z0-9.!#$%&''*+/=?^_`{|}~-]+@[A-Z0-9.-]+' || chr(92) || '[A-Z]{2,}) then
      return jsonb_build_object('ok', false, 'code', 'invalid_feedback');
    end if;

    insert into private.krovex_site_feedback (category, name, email, message)
    values (
      p_category,
      nullif(btrim(coalesce(p_name,'')), ''),
      nullif(v_email, ''),
      btrim(p_message)
    )
    returning id into v_event_id;

    return jsonb_build_object(
      'ok', true,
      'code', 'feedback_saved',
      'event_id', v_event_id::text
    );
  end if;

  return jsonb_build_object('ok', false, 'code', 'invalid_type');
end;
$function$;
) then
      return jsonb_build_object('ok', false, 'code', 'invalid_waitlist');
    end if;

    insert into private.krovex_site_waitlist (email, consent_at)
    values (v_email, now())
    on conflict (email) do update set updated_at = now()
    returning id into v_event_id;

    return jsonb_build_object(
      'ok', true,
      'code', 'waitlist_saved',
      'event_id', v_event_id::text
    );
  elsif p_type = 'feedback' then
    if p_category not in ('suggestion','bug','partnership','other')
      or char_length(btrim(coalesce(p_message,''))) < 10
      or char_length(p_message) > 3000
      or char_length(coalesce(p_name,'')) > 80
      or char_length(v_email) > 254
      or (v_email <> '' and v_email !~* ('^[A-Z0-9.!#$%&''*+/=?^_`{|}~-]+@[A-Z0-9.-]+' || chr(92) || '[A-Z]{2,}) then
      return jsonb_build_object('ok', false, 'code', 'invalid_feedback');
    end if;

    insert into private.krovex_site_feedback (category, name, email, message)
    values (
      p_category,
      nullif(btrim(coalesce(p_name,'')), ''),
      nullif(v_email, ''),
      btrim(p_message)
    )
    returning id into v_event_id;

    return jsonb_build_object(
      'ok', true,
      'code', 'feedback_saved',
      'event_id', v_event_id::text
    );
  end if;

  return jsonb_build_object('ok', false, 'code', 'invalid_type');
end;
$function$;
)) then
      return jsonb_build_object('ok', false, 'code', 'invalid_feedback');
    end if;

    insert into private.krovex_site_feedback (category, name, email, message)
    values (
      p_category,
      nullif(btrim(coalesce(p_name,'')), ''),
      nullif(v_email, ''),
      btrim(p_message)
    )
    returning id into v_event_id;

    return jsonb_build_object(
      'ok', true,
      'code', 'feedback_saved',
      'event_id', v_event_id::text
    );
  end if;

  return jsonb_build_object('ok', false, 'code', 'invalid_type');
end;
$function$;
)) then
      return jsonb_build_object('ok', false, 'code', 'invalid_feedback');
    end if;

    insert into private.krovex_site_feedback (category, name, email, message)
    values (
      p_category,
      nullif(btrim(coalesce(p_name,'')), ''),
      nullif(v_email, ''),
      btrim(p_message)
    )
    returning id into v_event_id;

    return jsonb_build_object(
      'ok', true,
      'code', 'feedback_saved',
      'event_id', v_event_id::text
    );
  end if;

  return jsonb_build_object('ok', false, 'code', 'invalid_type');
end;
$function$;
) then
      return jsonb_build_object('ok', false, 'code', 'invalid_waitlist');
    end if;

    insert into private.krovex_site_waitlist (email, consent_at)
    values (v_email, now())
    on conflict (email) do update set updated_at = now()
    returning id into v_event_id;

    return jsonb_build_object(
      'ok', true,
      'code', 'waitlist_saved',
      'event_id', v_event_id::text
    );
  elsif p_type = 'feedback' then
    if p_category not in ('suggestion','bug','partnership','other')
      or char_length(btrim(coalesce(p_message,''))) < 10
      or char_length(p_message) > 3000
      or char_length(coalesce(p_name,'')) > 80
      or char_length(v_email) > 254
      or (v_email <> '' and v_email !~* ('^[A-Z0-9.!#$%&''*+/=?^_`{|}~-]+@[A-Z0-9.-]+' || chr(92) || '[A-Z]{2,}) then
      return jsonb_build_object('ok', false, 'code', 'invalid_feedback');
    end if;

    insert into private.krovex_site_feedback (category, name, email, message)
    values (
      p_category,
      nullif(btrim(coalesce(p_name,'')), ''),
      nullif(v_email, ''),
      btrim(p_message)
    )
    returning id into v_event_id;

    return jsonb_build_object(
      'ok', true,
      'code', 'feedback_saved',
      'event_id', v_event_id::text
    );
  end if;

  return jsonb_build_object('ok', false, 'code', 'invalid_type');
end;
$function$;
)) then
      return jsonb_build_object('ok', false, 'code', 'invalid_feedback');
    end if;

    insert into private.krovex_site_feedback (category, name, email, message)
    values (
      p_category,
      nullif(btrim(coalesce(p_name,'')), ''),
      nullif(v_email, ''),
      btrim(p_message)
    )
    returning id into v_event_id;

    return jsonb_build_object(
      'ok', true,
      'code', 'feedback_saved',
      'event_id', v_event_id::text
    );
  end if;

  return jsonb_build_object('ok', false, 'code', 'invalid_type');
end;
$function$;
