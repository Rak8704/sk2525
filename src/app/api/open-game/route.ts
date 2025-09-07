import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { GameContent } from "@/types/game";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch (jsonError) {
      console.error("JSON parsing error:", jsonError);
      return NextResponse.json(
        { error: "Invalid JSON in request body" },
        { status: 400 }
      );
    }
    
    const { gameId, demo = "0" } = body;

    if (!gameId) {
      return NextResponse.json(
        { error: "Game ID is required" },
        { status: 400 }
      );
    }

    // Generate a session ID for the game
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Mock game URL - in a real implementation, this would call your game provider API
    const gameUrl = `https://game-provider.example.com/game/${gameId}?sessionId=${sessionId}&demo=${demo}&playerId=${session.user.id}`;

    const gameContent: GameContent = {
      content: {
        game: {
          url: gameUrl,
          iframe: "1",
          sessionId: sessionId,
          width: "100%",
          vertical: "0",
          withoutFrame: "0",
          rewriterule: "0",
          localhost: "0",
          exitButton_mobile: "1",
          exitButton: "1",
          disableReload: "0",
          wager: demo === "0" ? "1" : "0",
          bonus: "0",
        },
        gameRes: {
          sessionId: sessionId,
        },
      },
    };

    return NextResponse.json(gameContent);
  } catch (error) {
    console.error("Error launching game:", error);
    return NextResponse.json(
      { error: "Failed to launch game" },
      { status: 500 }
    );
  }
}
