-- Reject any circle.parentId that would create a cycle (a circle placed under
-- itself or one of its descendants). The recursive CTE walks up from the new
-- parent with UNION (not UNION ALL), so it terminates even if a cycle already
-- exists in the data. A per-org transaction lock serializes concurrent moves,
-- which would otherwise each check a state the other is about to change.
CREATE OR REPLACE FUNCTION "public"."circle_prevent_parent_cycle"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW."parentId" IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW."parentId" = NEW.id THEN
    RAISE EXCEPTION 'A circle cannot be its own parent'
      USING ERRCODE = 'check_violation';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('circle_parent_cycle:' || NEW."orgId"));

  IF EXISTS (
    WITH RECURSIVE ancestors(id) AS (
      SELECT NEW."parentId"
      UNION
      SELECT c."parentId"
      FROM "public"."circle" c
      JOIN ancestors a ON c.id = a.id
      WHERE c."parentId" IS NOT NULL
    )
    SELECT 1 FROM ancestors WHERE id = NEW.id
  ) THEN
    RAISE EXCEPTION 'A circle cannot be moved under one of its descendants'
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER "circle_prevent_parent_cycle"
BEFORE INSERT OR UPDATE OF "parentId" ON "public"."circle"
FOR EACH ROW
EXECUTE FUNCTION "public"."circle_prevent_parent_cycle"();
