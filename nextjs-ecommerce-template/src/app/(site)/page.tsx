import Home from "@/components/Home";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tech Store",
  description: "This is Home for Tech Store",
  // other metadata
};

export default function HomePage() {
  return (
    <>
      <Home />
    </>
  );
}
