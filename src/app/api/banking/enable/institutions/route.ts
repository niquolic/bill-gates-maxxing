import { NextRequest, NextResponse } from "next/server";
import { enableBanking } from "@/lib/banking/enable-banking";
import { assertLocalSingleUserMode } from "@/lib/single-user";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    assertLocalSingleUserMode(request);
    const country = (request.nextUrl.searchParams.get("country") ?? "FR").toUpperCase();

    if (!/^[A-Z]{2}$/.test(country)) {
      return NextResponse.json({ error: "Invalid country code." }, { status: 400 });
    }

    // This application currently connects personal payment accounts (AIS), not business accounts or PIS.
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
    }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load institutions.";
    const status = message.includes("local development server") ? 403 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
