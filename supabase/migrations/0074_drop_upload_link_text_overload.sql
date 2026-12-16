-- Migration 0074: make create_document_upload_link unambiguous.
--
-- 0050/0052 defined two overloads:
--   create_document_upload_link(uuid, uuid[], int)   -- real implementation
--   create_document_upload_link(uuid, text[], int)   -- thin wrapper that casts to uuid[]
-- PostgREST sends p_requested_types as a JSON array of strings, which matches
-- both signatures, so every RPC call failed with
--   "Could not choose the best candidate function between ..."
-- and "Generate Upload Link" never worked.
--
-- The wrapper adds nothing (it only casts), so drop it. PostgREST then
-- resolves the single uuid[] function and casts the string array itself.
-- Invalid ids still fail loudly (22P02 invalid_text_representation).

drop function if exists public.create_document_upload_link(uuid, text[], int);

-- Re-assert grants on the surviving function (idempotent).
revoke all on function public.create_document_upload_link(uuid, uuid[], int) from public, anon;
grant execute on function public.create_document_upload_link(uuid, uuid[], int) to authenticated;

-- Ask PostgREST to reload its schema cache so the dropped overload disappears immediately.
notify pgrst, 'reload schema';
