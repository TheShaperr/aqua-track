import { StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import { ms } from "@/utils/scaling";

import LinkButton from "@/components/buttons/LinkButton";
import { PrimaryText } from "@/components/texts";

import { paragraphSmallFontSize } from "@/utils/constants/components/typography";
import { color } from "@/utils/constants";

interface LegalLinksProps {
  /** Asks for the consent to store the data of the user on the server */
  hasConsent?: boolean;
}

/** Links to the privacy policy and the terms of use */
function LegalLinks({ hasConsent = false }: LegalLinksProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.wrapper}>
      {hasConsent && (
        <PrimaryText fontSize={paragraphSmallFontSize} textAlign="center">
          {t("legal.consent")}
        </PrimaryText>
      )}
      <View style={styles.links}>
        <LinkButton
          url={t("legal.privacyUrl")}
          text={t("legal.privacy")}
          textColor={color.BLUE}
          fontSize={paragraphSmallFontSize}
        />
        <LinkButton
          url={t("legal.termsUrl")}
          text={t("legal.terms")}
          textColor={color.BLUE}
          fontSize={paragraphSmallFontSize}
        />
      </View>
    </View>
  );
}

export { LegalLinks };

const styles = StyleSheet.create({
  wrapper: {
    paddingVertical: ms(10),
  },
  links: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    columnGap: ms(20),
    rowGap: ms(5),
    paddingVertical: ms(5),
  },
});
