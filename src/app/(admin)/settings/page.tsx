import type { Metadata } from "next";
import { SettingsScreen } from "./settings-screen";

export const metadata: Metadata = { title: "Roles and settings" };

export default function SettingsPage() {
  return <SettingsScreen />;
}
