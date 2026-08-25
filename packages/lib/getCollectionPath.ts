export type CollectionPathItem = {
  id?: number;
  name: string;
};

type CollectionLike = {
  id?: number;
  name: string;
  parentId?: number | null;
};

/**
 * Retourne le chemin complet d'une collection, de la racine jusqu'à elle.
 * Ex. : "C" fille de "B" fille de "A" → [A, B, C].
 * Les collections orphelines ou inexistantes donnent un tableau vide.
 */
export function getCollectionPath(
  collections: CollectionLike[],
  collectionId?: number | null
): CollectionPathItem[] {
  const byId = new Map<number, CollectionLike>();
  for (const c of collections) {
    if (c.id != null) byId.set(c.id, c);
  }

  const path: CollectionPathItem[] = [];
  const visited = new Set<number>();
  let current = collectionId != null ? byId.get(collectionId) : undefined;

  while (current && current.id != null && !visited.has(current.id)) {
    visited.add(current.id);
    path.unshift({ id: current.id, name: current.name });
    current =
      current.parentId != null ? byId.get(current.parentId) : undefined;
  }

  return path;
}
