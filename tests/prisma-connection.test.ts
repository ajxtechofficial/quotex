import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { databaseHealthDiagnostic, runtimeDatasourceUrl } from "@/lib/prisma-connection";

const uri = "postgresql://example:marker@db.invalid:6543/test?pgbouncer=true&sslmode=require&sslaccept=strict&sslcert=prod-ca-2021.crt";
afterEach(() => vi.unstubAllEnvs());

it("resolves the deployment CA independently of the generated client and preserves connection options", () => {
  const resolved = new URL(runtimeDatasourceUrl(uri)!);
  expect(resolved.searchParams.get("sslcert")).toBe(join(process.cwd(), "prisma", "prod-ca-2021.crt"));
  resolved.searchParams.set("sslcert", "prod-ca-2021.crt");
  expect(resolved.toString()).toBe(uri);
  expect(runtimeDatasourceUrl(uri.replace("prod-ca-2021.crt", "/custom/ca.crt"))).toBeUndefined();
  expect(runtimeDatasourceUrl(undefined)).toBeUndefined();
});

it("reports diagnostic flags without forwarding error text, hostnames, URLs or arbitrary codes", () => {
  vi.stubEnv("DATABASE_URL", uri);
  const error = Object.assign(new Error(uri), { errorCode: "P1011", meta: { uri } });
  expect(databaseHealthDiagnostic(error)).toMatchObject({ category: "tls", code: "P1011", databaseUrl: "postgres", strictTls: true, bundledCaPresent: true, bundledCaSelected: true, transactionPooler: true });
  const diagnostic = JSON.stringify(databaseHealthDiagnostic({ code: uri, message: uri }));
  for (const sensitive of ["marker", "db.invalid", "postgresql://"]) expect(diagnostic).not.toContain(sensitive);
  vi.stubEnv("DATABASE_URL", '"invalid"');
  expect(databaseHealthDiagnostic(null).databaseUrl).toBe("invalid");
});
