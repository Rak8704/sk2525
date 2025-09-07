// src/app/api/gamexa/players/route.ts
import { NextResponse } from "next/server";
import axios from "axios";
import { prisma } from "lib/prisma"; // <-- Ensure this path is correct
import { GAMEXA_CONFIG, GAMEXA_HEADERS } from "@/lib/constants/gamexa";
import { convertBDTToIDR } from "@/lib/utils";

// ============================
// 1️⃣ Get Auth Token
// ============================
async function getAuthToken(): Promise<string> {
  try {
    const response = await axios.post(
      `${GAMEXA_CONFIG.BASE_URL}/api/auth/login`,
      {
        agent_code: GAMEXA_CONFIG.AGENT_CODE,
        password: GAMEXA_CONFIG.PASSWORD,
      },
      { headers: GAMEXA_HEADERS }
    );

    if (!response.data?.token) throw new Error("Token missing in auth response");
    return response.data.token;
  } catch (error: any) {
    console.error("Auth Error:", error.response?.data || error.message);
    throw new Error("Failed to authenticate with GameXA");
  }
}

// ============================
// 2️⃣ Create Player
// ============================
export async function POST(request: Request) {
  try {
    const body = await request.json();
    console.log("Creating player with body:", body);

    // Required fields
    const requiredFields = ["username", "password", "phone"];
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}`, received: body },
          { status: 400 }
        );
      }
    }

    // Handle full_name - either provided directly or combine first_name and last_name
    let full_name = body.full_name;
    if (!full_name) {
      if (!body.first_name || !body.last_name) {
        return NextResponse.json(
          { error: "Either full_name or both first_name and last_name are required", received: body },
          { status: 400 }
        );
      }
      full_name = `${body.first_name} ${body.last_name}`;
    }

    // Get GameXA token
    const token = await getAuthToken();

    // Always use IDR for GameXA API, regardless of what the client sends
    const currencyForGameXA = "IDR";

    // Call GameXA API to create player
    console.log("Calling GameXA API to create player");
    const response = await axios.post(
      `${GAMEXA_CONFIG.BASE_URL}/api/players`,
      {
        username: body.username,
        password: body.password,
        full_name: full_name,
        phone: body.phone,
        currency: currencyForGameXA,
      },
      {
        headers: {
          ...GAMEXA_HEADERS,
          Authorization: `Bearer ${token}`,
        },
      }
    );

    console.log("GameXA API response:", response.data);
    const gamexaPlayerId = response.data?.player?.id;
    if (!gamexaPlayerId) {
      return NextResponse.json(
        { error: "Player ID not found after creation", raw: response.data },
        { status: 500 }
      );
    }

    // Save player in Prisma DB
    console.log("Saving player to Prisma DB");
    const player = await prisma.player.create({
      data: {
        playerId: gamexaPlayerId.toString(),
        name: full_name,
        email: body.email || null, // optional
        status: "active",
      },
    });

    console.log("Player saved to DB:", player);
    return NextResponse.json({
      success: true,
      id: player.id, // Prisma ID
      player_id: gamexaPlayerId, // GameXA ID
      prisma_id: player.id,
      raw: response.data,
    });
  } catch (err: any) {
    console.error("Player create error:", err.response?.data || err.message);
    return NextResponse.json(
      { error: err.response?.data?.message || err.message || "Unknown error", details: err.response?.data || err.stack },
      { status: 500 }
    );
  }
}
