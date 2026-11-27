import axios from "axios";
import { api, errorHandler } from "../authentification/api";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Link, useParams } from "react-router-dom";
import MembersPanel from "./panel/memberPanel";
import CharacterPanel from "./panel/characterPanel";
import GMCard from "./panel/gmCard";
import InvitePanel from "./panel/invitePanel";
import DicePanel from "./panel/dicePanel";
import BackendConnection from "../ai/backendConnection";
import * as ui from "../../ui";
import type { SheetField, CampaignData } from "./panel/types";

export default function MainCampaignPage() {
  const { campaignId } = useParams<{ campaignId: string }>();
  const [sheetFields, setSheetfields] = useState<SheetField[]>([]);
  const [isGm, setIsGm] = useState(false);
  const [campaignData, setCampaignData] = useState<CampaignData | null>(null);
  const [userId, setUserId] = useState("");
  const [error, setError] = useState("");

  async function fetchSheet(
    gameId: string,
    signal?: AbortSignal,
  ): Promise<SheetField[]> {
    try {
      const response = await api.get(`/game_sheet/${gameId}`, { signal });
      return response.data.data.sheet_template?.fields ?? [];
    } catch (error) {
      if (!axios.isCancel(error)) toast.error(errorHandler(error));
      return [];
    }
  }

  async function loadPage(signal?: AbortSignal) {
    try {
      const response = await api.get(`/campaigns/${campaignId}`, { signal });
      const res = response.data;
      const gameId: string | null = res.data.game_system_id;
      const fields = gameId ? await fetchSheet(gameId, signal) : [];
      if (signal?.aborted) return;

      setSheetfields(fields);
      setIsGm(res.my_role === "gm");
      setUserId(res.user_id);
      setCampaignData(res.data);
    } catch (err) {
      if (axios.isCancel(err)) return;
      setError(errorHandler(err));
      toast.error(errorHandler(err));
    }
  }

  useEffect(() => {
    if (!campaignId) return;
    setCampaignData(null);
    setError("");
    const controller = new AbortController();
    loadPage(controller.signal);
    return () => controller.abort();
  }, [campaignId]);

  if (!campaignId) return <p className={ui.loading}>No campaign selected!</p>;
  if (error && !campaignData)
    return (
      <div className={ui.centerScreen}>
        <div className={`${ui.panel} ${ui.authCard} ${ui.stack}`}>
          <p className={ui.message(true)}>{error}</p>
          <Link to="/" className={ui.link}>
            Return home
          </Link>
        </div>
      </div>
    );
  if (!campaignData) return <p className={ui.loading}>Unrolling the map…</p>;

  return (
    <div className={ui.page}>
      <header className={ui.pageHeader}>
        <div>
          <h1 className={ui.h1}>{campaignData.name}</h1>
          <p className={ui.mutedP}>
            {campaignData.description ?? "No description yet!"}
          </p>
        </div>
        <div className={ui.row}>
          {!campaignData.is_active && (
            <span className={ui.badge()}>Frozen</span>
          )}
          {campaignData.dice_rolling_paused && (
            <span className={ui.badge("danger")}>Dice paused</span>
          )}
          <span className={isGm ? ui.badge("gold") : ui.badge()}>
            {isGm ? "Game Master" : "Player"}
          </span>
          {isGm && (
            <Link to="/campaigns" className={ui.button("ghost", "sm")}>
              All campaigns
            </Link>
          )}
        </div>
      </header>

      <div className={ui.campaignGrid}>
        <DicePanel campaignId={campaignId} isGM={isGm} />
        <CharacterPanel
          isGM={isGm}
          campaignId={campaignId}
          myUserId={userId}
          sheetFields={sheetFields}
        />
        <MembersPanel isGM={isGm} campaignId={campaignId} />

        {isGm && (
          <>
            <GMCard
              isGM={isGm}
              campaignId={campaignId}
              name={campaignData.name}
              description={campaignData.description}
              is_active={campaignData.is_active}
              dice_rolling_paused={campaignData.dice_rolling_paused}
              onChanged={() => loadPage()}
            />
            <InvitePanel isGM={isGm} campaignId={campaignId} />
            <BackendConnection campaignId={campaignId} />
          </>
        )}
      </div>
    </div>
  );
}
