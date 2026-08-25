import useAuthStore from "@/store/auth";
import {
  CollectionPathItem,
  getCollectionPath,
} from "@linkwarden/lib/getCollectionPath";
import { useCollections } from "@linkwarden/router/collections";
import { useCallback, useState } from "react";
import {
  NativeSyntheticEvent,
  Text,
  TextLayoutEventData,
  useWindowDimensions,
  View,
} from "react-native";

const TABLET_BREAKPOINT = 768;

/**
 * Affiche le chemin complet d'une collection ("Parent / Enfant / …").
 *
 * - Sur tablette / grand écran : le chemin complet s'affiche et passe à la
 *   ligne si nécessaire.
 * - Sur mobile : si le chemin complet tient sur une ligne il s'affiche en
 *   entier, sinon il est réduit à "Premier parent / … / Collection"
 *   (avec retour à la ligne si nécessaire).
 */
export default function CollectionPath({
  collectionId,
  className,
}: {
  collectionId?: number;
  className?: string;
}) {
  const { auth } = useAuthStore();
  const { data: collections = [] } = useCollections(auth);
  const { width } = useWindowDimensions();

  const parts = getCollectionPath(collections, collectionId);
  if (parts.length === 0) return null;

  if (width >= TABLET_BREAKPOINT) {
    return (
      <Text className={className}>
        {parts.map((p) => p.name).join(" / ")}
      </Text>
    );
  }

  return <PhonePath parts={parts} className={className} />;
}

/**
 * Sur mobile : affiche le chemin complet s'il tient sur une ligne, sinon le
 * réduit à "Premier parent / … / Collection".
 */
function PhonePath({
  parts,
  className,
}: {
  parts: CollectionPathItem[];
  className?: string;
}) {
  const fullPath = parts.map((p) => p.name).join(" / ");
  const compactPath = buildCompactPath(parts);
  const [pathContainerWidth, setContainerWidth] = useState(0);
  const [showCompact, setShowCompact] = useState(false);

  const handleTextLayout = useCallback(
    (e: NativeSyntheticEvent<TextLayoutEventData>) => {
      // Le chemin complet tient-il sur une seule ligne ?
      setShowCompact(e.nativeEvent.lines.length > 1);
    },
    []
  );

  return (
    <View onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}>
      <Text className={className} accessibilityLabel={fullPath}>
        {showCompact ? compactPath : fullPath}
      </Text>
      {pathContainerWidth > 0 && (
        // Texte de mesure uniquement : masqué de l'accessibilité pour que le
        // lecteur d'écran ne lise pas le chemin complet en double.
        <Text
          aria-hidden={true}
          pointerEvents="none"
          style={{
            position: "absolute",
            left: -9999,
            width: pathContainerWidth,
            opacity: 0,
          }}
          onTextLayout={handleTextLayout}
        >
          {fullPath}
        </Text>
      )}
    </View>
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
