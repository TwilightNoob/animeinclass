import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "动漫高手｜二次元知识挑战",
  description: "动漫知识闯关、角色识别、像素猜图和实时排行榜。",
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
  openGraph: {
    title: "动漫高手｜二次元知识挑战",
    description: "动漫知识闯关、角色识别、像素猜图和实时排行榜。",
    images: [{ url: "/og.webp", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "动漫高手｜二次元知识挑战",
    description: "动漫知识闯关、角色识别、像素猜图和实时排行榜。",
    images: ["/og.webp"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
