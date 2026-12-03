import { ClerkProvider, Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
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
  title: "AgentSphere",
  description: "Autonomous AI research and productivity platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ClerkProvider>
          <header className="flex items-center justify-between px-6 py-3 border-b border-[#27272A] bg-[#111113]">
            <span className="text-sm font-semibold text-[#FAFAFA]">AgentSphere</span>
            <Suspense>
              <Show when="signed-out">
                <div className="flex gap-3">
                  <SignInButton>
                    <button className="text-sm text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors">Sign in</button>
                  </SignInButton>
                  <SignUpButton>
                    <button className="text-sm bg-[#8B5CF6] text-white px-3 py-1 rounded-md hover:bg-[#7C3AED] transition-colors">Sign up</button>
                  </SignUpButton>
                </div>
              </Show>
              <Show when="signed-in">
                <UserButton />
              </Show>
            </Suspense>
          </header>
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}