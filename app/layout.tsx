import type { Metadata } from "next";
import { getActiveTheme } from "@/lib/settings";
import { themeVars } from "@/lib/themes";
import { YOUTUBE } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  title: "How Well Do You Know Me?",
  description: "Build a quiz about yourself, share it, and see who knows you best!",
};

// Read the active theme on every request so admin changes take effect immediately.
export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const theme = await getActiveTheme();
  return (
    <html lang="en">
      <body style={themeVars(theme) as React.CSSProperties} data-theme={theme.id}>
        <div className="app-shell">
          {children}
          <footer className="app-footer">
            🎬 App sponsored by{" "}
            <a href={YOUTUBE.subscribeUrl} target="_blank" rel="noopener noreferrer">
              {YOUTUBE.handle}
            </a>
          </footer>
        </div>
      </body>
    </html>
  );
}
