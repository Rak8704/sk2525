import React from "react";
import { Title } from "../../types/game";

/**
 * Utility function to get a properly formatted display name for game providers
 * @param providerName - The provider name from the Title enum or string
 * @returns Formatted provider display name
 */
export const getProviderDisplayName = (providerName: Title | string): string => {
  // Convert provider name to a more readable format
  const providerMap: Record<string, string> = {
    [Title.Evolution]: "EVOLUTION",
    [Title.NetEnt]: "NETENT",
    [Title.Pgsoft]: "PG SOFT",
    [Title.Playngo]: "PLAY'N GO",
    [Title.RedTiger]: "RED TIGER",
    [Title.Microgaming]: "MICROGAMING",
    [Title.Jili]: "JILI",
    [Title.Amatic]: "AMATIC",
    [Title.AmigoGaming]: "AMIGO GAMING",
    [Title.Apex]: "APEX",
    [Title.Apollo]: "APOLLO",
    [Title.Aristocrat]: "ARISTOCRAT",
    [Title.Bingo]: "BINGO",
    [Title.Booming]: "BOOMING",
    [Title.Egt]: "EGT",
    [Title.Firekirin]: "FIRE KIRIN",
    [Title.Goldenrace]: "GOLDEN RACE",
    [Title.Habanero]: "HABANERO",
    [Title.Igt]: "IGT",
    [Title.Kajot]: "KAJOT",
    [Title.Keno]: "KENO",
    [Title.Mancala]: "MANCALA",
    [Title.Pragmatic]: "PRAGMATIC PLAY",
    [Title.Quickspin]: "QUICKSPIN",
    [Title.Rubyplay]: "RUBY PLAY",
    [Title.Vegas]: "VEGAS",
    [Title.Wazdan]: "WAZDAN",
    [Title.Zitro]: "ZITRO",
    [Title.FastGames]: "FAST GAMES",
    [Title.SportBetting]: "SPORT BETTING",
    [Title.Ainsworth]: "AINSWORTH",
    [Title.Egaming]: "EGAMING",
    [Title.Fish]: "FISH",
    [Title.Igrosoft]: "IGROSOFT",
    [Title.Merkur]: "MERKUR",
    [Title.Novomatic]: "NOVOMATIC",
    [Title.Roulette]: "ROULETTE",
    [Title.ScientificGames]: "SCIENTIFIC GAMES",
    [Title.TableGames]: "TABLE GAMES",
  };
  
  return providerMap[providerName as Title] || providerName.toString().toUpperCase();
};

/**
 * Component for displaying provider name with consistent styling
 * @param providerName - The provider name from the Title enum or string
 * @param className - Additional CSS classes
 * @returns JSX element with formatted provider name
 */
export const ProviderNameDisplay: React.FC<{
  providerName: Title | string;
  className?: string;
}> = ({ providerName, className = "" }) => {
  const displayName = getProviderDisplayName(providerName);
  
  return (
    <span className={className} title={displayName}>
      {displayName}
    </span>
  );
};