import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CutPro — CapCut Pro & Stanley Studio Web Video Editor',
  description:
    '100% client-side CapCut Pro & Stanley Studio video editor with 10hr+ streaming footage support, local Whisper auto-captions, AI cutout, and WebCodecs export.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#0d0d10] text-[#f4f4f6] antialiased overflow-hidden">
        {children}
      </body>
    </html>
  );
}
