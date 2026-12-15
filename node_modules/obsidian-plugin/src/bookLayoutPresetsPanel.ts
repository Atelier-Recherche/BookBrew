import type frType from "./locales/fr.json";
import type { BookCompileMeta, BookLayoutState, VaultCompilePaths } from "@obbwasm/core";
import { Notice, type App } from "obsidian";
import { confirmModal } from "./confirmModal.js";

type Fr = typeof frType;

function doc(): Document {
  return activeDocument;
}

export type StoredBookPreset = {
  id: string;
  name: string;
  updatedAt: string;
  payload: BookLayoutState;
  vaultCompilePaths?: VaultCompilePaths;
  bookCompileMeta?: BookCompileMeta;
};

export type PresetLoadDetail =
  | { kind: "stored"; id: string }
  | { kind: "file"; relPath: string };

export type BookLayoutPresetsApi = {
  app: App;
  listStored(): StoredBookPreset[];
  listFilePresets(): { relPath: string; label: string }[];
  /** Si `overwriteId` est fourni, remplace le préréglage existant de cet id (même nom). */
  saveCurrentAs(name: string, overwriteId?: string): Promise<void>;
  loadStored(id: string): Promise<void>;
  deleteStored(id: string): Promise<void>;
  loadFromFile(relPath: string): Promise<void>;
  onChanged(): Promise<void>;
  /** Après chargement réussi (Notice côté plugin, etc.). */
  onPresetLoaded?: (d: PresetLoadDetail) => void | Promise<void>;
  /** Après enregistrement dans l’extension. */
  onPresetSaved?: (name: string) => void | Promise<void>;
};

export function mountBookLayoutPresetsPanel(root: HTMLElement, fr: Fr, api: BookLayoutPresetsApi): void {
  const d = doc();
  root.replaceChildren();
  root.className = "obb-book-presets-panel";

  const h = d.createElement("h4");
  h.className = "obb-book-options-heading";
  h.textContent = fr.ui.bookLayoutPresets;
  root.appendChild(h);

  const row1 = d.createElement("div");
  row1.className = "obbwasm-field-row";
  const nameInp = d.createElement("input");
  nameInp.type = "text";
  nameInp.className = "obbwasm-field-input";
  nameInp.placeholder = fr.ui.presetNamePlaceholder;
  const saveBtn = d.createElement("button");
  saveBtn.type = "button";
  saveBtn.textContent = fr.ui.presetSave;
  saveBtn.classList.add("mod-cta");
  saveBtn.addEventListener("click", () => {
    void (async () => {
      const name = nameInp.value.trim() || "Préréglage";
      const key = name.trim().toLowerCase();
      const dup = api.listStored().find((p) => p.name.trim().toLowerCase() === key);
      let overwriteId: string | undefined;
      if (dup) {
        const msg = fr.ui.presetOverwriteConfirm.replace("{{name}}", dup.name);
        const ok = await confirmModal(api.app, msg);
        if (!ok) return;
        overwriteId = dup.id;
      }
      try {
        await api.saveCurrentAs(name, overwriteId);
        nameInp.value = "";
        await api.onPresetSaved?.(name);
        await api.onChanged();
        redraw();
      } catch (e) {
        new Notice((e as Error).message, 8000);
      }
    })();
  });
  row1.append(nameInp, saveBtn);
  root.appendChild(row1);

  const row2 = d.createElement("div");
  row2.className = "obbwasm-field-row";
  const sel = d.createElement("select");
  sel.className = "dropdown";
  const loadBtn = d.createElement("button");
  loadBtn.type = "button";
  loadBtn.textContent = fr.ui.presetLoad;
  loadBtn.addEventListener("click", () => {
    void (async () => {
      const v = sel.value;
      if (!v) return;
      if (v.startsWith("file:")) {
        const rel = v.slice("file:".length);
        await api.loadFromFile(rel);
        await api.onPresetLoaded?.({ kind: "file", relPath: rel });
      } else {
        await api.loadStored(v);
        await api.onPresetLoaded?.({ kind: "stored", id: v });
      }
      await api.onChanged();
    })();
  });
  const delBtn = d.createElement("button");
  delBtn.type = "button";
  delBtn.textContent = fr.ui.presetDelete;
  delBtn.addEventListener("click", () => {
    void (async () => {
      const v = sel.value;
      if (!v || v.startsWith("file:")) return;
      await api.deleteStored(v);
      await api.onChanged();
      redraw();
    })();
  });
  row2.appendChild(sel);
  row2.appendChild(loadBtn);
  row2.appendChild(delBtn);
  root.appendChild(row2);

  const hint = d.createElement("p");
  hint.className = "obbwasm-help-text";
  hint.textContent = fr.ui.presetFilesHint;
  root.appendChild(hint);

  function redraw() {
    const cur = sel.value;
    sel.replaceChildren();
    const stored = api.listStored();
    const files = api.listFilePresets();
    if (stored.length === 0 && files.length === 0) {
      const o = d.createElement("option");
      o.value = "";
      o.textContent = fr.ui.presetStoredEmpty;
      sel.appendChild(o);
      return;
    }
    for (const p of stored) {
      const o = d.createElement("option");
      o.value = p.id;
      o.textContent = `${p.name} (${fr.ui.presetSourceExtension})`;
      sel.appendChild(o);
    }
    for (const f of files) {
      const o = d.createElement("option");
      o.value = `file:${f.relPath}`;
      o.textContent = `${f.label} (${fr.ui.presetSourceFile})`;
      sel.appendChild(o);
    }
    if (cur && [...sel.options].some((x) => x.value === cur)) sel.value = cur;
  }

  redraw();
}
