import type { Metadata } from "next";
import { Space_Grotesk, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const metadataTitle = "MeshMeet | WebRTC Video Chat";
const metadataDescription =
  "Production-ready multi-peer WebRTC video chat with live messaging and call controls.";

export const metadata: Metadata = {
  title: metadataTitle,
  description: metadataDescription,
  applicationName: "MeshMeet",
  keywords: ["WebRTC", "Next.js", "TypeScript", "Video Chat", "Socket.IO"],
  openGraph: {
    title: metadataTitle,
    description: metadataDescription,
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${spaceGrotesk.variable} ${plexMono.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
