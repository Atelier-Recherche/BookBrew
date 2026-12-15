import { App, Modal, Setting } from "obsidian";

/** Remplace `window.confirm` (rejeté par le linter store Obsidian). */
export function confirmModal(app: App, message: string, title = "Confirmation"): Promise<boolean> {
  return new Promise((resolve) => {
    const modal = new (class extends Modal {
      private settled = false;

      constructor() {
        super(app);
      }

      onOpen(): void {
        const { contentEl } = this;
        contentEl.empty();
        contentEl.createEl("h2", { text: title });
        contentEl.createEl("p", { text: message });
        new Setting(contentEl)
          .addButton((b) =>
            b.setButtonText("Annuler").onClick(() => {
              this.settled = true;
              this.close();
              resolve(false);
            }),
          )
          .addButton((b) =>
            b
              .setButtonText("OK")
              .setCta()
              .onClick(() => {
                this.settled = true;
                this.close();
                resolve(true);
              }),
          );
      }

      onClose(): void {
        if (!this.settled) resolve(false);
        this.contentEl.empty();
      }
    })();
    modal.open();
  });
}
