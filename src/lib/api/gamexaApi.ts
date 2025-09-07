import axios from "axios";

// ==================== Config ====================
const BASE_URL = process.env.GAMEXA_BASE_URL || "https://api.gamexaglobal.com";
const API_TOKEN = process.env.GAMEXA_BEARER_TOKEN;

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    Authorization: `Bearer ${API_TOKEN}`,
    "Content-Type": "application/json",
  },
});

// ==================== Interfaces ====================
export interface GameXAAuthResponse {
  token: string;
  agent: {
    id: number;
    agent_code: string;
    name: string;
    email: string;
    role: string;
    balance: number;
  };
}

export interface GameXAGame {
  id: number;
  game_uid: string;
  game_name: string;
  provider_id: number;
  game_type: string;
  status: string;
  image_url: string;
  min_bet: number;
  max_bet: number;
  rtp: number;
  volatility: string;
  provider_code: string;
  provider_name: string;
  provider_logo: string;
  created_at: string;
  updated_at: string;
}

export interface GameXAGamesResponse {
  success: boolean;
  games: GameXAGame[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  filters: {
    search: string | null;
    provider: string | null;
    type: string | null;
    status: string;
  };
}

export interface GameXALaunchResponse {
  success: boolean;
  game_launch_url: string;
  session_id: string;
}

export interface AppGameFormat {
  id: string;
  name: string;
  img: string;
  device: string;
  title: string;
  categories: string;
  bm: string;
  demo: string;
  rewriterule: string;
  exitButton: string;
}

// ==================== Auth ====================
export const loginToGameXA = async (): Promise<GameXAAuthResponse> => {
  const { data } = await api.post("/api/auth/login", {
    agent_code: process.env.GAMEXA_AGENT_CODE,
    password: process.env.GAMEXA_PASSWORD,
  });
  return data;
};

// ==================== Games ====================
export const fetchAllGames = async (params: { search?: string; [key: string]: any } = {}): Promise<GameXAGamesResponse> => {
  // Try different search parameter names that GameXA API might accept
  const { search, ...otherParams } = params;
  const searchParams = search ? {
    q: search,
    query: search,
    search: search,
    ...otherParams
  } : otherParams;
  
  const { data } = await api.get("/api/games", {
    params: { limit: 5000, status: "active", ...searchParams },
  });
  return data;
};

// Proxy function for frontend to call Next.js API route instead of GameXA API directly
export const fetchAllGamesProxy = async (): Promise<GameXAGamesResponse> => {
  try {
    const response = await fetch("/api/games/list", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ game_type: "all" }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    
    // Transform the response to match GameXAGamesResponse format
    if (result && result.success) {
      // Since the proxy returns games organized by category/provider,
      // we need to flatten them into a single array
      const allGames: GameXAGame[] = [];
      Object.values(result.gamesList).forEach((games: any) => {
        games.forEach((game: any) => {
          // Convert app format back to GameXAGame format
          allGames.push({
            id: parseInt(game.id) || 0,
            game_uid: game.id,
            game_name: game.name,
            provider_id: 0,
            game_type: game.categories,
            status: "active",
            image_url: game.img,
            min_bet: 0,
            max_bet: 0,
            rtp: 0,
            volatility: "",
            provider_code: game.title,
            provider_name: game.title,
            provider_logo: "",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        });
      });

      return {
        success: true,
        games: allGames,
        pagination: {
          page: 1,
          limit: allGames.length,
          total: allGames.length,
          pages: 1,
          hasNext: false,
          hasPrev: false,
        },
        filters: {
          search: null,
          provider: null,
          type: null,
          status: "active",
        },
      };
    } else {
      throw new Error(result.error || "Failed to fetch games");
    }
  } catch (error) {
    console.error("Error fetching games through proxy:", error);
    throw error;
  }
};

let cachedToken: string | null = null;
let tokenExpiry: number | null = null;

async function getAuthToken(): Promise<string> {
  console.log("getAuthToken called");
  const now = Date.now();
  if (cachedToken && tokenExpiry && now < tokenExpiry) {
    console.log("Using cached token");
    return cachedToken;
  }

  console.log("Fetching new auth token");
  const response = await fetch("/api/gamexa/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      agent_code: process.env.NEXT_PUBLIC_GAMEXA_AGENT_CODE,
      password: process.env.NEXT_PUBLIC_GAMEXA_PASSWORD,
    }),
  });
  console.log("Auth response:", response.status, response.statusText);

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Auth failed:", errorText);
    throw new Error("Failed to authenticate with GameXA API");
  }

  const data = await response.json();
  console.log("Auth data:", data);
  cachedToken = data.token as string;
  // Assuming token expires in 1 hour, adjust if API provides expiry info
  tokenExpiry = now + 3600 * 1000;
  return cachedToken;
}

