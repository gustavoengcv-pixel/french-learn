import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FrenchLearn — Do Zero à Fluência",
  description:
    "Aprenda francês do zero ao nível intermediário-avançado em 90 dias com métodos modernos e IA.",
  keywords: ["francês", "aprender francês", "cours de français", "french learning"],
  authors: [{ name: "FrenchLearn" }],
  viewport: "width=device-width, initial-scale=1, maximum-scale=1",
  openGraph: {
    title: "FrenchLearn — Do Zero à Fluência",
    description: "Aprenda francês com IA, gamificação e metodologia 80/20.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        {/* Prevent FOUC: apply dark class before React hydration */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');if(t!=='light'){document.documentElement.classList.add('dark')}}catch(e){document.documentElement.classList.add('dark')}})();`,
          }}
        />
      </head>
      <body className={`${inter.variable} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange={false}
        >
          {/* Grain texture overlay */}
          <div className="grain-overlay" aria-hidden="true" />
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: "rgb(20 20 24)",
                border: "1px solid rgb(39 39 42)",
                color: "rgb(250 250 250)",
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
