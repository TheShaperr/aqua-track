import { heightPercentageToDP as hp } from "react-native-responsive-screen";
import { SCREEN_SIZE } from "@/utils/constants";
import { ms } from "@/utils/scaling";

const waterDropButtonSizeObj = {
  SMALL: hp("16%"),
  MEDIUM: Math.max(hp("13%"), ms(100)), // Not too small for the tab bar on short screens
  LARGE: ms(103),
};

const waterDropButtonSize = waterDropButtonSizeObj[SCREEN_SIZE];

export { waterDropButtonSize };
