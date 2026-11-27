import { api, errorHandler } from "../../authentification/api";
import { useState } from "react";
import { toast } from "react-toastify";
import type { Character, SheetValue, SheetField } from "./types";
import * as ui from "../../../ui";

type Props = {
  character: Character;
  ownerName: string;
  isGM: boolean;
  campaignId: string;
  sheetFields: SheetField[];
  myUserId: string;
  onChanged: () => void;
};

export default function CharacterCard({
  character,
  ownerName,
  isGM,
  campaignId,
  sheetFields,
  myUserId,
  onChanged,
}: Props) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftNotes, setDraftNotes] = useState("");
  const [draftSheet, setDraftSheet] = useState<Record<string, SheetValue>>({});

  const url = `/campaigns/${campaignId}/characters/${character.id}`;
  const canEditSheet = isGM || character.user_id === myUserId;

  function valueOf(field: SheetField): SheetValue {
    return character.sheet_data[field.name] ?? field.default;
  }

  function startEditing() {
    setDraftName(character.name);
    setDraftNotes(character.notes ?? "");
    const draft: Record<string, SheetValue> = {};
    for (const field of sheetFields) {
      draft[field.name] = valueOf(field);
    }
    setDraftSheet(draft);
    setIsEditing(true);
  }

  function updateState(field: SheetField, text: string) {
    const value = typeof field.default === "number" ? Number(text) : text;
    setDraftSheet({ ...draftSheet, [field.name]: value });
  }

  async function saveChanges() {
    try {
      if (isGM) {
        await api.patch(url, {
          name: draftName,
          notes: draftNotes,
          sheet_data: draftSheet,
        });
      } else {
        await api.patch(`${url}/game_sheet`, { sheet_data: draftSheet });
      }
      setIsEditing(false);
      toast.success("Character saved!");
      onChanged();
    } catch (error) {
      toast.error(errorHandler(error));
    }
  }

  async function retire() {
    if (!window.confirm(`Retire ${character.name}?`)) return;
    try {
      await api.patch(url, { is_active: false });
      onChanged();
    } catch (error) {
      toast.error(errorHandler(error));
    }
  }

  if (isEditing) {
    return (
      <div className={`${ui.card()} ${ui.stack}`}>
        <label className={ui.label}>
          Name
          <input
            className={ui.input}
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
          />
        </label>

        <div className={ui.sheet}>
          {sheetFields.map((field) => (
            <label key={field.name} className={ui.label}>
              {field.name}
              <input
                className={ui.input}
                type={typeof field.default === "number" ? "number" : "text"}
                value={draftSheet[field.name] ?? ""}
                onChange={(e) => updateState(field, e.target.value)}
              />
            </label>
          ))}
        </div>

        <label className={ui.label}>
          Notes
          <textarea
            className={ui.textarea}
            value={draftNotes}
            onChange={(e) => setDraftNotes(e.target.value)}
          />
        </label>

        <div className={ui.row}>
          <button
            type="button"
            className={ui.button("primary")}
            onClick={saveChanges}
          >
            Save
          </button>
          <button
            type="button"
            className={ui.button("ghost")}
            onClick={() => setIsEditing(false)}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={ui.card(!character.is_active)}>
      <h3 className={ui.cardTitle}>
        {character.name}
        <small className={ui.muted}>({ownerName})</small>
        {!character.is_active && <span className={ui.badge()}>Retired</span>}
      </h3>

      {sheetFields.length > 0 && (
        <dl className={ui.sheet}>
          {sheetFields.map((field) => {
            const value = valueOf(field);
            return (
              <div key={field.name} className={ui.sheetCell}>
                <dt className={ui.sheetLabel}>{field.name}</dt>
                <dd className={ui.sheetValue}>
                  {value === "" || value == null ? "-" : String(value)}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
      {character.notes && <p className={ui.mutedP}>{character.notes}</p>}

      {canEditSheet && (
        <div className={ui.row}>
          <button
            type="button"
            className={ui.button("stone", "sm")}
            onClick={startEditing}
          >
            Edit
          </button>

          {isGM && character.is_active && (
            <button
              type="button"
              className={ui.button("danger", "sm")}
              onClick={retire}
            >
              Retire
            </button>
          )}
        </div>
      )}
    </div>
  );
}
