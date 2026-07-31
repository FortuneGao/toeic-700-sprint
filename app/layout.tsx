import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TOEIC 700 Sprint｜180 天多益學習計畫",
  description: "180 天從基礎前進到 TOEIC 700：3,000 核心單字、英文發音、例句跟讀、Part 1–7 原創練習、計時模考與完整解析。",
  openGraph: {title:"180 天，前進 TOEIC 700",description:"每日一點：單字、聽力、文法、閱讀與模考。",type:"website",images:[{url:"/og.png",width:1536,height:1024,alt:"TOEIC 700 Sprint — 180 天每天都前進"}]},
  twitter: {card:"summary_large_image",title:"TOEIC 700 Sprint",description:"180 天多益學習系統",images:["/og.png"]},
};

export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="zh-Hant"><body>{children}</body></html>}
