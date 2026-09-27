DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM "Trade" WHERE "userId" IS NULL)
       OR EXISTS (SELECT 1 FROM "Payment" WHERE "userId" IS NULL) THEN
        RAISE EXCEPTION
            'Cannot require Trade.userId and Payment.userId while legacy records remain unowned. Run scripts/backfill-legacy-owner.ts with an explicit ADMIN owner first.';
    END IF;
END $$;

ALTER TABLE "Trade" ALTER COLUMN "userId" SET NOT NULL;
ALTER TABLE "Payment" ALTER COLUMN "userId" SET NOT NULL;
