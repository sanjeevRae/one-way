import localFont from "next/font/local";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

/**
 * Poppins, self-hosted (public/fonts) — the google/fonts repo ships
 * Poppins as static weights, so the plan's 400/500/600/700 + italics are
 * wired as individual files. Applied ONLY to public pages via this
 * route group's wrapper; /admin keeps Inter from the root layout.
 */
const poppins = localFont({
  src: [
    { path: "../../../public/fonts/Poppins-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../../public/fonts/Poppins-Medium.ttf", weight: "500", style: "normal" },
    { path: "../../../public/fonts/Poppins-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "../../../public/fonts/Poppins-Bold.ttf", weight: "700", style: "normal" },
    { path: "../../../public/fonts/Poppins-Italic.ttf", weight: "400", style: "italic" },
    { path: "../../../public/fonts/Poppins-SemiBoldItalic.ttf", weight: "600", style: "italic" },
  ],
  variable: "--font-poppins",
  display: "swap",
});

/**
 * Chrome for every public page: shared Header + Footer. /admin and /api
 * live outside this group and are untouched. URLs are unchanged by the
 * group — it only adds this layout.
 */
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`${poppins.variable} public-shell`}>
      <Header />
      {children}
      <Footer />
    </div>
  );
}
