import { existsSync } from "node:fs";
import { join } from "node:path";

const certificateName = "prod-ca-2021.crt";

function bundledCertificate() {
  return join(process.cwd(), "prisma", certificateName);
}

// The generated client's schema directory can move when a function is packaged.
export function runtimeDatasourceUrl(value: string | undefined) {
  if (!value || !URL.canParse(value)) return undefined;
  const url = new URL(value);
  if (url.searchParams.get("sslcert") !== certificateName) return undefined;
  url.searchParams.set("sslcert", bundledCertificate());
  return url.toString();
}

export function databaseHealthDiagnostic(error: unknown) {
  const value = process.env.DATABASE_URL;
  const url = value && URL.canParse(value) ? new URL(value) : undefined;
  const candidate = error && typeof error === "object"
    ? ("errorCode" in error ? error.errorCode : "code" in error ? error.code : undefined)
    : undefined;
  const code = typeof candidate === "string" && /^P\d{4}$/.test(candidate) ? candidate : undefined;
  const message = error instanceof Error ? error.message : "";
  let category = "database";
  if (/could not locate the Query Engine|unable to require.*query_engine/i.test(message)) category = "engine";
  else if (code === "P1011" || /TLS connection|certificate verify failed|invalid peer certificate/i.test(message)) category = "tls";
  else if (code === "P1001" || code === "P1002") category = "network";
  else if (code === "P1000") category = "authentication";

  return {
    category,
    code: code ?? "UNKNOWN",
    databaseUrl: !value ? "missing" : url && ["postgres:", "postgresql:"].includes(url.protocol) ? "postgres" : "invalid",
    transactionPooler: url?.port === "6543" && url.searchParams.get("pgbouncer") === "true",
    strictTls: url?.searchParams.get("sslmode") === "require" && url.searchParams.get("sslaccept") === "strict",
    bundledCaSelected: url?.searchParams.get("sslcert") === certificateName,
    bundledCaPresent: existsSync(bundledCertificate()),
    nodeMajor: process.versions.node.split(".")[0],
  };
}
