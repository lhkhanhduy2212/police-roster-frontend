"use client";

import { App } from "antd";
import type { ReactNode } from "react";

// Ant Design App component wrapper for context support

type AntdProviderProps = {
  children: ReactNode;
};

/**
 * Ant Design Provider
 * 
 * Wraps the app with Ant Design's App component to provide context
 * for static methods like message, notification, modal, etc.
 * This fixes the warning: "Static function can not consume context like dynamic theme"
 */
export function AntdProvider({ children }: AntdProviderProps) {
  return <App>{children}</App>;
}

