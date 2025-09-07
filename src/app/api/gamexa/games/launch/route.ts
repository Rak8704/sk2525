import { NextRequest } from 'next/server';

const BASE_URL = process.env.GAMEXA_BASE_URL || 'https://api.gamexaglobal.com';
const AGENT_CODE = process.env.GAMEXA_AGENT_CODE!;
const PASSWORD = process.env.GAMEXA_PASSWORD!;

// ===============================
// 1️⃣ Get Auth Token
// ===============================
async function getAuthToken(): Promise<string> {
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ agent_code: AGENT_CODE, password: PASSWORD }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Authentication failed: ${text}`);
  }

  const data = await res.json();
  return data.token;
}

// ===============================
// 2️⃣ Launch Game
// ===============================
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    console.log("Launch Request Body:", body); // Debug log

    // ফ্রন্টএন্ড থেকে সঠিক প্যারামিটার এসেছে কিনা চেক করো
    const { player_id, game_uid, lobby_url } = body;

    if (!player_id || !game_uid) {
      return new Response(
        JSON.stringify({ success: false, error: 'player_id এবং game_uid লাগবে' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const token = await getAuthToken();

    const payload: any = { player_id, game_uid };
    if (lobby_url) payload.lobby_url = lobby_url;

    const res = await fetch(`${BASE_URL}/api/games/launch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      console.error("Game Launch Error:", data);
      return new Response(JSON.stringify({ success: false, error: data }), {
        status: res.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ success: true, ...data }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error("Launch Game API Error:", error.message);
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
