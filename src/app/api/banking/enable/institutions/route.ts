import { NextRequest, NextResponse } from "next/server";
import { enableBanking } from "@/lib/banking/enable-banking";
import { getOwnerSession } from "@/lib/auth/owner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const owner = await getOwnerSession();
    if (!owner) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const country = (request.nextUrl.searchParams.get("country") ?? "FR").toUpperCase();
    if (!/^[A-Z]{2}$/.test(country)) {
      return NextResponse.json({ error: "Invalid country code." }, { status: 400 });
    }

    const [result, application] = await Promise.all([
      enableBanking.listAspsps(country, "personal"),
      enableBanking.getApplication(),
    ]);
    return NextResponse.json({
      institutions: (result.aspsps ?? []).filter((institution) =>
        institution.psu_types?.includes("personal"),
      ),
      environment: application.environment,
      applicationActive: application.active,
      enabledCountries: application.countries,
      enabledServices: application.services,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load institutions.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
