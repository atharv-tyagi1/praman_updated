"use client";

import { useState } from "react";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Flow from "@/components/Flow";
import Features from "@/components/Features";
import Powers from "@/components/Powers";
import Footer from "@/components/Footer";
import VerifyResults from "@/components/VerifyResults";

import { VerifyTask } from "@/components/Hero";

export default function Home() {
  const [verifyTask, setVerifyTask] = useState<VerifyTask | null>(null);

  if (verifyTask) {
    return (
      <VerifyResults
        task={verifyTask}
        onBack={() => setVerifyTask(null)}
      />
    );
  }

  return (
    <main className="bg-[#080C14] min-h-screen overflow-x-hidden">
      <Hero onVerify={(task) => setVerifyTask(task)} />
      <About />
      <Flow />
      <Features />
      <Powers />
      <Footer />
    </main>
  );
}