export const launchGame = async (
  playerId: string,
  gameUid: string,
  lobbyUrl?: string
): Promise<GameXALaunchResponse> => {
  console.log("launchGame called with:", { playerId, gameUid, lobbyUrl });
  const token = await getAuthToken();

  const payload: any = {
    player_id: playerId,
    game_uid: gameUid,
  };
  if (lobbyUrl) payload.lobby_url = lobbyUrl;

  console.log("Making request to /api/gamexa/launch with payload:", payload);
  const response = await fetch("/api/gamexa/launch", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  console.log("Response from /api/gamexa/launch:", response.status, response.statusText);

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Error launching game:", errorText);
    throw new Error(`Failed to launch game: ${errorText}`);
  }

  const data = await response.json();
  console.log("Game launch response data:", data);
  return data;
};

// ==================== Converter ====================
export const convertGameXAToAppFormat = (gamexaGames: GameXAGamesResponse): AppGameFormat[] => {
  if (!gamexaGames || !gamexaGames.games) return [];

  return gamexaGames.games.map((game: GameXAGame) => {
    let category;
    switch (game.game_type) {
      case "slot":
        category = "slots";
        break;
      case "table":
      case "card":
        category = "live_dealers";
        break;
      case "lottery":
        category = "lottery";
        break;
      case "sports":
        category = "sport";
        break;
      case "poker":
      case "video_poker":
        category = "video_poker";
        break;
        case "fishing":
        category = "fishing";
        break;
       default:
        category = "slots";
    }

    return {
      id: game.game_uid,
      name: game.game_name,
      img: game.image_url,
      device: "mobile,desktop",
      title: game.provider_code,
      categories: category,
      bm: "0",
      demo: "1",
      rewriterule: "0",
      exitButton: "1",
    };
  });
};

// ==================== Player Management ====================
export const createPlayer = async (data: {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  currency?: string;
  password: string;
}) => {
  const playerData = { ...data, currency: data.currency || "BDT" };
  const { data: res } = await api.post("/api/players", playerData);
  return res;
};

export const getAllPlayers = async (params = {}) => {
  const { data } = await api.get("/api/players", { params });
  return data;
};

export const getPlayerBalance = async (playerId: number) => {
  const { data } = await api.get(`/api/players/${playerId}/balance`);
  return data;
};

// ==================== Transactions ====================
export const depositToPlayer = async (playerId: number, data: { amount: number; description?: string }) => {
  const { data: res } = await api.post(`/api/players/${playerId}/deposit`, data);
  return res;
};

export const withdrawFromPlayer = async (playerId: number, data: { amount: number; description?: string }) => {
  const { data: res } = await api.post(`/api/players/${playerId}/withdraw`, data);
  return res;
};

export const getPlayerTransactions = async (playerId: number, params = {}) => {
  const { data } = await api.get(`/api/players/${playerId}/transactions`, { params });
  return data;
};

export const getAllTransactions = async (params = {}) => {
  const { data } = await api.get("/api/transactions", { params });
  return data;
};

export const getTransactionStats = async () => {
  const { data } = await api.get("/api/transactions/stats");
  return data;
};

// ==================== Providers ====================
export const getAllProviders = async () => {
  const { data } = await api.get("/api/games/providers");
  return data;
};

export const getProviderGames = async (providerCode: string, params = {}) => {
  const { data } = await api.get(`/api/games/provider/${providerCode}`, {
    params: { limit: 100, status: "active", ...params },
  });
  return data;
};
