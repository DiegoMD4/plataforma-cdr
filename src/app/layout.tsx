import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://plataforma-cdr.vercel.app"),
  title: {
    default: "CDR Connect · Plataforma Nacional Castillo del Rey Honduras",
    template: "%s · CDR Connect",
  },
  description:
    "Plataforma nacional de gestión, seguimiento y evaluación de Castillo del Rey Honduras.",
  applicationName: "CDR Connect",
  openGraph: {
    title: "CDR Connect | Castillo del Rey Honduras",
    description:
      "Gestiona equipos, actividades, reportes y evaluaciones de Castillo del Rey Honduras desde una plataforma nacional.",
    siteName: "CDR Connect",
    locale: "es_HN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CDR Connect | Castillo del Rey Honduras",
    description:
      "Plataforma nacional para la gestión, seguimiento y evaluación de los equipos Castillo del Rey Honduras.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              `(function(){try{if(localStorage.getItem("cdr-tema")==="oscuro")document.documentElement.dataset.theme="dark"}catch(e){}})()`,
          }}
        />
      </head>
      <body className="min-h-full bg-canvas text-navy-900">{children}</body>
    </html>
  );
}
