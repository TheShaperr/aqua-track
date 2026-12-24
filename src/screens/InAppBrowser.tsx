import { useEffect } from "react";
import { RouteProp, useNavigation } from "@react-navigation/native";
import SafariView from "react-native-safari-view";

import { color } from "@/utils/constants";

type InAppBrowserProps = {
  route: RouteProp<{ params: { url: string } }, "params">;
};

function InAppBrowser({ route }: InAppBrowserProps) {
  const { url } = route.params;
  const navigation = useNavigation();

  useEffect(() => {
    SafariView.isAvailable()
      .then(() => {
        SafariView.show({
          url,
          tintColor: color.BLUE,
          barTintColor: color.WHITE,
        });
      })
      .catch((error) => {
        console.error("SafariView is not available", error);
      });

    // Close this screen after opening Safari View. Do not dismiss Safari View on
    // unmount, because that would close it right after it has been opened
    navigation.goBack();
  }, [url, navigation]);

  return null;
}

export default InAppBrowser;
