import localFont from "next/font/local";

export const suisseIntl = localFont({
  src: [
    { path: "../../public/fonts/suisseintl/suisseintl-light.woff2", weight: "300", style: "normal" },
    { path: "../../public/fonts/suisseintl/suisseintl-regular.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/suisseintl/suisseintl-medium.woff2", weight: "500", style: "normal" },
    { path: "../../public/fonts/suisseintl/suisseintl-semibold.woff2", weight: "600", style: "normal" },
    { path: "../../public/fonts/suisseintl/suisseintl-bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-suisse",
  display: "swap",
});
