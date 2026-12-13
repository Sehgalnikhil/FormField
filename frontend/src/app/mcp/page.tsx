import "../landing.css";
import type { Metadata } from "next";
import { McpLandingPage } from "@/components/mcp/McpLandingPage";

export const metadata: Metadata = {
  title: "Formfield MCP Server | Connect AI tools to Formfield",
  description:
    "Connect Claude, ChatGPT, or any MCP-ready assistant to your Formfield workspace. Create forms, analyze responses, and manage contacts from chat.",
};

export default function McpPage() {
  return <McpLandingPage />;
}
