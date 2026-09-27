import { NextResponse } from "next/server";

export function authErrorResponse(error: unknown) {
  if (!(error instanceof Error)) {
    return null;
  }

  if (error.message === "AUTHENTICATION_REQUIRED") {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  if (error.message === "APPROVAL_REQUIRED") {
    return NextResponse.json({ error: "Approved access is required" }, { status: 403 });
  }

  if (error.message === "ADMIN_REQUIRED") {
    return NextResponse.json({ error: "Administrator access is required" }, { status: 403 });
  }

  return null;
}
