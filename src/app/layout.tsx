import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { QueryClientProviderWrapper } from "@/providers/query-client-provider";
import { AuthInitProvider } from "@/providers/auth-init-provider";
import { Toaster } from "@/components/ui/sonner";
import { ToastInitProvider } from "@/providers/toast-init-provider";
import { AntdProvider } from "@/providers/antd-provider";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Police Patrol Rostering",
    template: "%s | Police Patrol Rostering",
  },
  description:
    "Command dashboard for managing police personnel, vehicles, tools, and daily patrol assignments.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning className={geistSans.variable}>
      <body className="bg-background text-foreground antialiased" suppressHydrationWarning>
        <QueryClientProviderWrapper>
          <AntdProvider>
          <AuthInitProvider>
            <ToastInitProvider>
              {children}
            </ToastInitProvider>
          </AuthInitProvider>
          <Toaster />
          </AntdProvider>
        </QueryClientProviderWrapper>
      </body>
    </html>
  );
}
