// Version 3: FormationServicesFinal.ts (Batch API)

import { IFormation } from "./interfaces";
import { PrefetchService } from "./PrefetchService";
// Type factice pour AppDispatch
type AppDispatch = (action: any) => Promise<any>;

export const getFormationsActionFinal = async (
  token: string,
  dispatch: AppDispatch,
  userUuid: string,
  professionUuid: string,
  specialitiesUuid: string[],
  setFormationsByUserProfession: (fp: IFormation[]) => void,
  setFormationsByUserSpecialities: (fp: IFormation[]) => void,
  setRenderPage: (renderpage: boolean) => void,
  setMainFormationHome: ((fp: IFormation) => void) | null = null,
  setFormationsByWithoutFilters: ((fp: IFormation[]) => void) | null = null
): Promise<void> => {
  const prefetchService = PrefetchService.getInstance();
  try {
    // ÉTAPE 1: Vérification cache ultra-rapide
    const cacheKey = `batch_${userUuid}_${professionUuid}_${specialitiesUuid.join(
      ","
    )}`;
    const cachedBatch = prefetchService.getFromCache("batch", { cacheKey });
    if (cachedBatch) {
      await processFinalFormationsData(
        cachedBatch,
        dispatch,
        setFormationsByUserProfession,
        setFormationsByUserSpecialities,
        setRenderPage,
        setMainFormationHome,
        setFormationsByWithoutFilters
      );
      return;
    }
    // ÉTAPE 2: Appel batch (simulé ici, normalement 1 seul appel API)
    // NOTE: getBatchFormationsData() serait un endpoint backend qui
    // retourne toutes les données en 1 seul appel au lieu de 7
    const batchResults = {
      consumptions: {
        payload: {
          error: false,
          data: await mockGetConsumptions(userUuid),
        },
      },
      professionFormations: {
        payload: {
          error: false,
          data: await mockGetProfessionFormations(professionUuid),
        },
      },
      specialityFormations: {
        payload: {
          error: false,
          data: await mockGetSpecialityFormations(specialitiesUuid),
        },
      },
    };
    // ÉTAPE 3: Mise en cache
    prefetchService.setCache("batch", { cacheKey }, batchResults);
    // ÉTAPE 4: Traitement
    await processFinalFormationsData(
      batchResults,
      dispatch,
      setFormationsByUserProfession,
      setFormationsByUserSpecialities,
      setRenderPage,
      setMainFormationHome,
      setFormationsByWithoutFilters
    );
  } catch (error) {
    console.error("Error in final service:", error);
    setRenderPage(true);
  }
};
async function processFinalFormationsData(
  batchData: any,
  dispatch: AppDispatch,
  setFormationsByUserProfession: (fp: IFormation[]) => void,
  setFormationsByUserSpecialities: (fp: IFormation[]) => void,
  setRenderPage: (renderpage: boolean) => void,
  setMainFormationHome: ((fp: IFormation) => void) | null,
  setFormationsByWithoutFilters: ((fp: IFormation[]) => void) | null
): Promise<void> {
  const {
    consumptions: consumptionsResult,
    professionFormations: professionResult,
    specialityFormations: specialityResult,
  } = batchData;
  // 1. Formations en cours
  const consumptions = consumptionsResult?.payload?.data || [];
  const fip: any[] = [];
  if (consumptions.length > 0) {
    for (const cons of consumptions) {
      if (cons.progressPercentage < 100) {
        fip.push(cons.formation);
      }
    }
  }
  dispatch({ type: "formation/setFormationsInProgress", payload: fip });
  // 2. Formations par profession
  const fp = professionResult?.payload?.data || [];
  setFormationsByUserProfession(fp);
  // 3. Formations par spécialités
  const fsp = specialityResult?.payload?.data || [];
  setFormationsByUserSpecialities(fsp);
  // 4. Formation principale
  if (setMainFormationHome !== null) {
    setMainFormationHome(fp[0] || fsp[0] || fip[0]);
  }
  // 5. Finalisation
  setRenderPage(true);
}
// Mock functions (pour simulation)
async function mockGetConsumptions(userUuid: string): Promise<any[]> {
  return [];
}
async function mockGetProfessionFormations(
  professionUuid: string
): Promise<any[]> {
  return [];
}
async function mockGetSpecialityFormations(
  specialitiesUuid: string[]
): Promise<any[]> {
  return [];
}

/**
 * Caractéristiques:
● Approche batch (1 appel au lieu de 7)
● Cache optimisé
 */
