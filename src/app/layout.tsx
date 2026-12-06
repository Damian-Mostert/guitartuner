"use client";

import "@/styles/globals.css";
import { Geist, Geist_Mono } from "next/font/google";
import { TunerProvider } from "@/context/TunerContext";
import { PWAProvider } from "@/context/PwaContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { SettingsProvider } from "@/context/SettingsContext";
import ThemeToggle from "@/components/ThemeToggle";
import SettingsLink from "@/components/SettingsLink";
import PwaInstallPrompt from "@/components/PwaInstallPrompt";

const geistSans = Geist({
	variable: "--font-geist-sans",
	subsets: ["latin"],
});

const geistMono = Geist_Mono({
	variable: "--font-geist-mono",
	subsets: ["latin"],
});

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" suppressHydrationWarning>
			<body
				suppressHydrationWarning
				className={`${geistSans.variable} ${geistMono.variable} relative antialiased`}
			>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("theme");if(t!=="Dark"&&t!=="Light"){t="Light";}document.body.setAttribute("theme",t);document.documentElement.style.colorScheme=t==="Dark"?"dark":"light";}catch(e){document.body.setAttribute("theme","Light");document.documentElement.style.colorScheme="light";}})();`,
          }}
        />
        <ThemeProvider>
          <SettingsProvider>
            <PWAProvider>
              <TunerProvider>
                <div className="absolute top-2 right-2 z-50 flex items-center gap-2">
                  <SettingsLink />
                  <ThemeToggle />
                </div>
                {children}
                <PwaInstallPrompt />
              </TunerProvider>
            </PWAProvider>
          </SettingsProvider>
        </ThemeProvider>
			</body>
		</html>
	);
}
