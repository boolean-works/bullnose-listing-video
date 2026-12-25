import { Epilogue, Public_Sans, Red_Hat_Mono } from "next/font/google"

/** Epilogue for headlines and the video captions, Public Sans for text, Red Hat Mono for timecodes. */
export const display = Epilogue({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-display", display: "swap" })
export const body = Public_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body", display: "swap" })
export const mono = Red_Hat_Mono({ subsets: ["latin"], weight: ["500"], variable: "--font-mono", display: "swap" })
