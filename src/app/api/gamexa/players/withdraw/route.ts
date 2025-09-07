import { NextResponse } from "next/server";
import axios from "axios";
import { prisma } from "@/lib/prisma"; // <-- path fix
import { GAMEXA_CONFIG, GAMEXA_HEADERS } from "@/lib/constants/gamexa";
import { convertBDTToIDR } from "@/lib/utils";

// GameXA token helper
async function getAuthToken(): Promise<string> {
  const response = await axios.post(
    `${GAMEXA_CONFIG.BASE_URL}/api/auth/login`,
    { agent_code: GAMEXA_CONFIG.AGENT_CODE, password: GAMEXA_CONFIG.PASSWORD },
    { headers: GAMEXA_HEADERS }
  );
  return response.data.token;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { playerId, amount } = body;

    if (!playerId || !amount) {
      return NextResponse.json({ error: "playerId and amount required" }, { status: 400 });
    }

    // Get GameXA token
    const token = await getAuthToken();

    // Convert amount from BDT to IDR for GameXA API
    const amountInIDR = convertBDTToIDR(amount);

    // Withdraw from GameXA
    const gamexaResponse = await axios.post(
      `${GAMEXA_CONFIG.BASE_URL}/api/players/${playerId}/withdraw`,
      { amount: amountInIDR },
      { headers: { ...GAMEXA_HEADERS, Authorization: `Bearer ${token}` } }
    );

    // Save withdraw in Prisma (store original BDT amount)
    const withdraw = await prisma.transaction.create({
      data: {
        transactionId: gamexaResponse.data.transactionId || `tx_${Date.now()}`,
        playerId: playerId,
        amount: amount, // Store original BDT amount
        status: "PENDING",
      },
    });

    return NextResponse.json({ success: true, withdraw, raw: gamexaResponse.data });
  } catch (err: any) {
    if (axios.isAxiosError(err)) {
      console.error("Axios error:", err.response?.data, err.response?.status);
      return NextResponse.json(
        { error: err.response?.data?.message || "Axios error", raw: err.response?.data },
        { status: err.response?.status || 500 }
      );
    }

    console.error("Unknown error:", err);
    return NextResponse.json({ error: err.message || "Unknown error" }, { status: 500 });
  }
}
