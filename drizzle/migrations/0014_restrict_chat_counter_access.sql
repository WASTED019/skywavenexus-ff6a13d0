REVOKE ALL ON TABLE public.public_chat_rate_limits FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.public_chat_rate_limits TO service_role;