import Link from "next/link";
import { Button } from "./ui/button";

// The animated PixelBlast background is rendered once, site-wide, by
// components/PixelBlastBg.jsx. This section used to mount a second WebGL
// canvas on top of it.
const HeroSection = () => {
  return (
    <section className="w-full pt-24 pb-12 md:pt-32 md:pb-16 text-white relative overflow-hidden">
      <div className="space-y-3 md:space-y-4 text-center container mx-auto px-4 relative z-10">
        <div className="space-y-3 md:space-y-4 hero-content">
          <div className="hero-title">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold leading-tight metallic-text">
              Welcome to WatshiBo
              <br />
              <span className="metallic-blue">Your AI Career Coach</span>
            </h1>
          </div>
          <div className="hero-subtitle">
            <p className="mt-2 md:mt-3 text-lg md:text-xl lg:text-2xl font-medium max-w-3xl mx-auto text-gray-100">
              Master interviews, craft standout resumes, match your resume to any job, and
              tailor cover letters, all powered by AI.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-4 pt-2 md:pt-3 hero-buttons">
          <Button
            asChild
            size="lg"
            className="px-8 transition-all duration-300 hover:scale-105 hover:shadow-lg"
          >
            <Link href="/dashboard">Get Started</Link>
          </Button>
          <Button
            asChild
            size="lg"
            className="px-8 transition-all duration-300 hover:scale-105 hover:shadow-lg"
            variant="outline"
          >
            <Link href="#features">Learn More</Link>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
