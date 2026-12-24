import { isTablet, ms } from "@/utils/scaling";

/** From this window width on, there is room for one more column */
const WIDE_WINDOW_WIDTH = 700;

/** Lists, larger than any phone but the unfolded iPhone Duo */
const CONTENT_MAX_WIDTH = isTablet ? ms(380) : 640;

/** Input fields, buttons, texts and modals */
const FORM_MAX_WIDTH = isTablet ? ms(300) : 480;

/** Not every device has a status bar at the top, see the iPhone Duo */
const MIN_PADDING_TOP = 20;

export { MIN_PADDING_TOP, WIDE_WINDOW_WIDTH, CONTENT_MAX_WIDTH, FORM_MAX_WIDTH };
