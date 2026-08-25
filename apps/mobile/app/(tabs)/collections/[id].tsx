import CollectionPath from "@/components/CollectionPath";
import Links from "@/components/Links";
import { rawTheme, ThemeName } from "@/lib/colors";
import useAuthStore from "@/store/auth";
import { useCollections } from "@linkwarden/router/collections";
import { useLinks } from "@linkwarden/router/links";
import { useLocalSearchParams, useNavigation } from "expo-router";
import { Plus } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import React, { useEffect } from "react";
import { Platform, TouchableOpacity, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";

export default function LinksScreen() {
  const { auth } = useAuthStore();
  const { search, id } = useLocalSearchParams<{
    search?: string;
    id: string;
  }>();

  const { links, data } = useLinks(
    {
      sort: 0,
      searchQueryString: decodeURIComponent(search ?? ""),
      collectionId: Number(id),
    },
    auth
  );

  const collections = useCollections(auth);

  const navigation = useNavigation();
  const { colorScheme } = useColorScheme();

  const isIOS26Plus =
    Platform.OS === "ios" && parseInt(Platform.Version, 10) >= 26;

  useEffect(() => {
    const activeCollection = collections.data?.filter(
      (e) => e.id === Number(id)
    )[0];

    navigation?.setOptions?.({
      ...(activeCollection?.name
        ? {
            headerTitle: () => (
              <CollectionPath
                collectionId={Number(id)}
                className="text-base font-semibold"
              />
            ),
            headerSearchBarOptions: {
              placeholder: `Search ${activeCollection.name}`,
              ...(isIOS26Plus && {
                allowToolbarIntegration: false,
                placement: "integratedButton",
              }),
            },
          }
        : {}),
      headerRight: () => (
        <TouchableOpacity
          onPress={() =>
            SheetManager.show("add-link-sheet", {
              payload: {
                collection: { id: Number(id), name: activeCollection?.name },
              },
            })
          }
        >
          <Plus size={21} color={rawTheme[colorScheme as ThemeName].primary} />
        </TouchableOpacity>
      ),
    });
  }, [navigation, collections.data, id, colorScheme]);

  return (
    <View
      className="h-full bg-base-100"
      collapsable={false}
      collapsableChildren={false}
    >
      <Links links={links} data={data} />
    </View>
  );
}
