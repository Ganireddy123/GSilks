import { useEffect } from "react";
import Navbar from "../Components/Home/NavBar";
import Hero from "../Components/Home/Hero";
import CollectionCard from "../Components/Home/CollectionCard";
import TrustStrip from "../Components/Home/TrustStrip";
import OccasionBand from "../Components/Home/OccasionBand";
import HomeHighlights from "../Components/Home/HomeHighlights";
import OurStory from "../Components/Home/OurStory";
import Footer from "../Components/Home/Footer";
import ShoppingAssistant from "../Components/Home/ShoppingAssistant";

export default function Home() {
  useEffect(() => {
    document.title = "GSILKS — Handloom Silk Sarees for Weddings & Festivals";
    const description = "Handpicked Kanchipuram, Banarasi, Mysore and soft silk sarees. Woven in India, shipped across India, with international orders handled on WhatsApp.";
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "description";
      document.head.appendChild(meta);
    }
    meta.content = description;
  }, []);

  return (
    <>
      <Navbar />
      <Hero />
      <TrustStrip />
      <CollectionCard />
      <OccasionBand />
      <HomeHighlights />
      <OurStory />
      <HomeHighlights newArrivalsOnly />
      <ShoppingAssistant />
      <Footer />
    </>
  );
}