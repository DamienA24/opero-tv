/**
 * SimpleStrategy - Version basique sans cache
 * Basée sur FormationServices.ts (V1)
 *
 * Caractéristiques :
 * - Appels API séquentiels
 * - Pas de cache
 * - Code simple et prévisible
 */

import {
  getConsumptions,
  getFormations,
  getUserBookmarks,
} from "../../legacy/api";
import type {
  FormationParams,
  FormationResult,
  IConsumption,
  IFormation,
  IBookmark,
  ResponseInterface,
} from "../types/FormationTypes";
import {
  categorizeFormationsByProgress,
  selectMainFormation,
  createEmptyResult,
} from "../core/FormationServiceUtils";
import { FormationError } from "../core/FormationError";

/**
 * Récupère les formations de manière séquentielle (sans cache)
 */
export async function getFormationsSimple(
  params: FormationParams
): Promise<FormationResult> {
  const { token, userUuid, dispatch, professionUuid, specialitiesUuid } =
    params;

  try {
    const result = createEmptyResult();

    // ÉTAPE 1 : Récupération des consommations (séquentiel)
    const consumptionsResponse: ResponseInterface = await dispatch(
      getConsumptions({
        token,
        filters: { userUuid },
      })
    );

    const consumptions: IConsumption[] =
      (consumptionsResponse.payload.data as IConsumption[]) || [];

    // ÉTAPE 2 : Filtrage des formations par progression (utils)
    categorizeFormationsByProgress(consumptions, result);

    // ÉTAPE 3 : Récupération des favoris (séquentiel)
    const bookmarksResponse: ResponseInterface = await dispatch(
      getUserBookmarks({
        token,
        filters: { userUuid },
      })
    );

    if (bookmarksResponse.payload.data) {
      result.formationsFavorite = (
        bookmarksResponse.payload.data as IBookmark[]
      ).map((bookmark) => bookmark.formation);
    }

    // ÉTAPE 4 : Récupération par profession si spécifié (séquentiel)
    if (professionUuid) {
      const professionResponse: ResponseInterface = await dispatch(
        getFormations({
          token,
          filters: {
            professionUuid,
            logic: "and",
            "order[createdAt]": "DESC",
          },
        })
      );

      result.formationsByProfession =
        (professionResponse.payload.data as IFormation[]) || [];
    }

    // ÉTAPE 5 : Récupération par spécialités si spécifié (séquentiel)
    if (specialitiesUuid && specialitiesUuid.length > 0) {
      const specialitiesResponse: ResponseInterface = await dispatch(
        getFormations({
          token,
          filters: {
            specialitiesUuids: specialitiesUuid,
            logic: "or",
            "order[createdAt]": "DESC",
          },
        })
      );

      result.formationsBySpecialities =
        (specialitiesResponse.payload.data as IFormation[]) || [];
    }

    // ÉTAPE 6 : Définir la formation principale (utils)
    result.mainFormation = selectMainFormation(result);

    return result;
  } catch (error) {
    console.error("Error in SimpleStrategy:", error);
    throw new FormationError(
      "Erreur lors de la récupération des formations",
      error
    );
  }
}
