-- Solar Power Grid Monitoring — Seed Data
-- Run AFTER schema.sql. Replace the device_token placeholders with real
-- secrets (e.g. `openssl rand -hex 16`) and copy the same values into
-- your .env.local (DEVICE_TOKEN_*) so the simulator / future ESP32
-- firmware can authenticate.

insert into public.nodes (id, name, type, has_relay, device_token) values
  ('gen-01',   'Solar Generation', 'generation', true, 'CHANGE_ME_GEN_01_TOKEN'),
  ('house-01', 'House 1',          'house',      true, 'CHANGE_ME_HOUSE_01_TOKEN'),
  ('house-02', 'House 2',          'house',      true, 'CHANGE_ME_HOUSE_02_TOKEN'),
  ('house-03', 'House 3',          'house',      true, 'CHANGE_ME_HOUSE_03_TOKEN')
on conflict (id) do nothing;

insert into public.relay_commands (node_id) values
  ('gen-01'), ('house-01'), ('house-02'), ('house-03')
on conflict (node_id) do nothing;

insert into public.relay_status (node_id) values
  ('gen-01'), ('house-01'), ('house-02'), ('house-03')
on conflict (node_id) do nothing;

-- After signing up your admin user via the app's /login (sign up) flow,
-- run the following (with their real email) to promote them to admin:
--
--   update public.profiles set role = 'admin' where email = 'admin@example.com';
