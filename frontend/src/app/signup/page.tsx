import React from "react";
import { SignupLayout } from "@/components/signup/SignupLayout";
import { ProductShowcase } from "@/components/signup/ProductShowcase";
import { DemoAuthPanel } from "@/components/signup/DemoAuthPanel";

export default function SignupPage() {
  return (
    <SignupLayout
      left={<ProductShowcase />}
      right={<DemoAuthPanel />}
    />
  );
}
