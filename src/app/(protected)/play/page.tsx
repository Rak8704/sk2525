"use client";

import SecondaryButton from "@/components/buttons/SecondaryButton";
import GameOpeningLoader from "@/components/loader/GameOpeningLoader";
import useGetCurrentUser from "@/hook/useCurrentUser";
import { createPlayer, launchGameFromAnyAPI, isGameXAGameCheck } from "@/lib/features/gameService";
import { useOpenGameMutation } from "@/lib/features/gamesApiSlice";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useState } from "react";

const Play = () => {
  const [openGame] = useOpenGameMutation();
  const [isIframeLoading, setIsLoading] = useState(true);
  const [iframe, setIframe] = useState("");
  const [error, setError] = useState(false);
  const [errorMessage, setErrorMessage] = useState("Game is not available");

  const router = useRouter();
  const searchParams = useSearchParams();
  const gameId = searchParams.get("gameId") || "";

  const user: any = useGetCurrentUser();

  // Function to get or create GameXA player
  const getPlayerId = async (user: any) => {
    console.log("Getting player ID for user:", user);
    
    // Check if user already has a playerId
    if (user.playerId) {
      console.log("Using existing playerId:", user.playerId);
      return user.playerId;
    }

    // Create player if not exists
    try {
      const playerData = {
        username: user.username || user.email?.split("@")[0] || "user_" + Date.now(),
        email: user.email || "",
        first_name: user.name?.split(" ")[0] || "User",
        last_name: user.name?.split(" ")[1] || "Player",
        phone: user.phone || "",
        password: "StrongPassword123!", // random or predefined
        currency: "BDT", // User sees BDT
        language: "en",
      };
      
      console.log("Creating player with data:", playerData);
      const player = await createPlayer(playerData);
      
      console.log("Created player:", player);
      return player.player_id || player.id;
    } catch (error) {
      console.error("Error creating player:", error);
      throw new Error("Failed to create player: " + (error as Error).message);
    }
  };

  useEffect(() => {
    if (!user) {
      setError(true);
      setErrorMessage("Please log in to play games");
      const timer = setTimeout(() => router.push("/login"), 2000);
      return () => clearTimeout(timer);
    }

    if (!user.phone) {
      setError(true);
      setErrorMessage("Session error. Please log in again.");
      const timer = setTimeout(() => router.push("/login"), 2000);
      return () => clearTimeout(timer);
    }

    if (!gameId || gameId.trim() === "") {
      setError(true);
      setErrorMessage("Invalid game selection");
      return;
    }

    const launch = async () => {
      try {
        console.log("Launching game with user:", user);
        const playerId = await getPlayerId(user); // ensure valid player_id
        console.log("Launching gameId:", gameId, "for playerId:", playerId);

        if (!playerId) {
          throw new Error("Player ID is missing after creation attempt");
        }

        const res = await launchGameFromAnyAPI(gameId, playerId, openGame);

        let url = "";
        let iframeMode = "1"; // default to iframe

        if (res?.content?.game?.url) {
          url = res.content.game.url;
          iframeMode = res.content.game.iframe || "1";
        } else if (res?.game_launch_url) {
          url = res.game_launch_url;
        } else {
          throw new Error("Invalid response structure");
        }

        if (iframeMode === "0") {
          window.location.href = url;
        } else {
          setIframe(url);
        }
      } catch (err: any) {
        console.error("Open game error:", err);
        setError(true);
        setErrorMessage("Failed to launch game. Please try again. Error: " + err.message);
      }
    };

    launch();
  }, [gameId, user, openGame, router]);

  return (
    <div className="w-full h-screen">
      {(isIframeLoading && !error) && <GameOpeningLoader />}

      {!isIframeLoading && !error && iframe && (
        <iframe
          src={iframe}
          className="w-full h-full border-0 rounded-b-lg"
          onLoad={() => setIsLoading(false)}
          allowFullScreen
        />
      )}

      {error && (
        <div className="w-full h-screen bg-[#006165] flex justify-center items-center">
          <div className="w-[280px] md:w-[320px] lg:w-[350px] bg-white overflow-hidden rounded-xl">
            <div className="h-[70%] w-full bg-red-500 px-8 py-2">
              <h3 className="text-2xl font-semibold text-white">Error</h3>
              <p className="text-sm font-normal text-white tracking-wide">{errorMessage}</p>
            </div>
            <div className="flex justify-end items-end pb-4 pr-4">
              <Link href="/" className="mt-4">
                <SecondaryButton>Go Home</SecondaryButton>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Play;
