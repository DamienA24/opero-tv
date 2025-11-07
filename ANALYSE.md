
# Analyse Comparative - Refactoring Services de Formations

## Vue d'ensemble

Les 3 fichiers font essentiellement la même chose (récupérer des formations utilisateur) mais avec des approches différentes. Le problème principal : duplication de code + confusion sur quelle version utiliser.

---

## 1. Comparaison des 3 Approches


### Version 1: FormationServices.ts (Original)

**Ce que ça fait:**

-  `getDataFormationsStudent()` : récupère consommations puis favoris

-  `getDataFormationsAuthor()` : récupère formations publiées puis en cours

- Tout est séquentiel (un await après l'autre)


**Points positifs:**

- Simple à lire et comprendre

- Facile à débugger


**Points négatifs:**

- Lent (2 appels séquentiels = attendre l'un puis l'autre)

- Pas de cache → refait tout à chaque fois

- Code répétitif


**Temps estimé**: ~2s pour charger

---

### Version 2: FormationServicesUltraOptimized.ts (Avec cache)

**Ce que ça fait:**

- Utilise `PrefetchService` (singleton) pour cacher

-  `Promise.all()` pour faire 3 appels en parallèle

- Vérifie le cache avant chaque appel

**Points positifs:**

- Rapide si cache hit (~50ms)

- Parallélise les appels

- Réutilise les données


**Points négatifs:**

- Code complexe (difficile à suivre la logique)

- 10 paramètres dans la fonction

- Dur à débugger (cache ou API ?)

**Temps estimé**: ~50ms (cache) / ~600ms (pas de cache)
---
### Version 3: FormationServicesFinal.ts (Batch)

**Ce que ça fait:**

- 1 seul appel API qui retourne tout

- Cache avec clé composite

- Mock pour simuler (pas d'endpoint réel)

**Points positifs:**

- Théoriquement le plus rapide (1 appel)

- Cache efficace

- Moins de logique client

**Points négatifs:**

-  **Nécessite un endpoint backend qui n'existe pas**

- Pas flexible (tout ou rien)  

**Temps estimé**: ~400ms (si l'API existait)

---
## 2. Patterns Communs

En regardant les 3 fichiers, voici ce qui revient partout :

### Logique métier identique

```typescript

// Tous font ça : filtrer les formations par progression

const  fip = [];

const  formationsFinished = [];

consumptions.forEach(cons  => {

if (cons.progressPercentage < 100) {

fip.push(cons.formation);

} else  if (cons.progressPercentage === 100) {

fip.push(cons.formation);

}

});

// Puis dispatch Redux

dispatch({ type:  'formation/setFormationsInProgress', payload:  formationsInProgress });

```

### Même flux

1. Récup consommations

2. Filtre par %

3. Récup formations (profession/spécialités)

4. Dispatch Redux

5. Callbacks React (setters)

### Même structure d'erreur

```typescript

try {

// ...

} catch (error) {

console.error(error);

setRenderPage(true); // Continue quand même

}

```
### Points à extraire

- Types : `IFormation`, `ResponseInterface`, `AppDispatch`

- Logique de filtrage des formations

- Gestion des erreurs
---
## 3. Architecture Proposée

### Choix : Strategy Pattern

**Pourquoi ?**

- Permet de switcher entre les 3 approches facilement

- Chaque stratégie isolée = facile à tester

- On peut ajouter d'autres stratégies plus tard

**Alternatives considérées :**

- ❌ `if/else` avec flags → trop compliqué à maintenir

- ❌ Tout refaire en un seul fichier → perd les avantages de chaque version

### Structure

```
src/

├── types/

│ └── FormationTypes.ts # Types partagés

├── strategies/

│ ├── IFormationStrategy.ts # Interface

│ ├── SimpleStrategy.ts # Version 1

│ ├── CachedStrategy.ts # Version 2

│ └── BatchStrategy.ts # Version 3 (bonus si temps)

└── FormationServicesUnified.ts # Point d'entrée

```
### Interface stratégie (simple)

```typescript

interface  IFormationStrategy {

execute(params: FormationParams): Promise<FormationResult>;

}

```
### Usage

```typescript

// Créer la stratégie voulue

const  strategy = new  CachedStrategy(dispatch, cacheService);
// Créer le service unifié

const  service = new  FormationServicesUnified(strategy);
// Utiliser

await  service.getFormations({
userUuid,
professionUuid,
// ...
});

```
---

## 4. Décisions Techniques

### Utiliser Promise.allSettled au lieu de Promise.all

**Raison** : Si un appel échoue, on peut quand même utiliser les autres

```typescript

// ❌ Promise.all → tout échoue si 1 échoue

// ✅ Promise.allSettled → continue

const  results = await  Promise.allSettled([...]);

```
### Cache : Garder PrefetchService pour le moment

**Raison** : Pas le temps de réécrire tout le système de cache. On peut wrapper/améliorer plus tard.

### Types stricts TypeScript
**Raison** : Éviter les `any`, utiliser des interfaces claires

---

## 5. Plan d'Implémentation (priorités)

### Must have (priorité 1)

1. ✅ ANALYSE.md (ce fichier)

2.  `src/types/FormationTypes.ts` - Types communs

3.  `src/strategies/IFormationStrategy.ts` - Interface

4.  `src/strategies/SimpleStrategy.ts` - Version simple

5.  `src/strategies/CachedStrategy.ts` - Version optimisée

6.  `src/FormationServicesUnified.ts` - Service unifié

7.  `tests/FormationServicesUnified.test.ts` - 5-6 tests minimum

8.  `README_REFACTORING.md` - Doc utilisation

### Nice to have (si temps)

-  `src/strategies/BatchStrategy.ts`

- Plus de tests

- Factory pattern

- Gestion d'erreurs custom

---
## Conclusion

**Approche retenue** : Strategy Pattern avec 2-3 stratégies

**Avantages :**

- Unifie les 3 versions

- Facile de choisir quelle stratégie utiliser

- Extensible

- Testable