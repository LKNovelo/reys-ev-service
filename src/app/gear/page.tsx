import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Ray's Gear",
  robots: { index: false, follow: false },
};

export default function GearPage() {
  notFound();
}
