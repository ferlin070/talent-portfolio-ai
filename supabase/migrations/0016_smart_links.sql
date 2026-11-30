-- Additive Smart Links; existing metadata remains unchanged.
BEGIN;
CREATE TABLE public.profile_smart_links (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 links jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(links)='array' AND jsonb_array_length(links)<=15 AND octet_length(links::text)<=12000)
);
ALTER TABLE public.profile_smart_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.profile_smart_links FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE ON public.profile_smart_links TO authenticated;
CREATE POLICY smart_links_owner_read ON public.profile_smart_links FOR SELECT TO authenticated USING ((SELECT auth.uid())=user_id);
CREATE POLICY smart_links_owner_insert ON public.profile_smart_links FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid())=user_id);
CREATE POLICY smart_links_owner_update ON public.profile_smart_links FOR UPDATE TO authenticated USING ((SELECT auth.uid())=user_id) WITH CHECK ((SELECT auth.uid())=user_id);
-- Return only explicitly public, non-empty, validated links for an existing published slug.
CREATE FUNCTION public.get_public_smart_links(p_slug text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $smart$
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',v->>'id','platform',v->>'platform','label',left(coalesce(v->>'label',''),60),'url',v->>'url','public',true) ORDER BY ord),'[]'::jsonb)
 FROM public.portfolio_publications p JOIN public.profile_smart_links l ON l.user_id=p.user_id
 CROSS JOIN LATERAL jsonb_array_elements(l.links) WITH ORDINALITY AS a(v,ord)
 WHERE p.published IS TRUE AND p.slug=p_slug AND length(p_slug) BETWEEN 3 AND 48
 AND v->'public'='true'::jsonb AND jsonb_typeof(v->'url')='string' AND length(v->>'url') BETWEEN 9 AND 300
 AND v->>'url' ~ '^https://[a-zA-Z0-9.-]+([/?#][^[:space:][:cntrl:]]*)?$'
 AND position(chr(92) in v->>'url')=0
 AND ((v->>'platform' IN ('LinkedIn','GitHub','Facebook','Instagram','TikTok','YouTube','X','Website','WhatsApp','Telegram') AND v->>'id'=v->>'platform') OR (v->>'platform'='Custom' AND v->>'id' ~ '^custom-[1-5]$'))
 AND (CASE v->>'platform'
 WHEN 'LinkedIn' THEN lower(v->>'url') ~ '^https://([a-z0-9-]+[.])*linkedin[.]com([/?#]|$)'
 WHEN 'GitHub' THEN lower(v->>'url') ~ '^https://([a-z0-9-]+[.])*github[.]com([/?#]|$)'
 WHEN 'Facebook' THEN lower(v->>'url') ~ '^https://([a-z0-9-]+[.])*facebook[.]com([/?#]|$)'
 WHEN 'Instagram' THEN lower(v->>'url') ~ '^https://([a-z0-9-]+[.])*instagram[.]com([/?#]|$)'
 WHEN 'TikTok' THEN lower(v->>'url') ~ '^https://([a-z0-9-]+[.])*tiktok[.]com([/?#]|$)'
 WHEN 'YouTube' THEN lower(v->>'url') ~ '^https://([a-z0-9-]+[.])*(youtube[.]com|youtu[.]be)([/?#]|$)'
 WHEN 'X' THEN lower(v->>'url') ~ '^https://([a-z0-9-]+[.])*(x[.]com|twitter[.]com)([/?#]|$)'
 WHEN 'WhatsApp' THEN lower(v->>'url') ~ '^https://(wa[.]me|api[.]whatsapp[.]com)([/?#]|$)'
 WHEN 'Telegram' THEN lower(v->>'url') ~ '^https://(t[.]me|telegram[.]me)([/?#]|$)'
 ELSE v->>'platform' IN ('Website','Custom') END);
$smart$;
REVOKE ALL ON FUNCTION public.get_public_smart_links(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_smart_links(text) TO anon,authenticated;
COMMIT;
