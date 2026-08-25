import useMediaQuery from "@/hooks/useMediaQuery";
import {
  CollectionPathItem,
  getCollectionPath,
} from "@linkwarden/lib/getCollectionPath";
import { useCollections } from "@linkwarden/router/collections";
import { useEffect, useRef, useState } from "react";

/**
 * Affiche le chemin complet d'une collection ("Parent / Enfant / …").
 *
 * - Fenêtre assez large (≥ tablette) : le chemin complet s'affiche et passe
 *   à la ligne si nécessaire.
 * - Fenêtre étroite (< tablette) : si le chemin complet tient sur une ligne,
 *   il s'affiche en entier ; sinon il est réduit à "Premier parent / … /
 *   Collection" (avec retour à la ligne si nécessaire).
 */
export default function CollectionPath({
  collectionId,
  className,
}: {
  collectionId?: number;
  className?: string;
}) {
  const { data: collections = [] } = useCollections();
  const parts = getCollectionPath(collections, collectionId);

  const isNarrowWindow = useMediaQuery("(max-width: 768px)");

  if (parts.length === 0) return null;

  const fullPath = parts.map((p) => p.name).join(" / ");

  if (!isNarrowWindow) {
    return (
      <span className={`block min-w-0 break-words ${className || ""}`}>
        {fullPath}
      </span>
    );
  }

  return <SmallScreenPath parts={parts} className={className} />;
}

function SmallScreenPath({
  parts,
  className,
}: {
  parts: CollectionPathItem[];
  className?: string;
}) {
  const fullPath = parts.map((p) => p.name).join(" / ");
  const compactPath = buildCompactPath(parts);
  const pathContainerRef = useRef<HTMLSpanElement>(null);
  const invisibleFullPathRef = useRef<HTMLSpanElement>(null);
  const [showCompact, setShowCompact] = useState(false);

  useEffect(() => {
    const pathContainer = pathContainerRef.current;
    const InvisibleFullPath = invisibleFullPathRef.current;
    if (!pathContainer || !InvisibleFullPath) return;

    const update = () => {
      // Le chemin complet tient-il sur une seule ligne ?
      setShowCompact(InvisibleFullPath.scrollWidth > pathContainer.clientWidth);
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(pathContainer);
    return () => observer.disconnect();
  }, [fullPath]);

  return (
    <span
      ref={pathContainerRef}
      className={`block min-w-0 break-words ${className || ""}`}
      aria-label={fullPath}
      title={fullPath}
    >
      {showCompact ? compactPath : fullPath}
      <span
        ref={invisibleFullPathRef}
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "-9999px",
          whiteSpace: "nowrap",
          overflowWrap: "normal",
          visibility: "hidden",
        }}
      >
        {fullPath}
      </span>
    </span>
  );
}

/**
 * Réduit le chemin à "Premier parent / … / Collection" s'il contient plus de 2 éléments.
 */
function buildCompactPath(parts: CollectionPathItem[]): string {
  if (parts.length <= 2) {
    return parts.map((p) => p.name).join(" / ");
  }
  return `${parts[0].name} / … / ${parts[parts.length - 1].name}`;
}
