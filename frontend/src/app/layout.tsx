import type { Metadata } from "next";
import { Instrument_Serif, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "FormField: Forms & Automated Workflows, Powered by AI",
  description:
    "Independent educational clone of the Typeform landing page and full-stack form builder.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${instrumentSerif.variable} h-full scroll-smooth antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("formfield_theme_mode")==="dark"){document.documentElement.classList.add("dark");}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#FAF9FB] text-[#191919] font-sans selection:bg-[#9B51E0]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
