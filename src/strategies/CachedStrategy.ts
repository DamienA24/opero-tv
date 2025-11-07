/**
 * CachedStrategy - Version optimisée avec cache et appels parallèles
 * Basée sur FormationServicesUltraOptimized.ts (V2)
 *
 * Caractéristiques :
 * - Cache intelligent avec PrefetchService
 * - Promise.allSettled pour appels parallèles
 */

import {
  getConsumptions,
  getFormations,
  getUserBookmarks,
} from "../../legacy/api";
import { PrefetchService } from "../../legacy/PrefetchService";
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
 * Récupère les consommations avec cache
 */
function fetchConsumptions(
  token: string,
  userUuid: string,
  dispatch: any
): Promise<ResponseInterface> {
  return PrefetchService.getInstance().getOrPrefetch(
    "consumptions",
    { userUuid },
    () => dispatch(getConsumptions({ token, filters: { userUuid } }))
  );
}

/**
 * Récupère les formations par profession avec cache
 */
function fetchProfessionFormations(
  token: string,
  professionUuid: string | undefined,
  dispatch: any
): Promise<ResponseInterface> {
  if (!professionUuid) {
    return Promise.resolve({ payload: { error: false, data: [] } });
  }

  return PrefetchService.getInstance().getOrPrefetch(
    "professionFormations",
    { professionUuid },
    () =>
      dispatch(
        getFormations({
          token,
          filters: {
            professionUuid,
            logic: "and",
            "order[createdAt]": "DESC",
          },
        })
      )
  );
}

/**
 * Récupère les favoris avec cache
 */
function fetchBookmarks(
  token: string,
  userUuid: string,
  dispatch: any
): Promise<ResponseInterface> {
  return PrefetchService.getInstance().getOrPrefetch(
    "bookmarks",
    { userUuid },
    () => dispatch(getUserBookmarks({ token, filters: { userUuid } }))
  );
}

/**
 * Récupère les formations par spécialités avec cache
 */
function fetchSpecialities(
  token: string,
  specialitiesUuid: string[],
  dispatch: any
): Promise<ResponseInterface> {
  return PrefetchService.getInstance().getOrPrefetch(
    "specialitiesFormations",
    { specialitiesUuid },
    () =>
      dispatch(
        getFormations({
          token,
          filters: {
            specialitiesUuids: specialitiesUuid,
            logic: "or",
            "order[createdAt]": "DESC",
          },
        })
      )
  );
}

/**
 * Traite les consommations et catégorise les formations
 */
function processConsumptions(
  consumptionsResult: PromiseSettledResult<ResponseInterface>,
  result: FormationResult
): void {
  if (consumptionsResult.status === "fulfilled") {
    const data = consumptionsResult.value;
    if (data?.payload && !data.payload.error) {
      const consumptions: IConsumption[] =
        (data.payload.data as IConsumption[]) || [];
      categorizeFormationsByProgress(consumptions, result);
    }
  }
}

/**
 * Traite les formations par profession
 */
function processProfessionFormations(
  professionResult: PromiseSettledResult<ResponseInterface>,
  result: FormationResult
): void {
  if (professionResult.status === "fulfilled") {
    const data = professionResult.value;
    if (data?.payload && !data.payload.error) {
      result.formationsByProfession = (data.payload.data as IFormation[]) || [];
    }
  }
}

/**
 * Traite les favoris
 */
function processBookmarks(
  bookmarksResult: PromiseSettledResult<ResponseInterface>,
  result: FormationResult
): void {
  if (bookmarksResult.status === "fulfilled") {
    const data = bookmarksResult.value;
    if (data?.payload && !data.payload.error && data.payload.data) {
      result.formationsFavorite = (data.payload.data as IBookmark[]).map(
        (bookmark) => bookmark.formation
      );
    }
  }
}

/**
 * Traite les formations par spécialités
 */
function processSpecialities(
  specialitiesResult: PromiseSettledResult<ResponseInterface>,
  result: FormationResult
): void {
  if (specialitiesResult.status === "fulfilled") {
    const data = specialitiesResult.value;
    if (data?.payload && !data.payload.error) {
      result.formationsBySpecialities =
        (data.payload.data as IFormation[]) || [];
    }
  }
}

/**
 * Récupère les formations avec cache et parallélisation
 */
export async function getFormationsCached(
  params: FormationParams
): Promise<FormationResult> {
  const { token, userUuid, dispatch, professionUuid, specialitiesUuid } =
    params;

  try {
    const result = createEmptyResult();

    // Appels parallèles avec cache
    const [
      consumptionsResult,
      professionResult,
      bookmarksResult,
      specialitiesResult,
    ] = await Promise.allSettled([
      fetchConsumptions(token, userUuid, dispatch),
      fetchProfessionFormations(token, professionUuid, dispatch),
      fetchBookmarks(token, userUuid, dispatch),
      specialitiesUuid && specialitiesUuid.length > 0
        ? fetchSpecialities(token, specialitiesUuid, dispatch)
        : Promise.resolve({ payload: { error: false, data: [] } }),
    ]);

    // Traitement des résultats
    processConsumptions(consumptionsResult, result);
    processProfessionFormations(professionResult, result);
    processBookmarks(bookmarksResult, result);
    processSpecialities(specialitiesResult, result);

    // Définir la formation principale
    result.mainFormation = selectMainFormation(result);

    return result;
  } catch (error) {
    console.error("Error in CachedStrategy:", error);
    throw new FormationError(
      "Erreur lors de la récupération des formations",
      error
    );
  }
}
