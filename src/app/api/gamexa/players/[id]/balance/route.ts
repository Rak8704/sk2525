import { NextRequest, NextResponse } from "next/server";
import { getPlayerBalance } from "@/lib/api/gamexaApi";
import { convertIDRToBDT } from "@/lib/utils";

interface Params {
  params: { id: string };
}

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const playerId = Number(params.id); // 🔹 convert string to number
    if (isNaN(playerId)) {
      return NextResponse.json({ success: false, error: "Invalid player id" }, { status: 400 });
    }

    const data = await getPlayerBalance(playerId);

    // Convert balance from IDR to BDT for client display
    if (data && data.success && data.balance !== undefined) {
      const convertedBalance = convertIDRToBDT(data.balance);
      return NextResponse.json({
        ...data,
        balance: convertedBalance
      }, { status: 200 });
    }

    return NextResponse.json(data, { status: 200 });
  } catch (error: any) {
    console.error(`GET /api/players/${params.id}/balance error:`, error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
