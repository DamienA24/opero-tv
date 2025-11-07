//Version 2: FormationServicesUltraOptimized.ts (Avec Cache)

import { getConsumptions, getFormations } from "./api";
import { IFormation } from "./interfaces";
import { PrefetchService } from "./PrefetchService";

// Type factice pour AppDispatch
type AppDispatch = (action: any) => Promise<any>;

export const getFormationsActionUltraOptimized = async (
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
    // PHASE 1: Vérifier le cache d'abord
    const cachedConsumptions = prefetchService.getFromCache("consumptions", {
      userUuid,
    });
    const cachedProfessionFormations = prefetchService.getFromCache(
      "professionFormations",
      { professionUuid }
    );
    const cachedUserProfile = prefetchService.getFromCache("userProfile", {
      userUuid,
    });
    // PHASE 2: Si tout est en cache, utiliser immédiatement
    if (cachedConsumptions && cachedProfessionFormations && cachedUserProfile) {
      await processFormationsData(
        cachedConsumptions,
        cachedProfessionFormations,
        cachedUserProfile,
        dispatch,
        token,
        userUuid,
        professionUuid,
        specialitiesUuid,
        setFormationsByUserProfession,
        setFormationsByUserSpecialities,
        setRenderPage,
        setMainFormationHome,
        setFormationsByWithoutFilters
      );
      return;
    }
    // PHASE 3: Requêtes optimisées avec cache partiel
    const optimizedCalls = [];
    // Utiliser cache ou faire l'appel
    if (cachedConsumptions) {
      optimizedCalls.push(Promise.resolve(cachedConsumptions));
    } else {
      optimizedCalls.push(
        prefetchService.getOrPrefetch("consumptions", { userUuid }, () =>
          dispatch(
            getConsumptions({
              token: localStorage.getItem("token") || "",
              filters: { userUuid },
            })
          )
        )
      );
    }
    if (cachedProfessionFormations) {
      optimizedCalls.push(Promise.resolve(cachedProfessionFormations));
    } else {
      optimizedCalls.push(
        prefetchService.getOrPrefetch(
          "professionFormations",
          { professionUuid },
          () =>
            dispatch(
              getFormations({
                token,
                filters: {
                  professionUuid: professionUuid,
                  logic: "and",
                  "order[createdAt]": "DESC",
                },
              })
            )
        )
      );
    }
    if (cachedUserProfile) {
      optimizedCalls.push(Promise.resolve(cachedUserProfile));
    } else {
      optimizedCalls.push(
        prefetchService.getOrPrefetch("userProfile", { userUuid }, () =>
          dispatch(getUserProfile({ userUuid, token }))
        )
      );
    }
    // PHASE 4: Exécution parallèle
    const [consumptionsResult, professionResult, profileResult] =
      await Promise.all(optimizedCalls);
    // PHASE 5: Traitement des données
    await processFormationsData(
      consumptionsResult,
      professionResult,
      profileResult,
      dispatch,
      token,
      userUuid,
      professionUuid,
      specialitiesUuid,
      setFormationsByUserProfession,
      setFormationsByUserSpecialities,
      setRenderPage,
      setMainFormationHome,
      setFormationsByWithoutFilters
    );
  } catch (error) {
    console.error("Error in ultra optimized service:", error);
    setRenderPage(true);
  }
};
// Fonction de traitement partagée
async function processFormationsData(
  consumptionsResult: any,
  professionResult: any,
  profileResult: any,
  dispatch: AppDispatch,
  token: string,
  userUuid: string,
  professionUuid: string,
  specialitiesUuid: string[],
  setFormationsByUserProfession: (fp: IFormation[]) => void,
  setFormationsByUserSpecialities: (fp: IFormation[]) => void,
  setRenderPage: (renderpage: boolean) => void,
  setMainFormationHome: ((fp: IFormation) => void) | null,
  setFormationsByWithoutFilters: ((fp: IFormation[]) => void) | null
): Promise<void> {
  // Traitement des formations en cours
  let consumptions: any[] = [];
  if (consumptionsResult?.payload?.error === false) {
    consumptions = consumptionsResult.payload.data;
  }
  const fip: any[] = [];
  if (consumptions.length > 0) {
    for (const cons of consumptions) {
      const formationAlreadyInTheList = fip.find(
        (f) => f?.uuid === cons.formation.uuid
      );
      if (cons.progressPercentage < 100 && !formationAlreadyInTheList) {
        fip.push(cons.formation);
      }
    }
  }
  dispatch({ type: "formation/setFormationsInProgress", payload: fip });
  // Traitement des formations par profession
  const fp = professionResult?.payload?.data || [];
  setFormationsByUserProfession(fp);
  // Traitement du profil et spécialités
  const userProfile =
    profileResult?.payload?.data?.member?.length > 0
      ? profileResult.payload.data.member[0]
      : {};
  const tagsUuids: string[] = [];
  if (userProfile?.tags) {
    for (const t of userProfile.tags) {
      tagsUuids.push(t?.uuid);
    }
  }
  // Requête spécialités si nécessaire
  if (specialitiesUuid.length > 0 || tagsUuids.length > 0) {
    const specialityResult = await dispatch(
      getFormations({
        token,
        filters: {
          specialitiesUuids: specialitiesUuid,
          tagsUuids: tagsUuids,
          logic: "or",
          "order[createdAt]": "DESC",
        },
      })
    );
    const fsp = specialityResult?.payload?.data || [];
    setFormationsByUserSpecialities(fsp);
  }
  setRenderPage(true);
}

/**
 * Caractéristiques:
● Cache intelligent avec expiration
● Appels parallèles avec Promise.all
● Réutilisation des données en cache
● Logique complexe diﬃcile à maintenir
● Nombreux paramètres de callbacks
 */
