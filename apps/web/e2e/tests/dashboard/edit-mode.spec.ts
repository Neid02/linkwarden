import { Page } from "@playwright/test";
import { expect, test } from "../../index";

/**
 * Vérifie le comportement du mode édition groupé :
 * - Fermer une boîte de dialogue (édition ou suppression) SANS valider
 *   => le mode édition reste actif.
 * - Valider une édition ou une suppression groupée => le mode édition est quitté.
 *
 * Chaque test crée ses propres données (collections + lien) via l'API dans
 * `beforeEach` et les supprime dans `afterEach` : aucun couplage aux données
 * globales, exécution ordonnable et répétable.
 */
test.describe(
  "Edit mode persistence",
  { tag: "@edit-mode" },
  async () => {
    let sourceCollectionName: string;
    let targetCollectionName: string;
    let sourceCollectionId: number;
    let targetCollectionId: number;

    test.beforeEach(async ({ page }) => {
      // Données isolées et uniques par test (le bouton "mode édition"
      // n'apparaît que s'il y a au moins un lien). Les IDs des collections
      // créées sont conservés pour un nettoyage fiable dans afterEach.
      const suffix = Date.now();
      sourceCollectionName = `E2E Edit Mode ${suffix}`;
      targetCollectionName = `E2E Edit Mode Target ${suffix}`;

      const srcRes = await page.request.post("/api/v1/collections", {
        data: { name: sourceCollectionName },
      });
      expect(srcRes.ok()).toBeTruthy();
      sourceCollectionId = (await srcRes.json()).response.id;

      const tgtRes = await page.request.post("/api/v1/collections", {
        data: { name: targetCollectionName },
      });
      expect(tgtRes.ok()).toBeTruthy();
      targetCollectionId = (await tgtRes.json()).response.id;

      const linkRes = await page.request.post("/api/v1/links", {
        data: {
          url: "https://example.com",
          collection: { name: sourceCollectionName },
        },
      });
      expect(linkRes.ok()).toBeTruthy();
    });

    test.afterEach(async ({ page }) => {
      // Nettoyage : supprime les collections créées (et leurs liens) par ID.
      for (const id of [sourceCollectionId, targetCollectionId]) {
        if (id) {
          const delRes = await page.request.delete(`/api/v1/collections/${id}`);
          expect(delRes.ok()).toBeTruthy();
        }
      }
    });

    // Active le mode édition puis sélectionne tous les liens pour
    // débloquer les actions groupées (édition / suppression).
    const enableEditModeAndSelectAll = async (page: Page) => {
      await page.goto("/links");

      await page.getByTestId("edit-mode-toggle").click();
      await expect(page.getByTestId("edit-mode-toolbar")).toBeVisible();

      await page.getByTestId("select-all-checkbox").check();
      // Les boutons groupés sont désactivés tant qu'aucun lien n'est sélectionné.
      await expect(page.getByTestId("bulk-edit-button")).toBeEnabled();
    };

    test("Fermer la boîte d'édition sans valider garde le mode édition actif", async ({
      page,
    }) => {
      await enableEditModeAndSelectAll(page);

      // Ouvre la boîte de dialogue d'édition groupée
      await page.getByTestId("bulk-edit-button").click();
      await expect(page.getByTestId("modal-container")).toBeVisible();

      // Ferme SANS valider
      await page.getByTestId("close-modal-button").click();
      await expect(page.getByTestId("modal-container")).not.toBeVisible();

      // Le mode édition doit rester actif
      await expect(page.getByTestId("edit-mode-toolbar")).toBeVisible();
    });

    test("Fermer la boîte de suppression sans confirmer garde le mode édition actif", async ({
      page,
    }) => {
      await enableEditModeAndSelectAll(page);

      // Ouvre la boîte de dialogue de suppression groupée
      await page.getByTestId("bulk-delete-button").click();
      await expect(page.getByTestId("modal-container")).toBeVisible();

      // Ferme SANS confirmer
      await page.getByTestId("close-modal-button").click();
      await expect(page.getByTestId("modal-container")).not.toBeVisible();

      // Le mode édition doit rester actif
      await expect(page.getByTestId("edit-mode-toolbar")).toBeVisible();
    });

    test("Valider une suppression groupée quitte le mode édition", async ({
      page,
    }) => {
      await enableEditModeAndSelectAll(page);

      await page.getByTestId("bulk-delete-button").click();
      await expect(page.getByTestId("modal-container")).toBeVisible();

      // Confirme la suppression : mutation réussie => mode édition quitté
      await page.getByTestId("bulk-delete-confirm").click();
      await expect(page.getByTestId("modal-container")).not.toBeVisible();
      await expect(page.getByTestId("edit-mode-toolbar")).not.toBeVisible();
    });

    test("Valider une édition groupée (déplacer vers une collection) quitte le mode édition", async ({
      page,
    }) => {
      await enableEditModeAndSelectAll(page);

      await page.getByTestId("bulk-edit-button").click();
      await expect(page.getByTestId("modal-container")).toBeVisible();

      // Déplacer vers la seconde collection.
      // (les options de react-select sont rendues par un composant personnalisé
      // : ni role="option", ni classe react-select__option. On cible donc
      // l'option directement dans la liste du menu.)
      await page.getByRole("combobox").first().click();
      await page
        .locator(".react-select__menu-list > div", { hasText: targetCollectionName })
        .first()
        .click();

      await page.getByTestId("bulk-edit-submit").click();
      await expect(page.getByTestId("modal-container")).not.toBeVisible();
      await expect(page.getByTestId("edit-mode-toolbar")).not.toBeVisible();
    });
  }
);
