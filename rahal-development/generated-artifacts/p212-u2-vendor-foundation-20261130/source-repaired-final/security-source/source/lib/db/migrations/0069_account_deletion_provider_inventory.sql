-- Expand the durable inventory without changing the meaning or status of
-- existing receipts. A source path supports recording a review obligation;
-- it does not prove deployment, disclosure, provider policy, or confirmation.
ALTER TABLE account_deletion_external_obligations
  DROP CONSTRAINT account_deletion_external_obligations_provider_check,
  DROP CONSTRAINT account_deletion_external_obligations_operation_check,
  ADD CONSTRAINT account_deletion_external_obligations_provider_check CHECK (provider IN (
    'CLERK','OTHER_PROCESSORS','DATABASE_BACKUPS','REPLIT_OBJECT_STORAGE',
    'CLOUDFLARE_R2','OPENAI_DIRECT','OPENAI_GATEWAY','APPLE_APP_STORE',
    'GOOGLE_PLAY','EXTERNAL_MAPS'
  )),
  ADD CONSTRAINT account_deletion_external_obligations_operation_check CHECK (
    CASE WHEN provider='DATABASE_BACKUPS' THEN operation='BACKUP_EXPIRATION'
      WHEN provider IN ('APPLE_APP_STORE','GOOGLE_PLAY') THEN operation='RESTRICTED_RETENTION_REVIEW'
      ELSE operation='DELETE_OR_RETURN'
    END
  );
