//Version 1: FormationServices.ts (Original - Non optimisé)

import { IFormation, ResponseInterface } from "./interfaces";
import { getConsumptions, getFormations, getUserBookmarks } from "./api";

// Type factice pour AppDispatch
type AppDispatch = (action: any) => Promise<any>;

export const getDataFormationsStudent = async (
  userUuid: string,
  dispatch: AppDispatch,
  setFormationsSubcribedWithConsumptions: (fis: IFormation[]) => void,
  setFormationsFavorite: (fis: IFormation[]) => void,
  setFormationsSubscribed: (fis: IFormation[]) => void,
  setFormationsFinished: (fis: IFormation[]) => void
): Promise<void> => {
  // 1. Récupération des consommations
  const result1: ResponseInterface = await dispatch(
    getConsumptions({
      token: localStorage.getItem("token") || "",
      filters: { userUuid },
    })
  );
  if (result1.payload.error === true) {
    console.error("Failed to get consumptions");
    return;
  }
  let consumptions = [];
  if (result1.payload.error === false) {
    consumptions = result1.payload.data;
  }
  // 2. Traitement des formations par progression
  const formationsSubcribedWithConsumptions = [];
  const formationsSubcribed = [];
  const formationsFinished = [];
  let formationsFavorite: any[] = [];
  if (consumptions.length > 0) {
    for (const sub of consumptions) {
      if (sub?.progressPercentage > 0 && sub?.progressPercentage < 100) {
        formationsSubcribedWithConsumptions.push(sub?.formation);
      } else if (sub?.progressPercentage === 0) {
        formationsSubcribed.push(sub?.formation);
      } else if (sub?.progressPercentage === 100) {
        formationsFinished.push(sub?.formation);
      }
    }
  }
  // 3. Récupération des favoris (appel séquentiel)
  const bookmarksResult: ResponseInterface = await dispatch(
    getUserBookmarks({
      token: localStorage.getItem("token") || "",
      filters: { userUuid },
    })
  );
  if (bookmarksResult.payload.error === false && bookmarksResult.payload.data) {
    formationsFavorite = bookmarksResult.payload.data.map(
      (bookmark: any) => bookmark.formation
    );
  }
  // 4. Mise à jour des states
  setFormationsSubcribedWithConsumptions(formationsSubcribedWithConsumptions);
  setFormationsFinished(formationsFinished);
  setFormationsSubscribed(formationsSubcribed);
  setFormationsFavorite(formationsFavorite);
};
// Fonction pour auteurs (similaire mais avec logique diﬀérente)
export const getDataFormationsAuthor = async (
  token: string,
  dispatch: AppDispatch,
  filters: any = null
): Promise<void> => {
  // Récupération des formations publiées
  const result: ResponseInterface = await dispatch(
    getFormations({
      token,
      filters: { ...filters, state: "published", "order[createdAt]": "DESC" },
    })
  );
  const formationPublished = result.payload.data;
  if (result.payload.error === true) {
    console.error("Error getting published formations");
    return;
  }
  // Récupération des formations en cours (appel séquentiel)
  const result2: ResponseInterface = await dispatch(
    getFormations({
      token,
      filters: {
        ...filters,
        states: [
          "in_progress",
          "submitted",
          "validated",
          "document_in_progress",
          "document_submitted",
        ],
        "order[createdAt]": "DESC",
      },
    })
  );
  const formationInProgress = result2.payload.data;
  if (result2.payload.error === true) {
    console.error("Error getting in-progress formations");
    return;
  }
  // Traitement et dispatch Redux
  // ... (logique de traitement)
};

/**
 * Caractéristiques:
●Fonctionne correctement
●Appels API séquentiels (lent)
●Pas de cache
●Code répétitif
 */
