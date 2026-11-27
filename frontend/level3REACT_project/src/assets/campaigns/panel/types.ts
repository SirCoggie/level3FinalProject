export type PlayerStatus =
  | "normal"
  | "poisoned"
  | "dead"
  | "rage"
  | "insane"
  | "love-sick";

export const PLAYER_STATUSES: PlayerStatus[] = [
  "normal",
  "poisoned",
  "dead",
  "rage",
  "insane",
  "love-sick",
];

export type SheetValue = string | number;

export type SheetField = { name: string; default: SheetValue };

export type Character = {
  id: string;
  user_id: string;
  name: string;
  sheet_data: Record<string, SheetValue>;
  notes: string | null;
  is_active: boolean;
  created_at: string;
};

export type Member = {
  id: string;
  user_id: string;
  role: "gm" | "players";
  status: PlayerStatus;
  can_roll_dice: boolean;
  joined_at: string;
  display_name: string;
};

export function memberName(member: Member | undefined): string {
  return member?.display_name || "Unknown player";
}

export type Campaign = {
  id: string;
  name: string;
  description?: string | null;
  is_active?: boolean;
};

export type GameSys = {
  id: string;
  name: string;
  sheet_template: { fields: SheetField[] } | null;
};

export type CampaignData = {
  id: string;
  name: string;
  description: string | null;
  gm_user_id: string;
  game_system_id: string | null;
  is_active: boolean;
  dice_rolling_paused: boolean;
  created_at: string;
  updated_at: string;
};
