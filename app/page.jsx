import HeroSection from "@/components/hero";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { faqs } from "@/data/faqs";
import { features } from "@/data/features";
import { howItWorks } from "@/data/howItWorks";
import { industries } from "@/data/industries";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <div className="w-full bg-muted/40">
      <HeroSection />

      {/* Feature Cards Section */}
      <section id="features" className="scroll-mt-20 w-full py-8 md:py-16 lg:py-24 bg-background">
        <div className="container mx-auto px-4 md:px-6">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-center mb-12 text-foreground">
            Everything you need for your next role
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 max-w-6xl mx-auto">
            {features.map((feature, index) => (
              <Card
                key={index}
                className="border-2 border-muted bg-background hover:border-primary hover:shadow-xl hover:scale-[1.02] transition-all duration-300 ease-in-out rounded-xl p-6"
              >
                <CardContent className="text-center flex flex-col items-center">
                  <div className="flex flex-col items-center justify-center gap-4 w-full">
                    {feature.icon}
                    <h3 className="text-2xl font-semibold tracking-tight mb-2 text-foreground">
                      {feature.title}
                    </h3>
                    <p className="text-muted-foreground text-base leading-relaxed tracking-normal text-center">
                      {feature.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="w-full py-10 md:py-20 bg-muted/40">
        <div className="container mx-auto px-6 md:px-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 max-w-6xl mx-auto">
            {[
              // Real numbers derived from the app, not marketing estimates.
              { stat: `${industries.length}`, label: "Industries" },
              { stat: `${industries.reduce((n, i) => n + i.subIndustries.length, 0)}`, label: "Specializations" },
              { stat: "10", label: "Questions per mock quiz" },
              { stat: "24/7", label: "Available, no waiting" },
            ].map((item, index) => (
              <div
                key={index}
                className="flex flex-col items-center justify-center text-center space-y-4 bg-background rounded-xl p-6 border border-muted hover:border-primary hover:shadow-lg transition-all duration-300 ease-in-out"
              >
                <h3 className="text-5xl font-extrabold text-foreground tracking-tight">
                  {item.stat}
                </h3>
                <p className="text-muted-foreground text-base leading-snug">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="w-full py-12 md:py-20 lg:py-24 bg-background relative overflow-hidden">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center max-w-3xl mx-auto mb-12" data-aos="fade-up">
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4">
              How Watshibo Stands Out
            </h2>
            <p className=" text-base md:text-lg leading-relaxed">
              Four simple steps to get started with Watshibo and accelerate your career growth.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 max-w-6xl mx-auto">
            {howItWorks.map((item, index) => (
              <div
                key={index}
                className="group flex flex-col items-center text-center space-y-5 p-6 rounded-xl border border-border bg-card/80 backdrop-blur-md shadow-md hover:shadow-lg transition-all duration-300"
                data-aos="fade-up"
                data-aos-delay={index * 100}
              >
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary text-2xl shadow-inner group-hover:scale-105 group-hover:bg-primary/20 transition-transform duration-300">
                  {item.icon}
                </div>
                <h3 className="font-semibold text-lg md:text-xl tracking-tight">{item.title}</h3>
                <p className="text-muted-foreground text-sm leading-snug">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="w-full py-8 md:py-16 lg:py-24 bg-background">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-3xl font-bold tracking-tight text-center mb-4 text-foreground">
              Frequently asked questions
            </h2>
            <p className="text-muted-foreground text-base md:text-lg leading-relaxed">
              Got questions? We&apos;ve got answers. Explore our frequently asked questions to learn more.
            </p>
          </div>

          <div className="max-w-4xl mx-auto">
            <Accordion type="single" collapsible>
              {faqs.map((f, idx) => (
                <AccordionItem key={idx} value={`item-${idx}`}>
                  <AccordionTrigger>{f.question}</AccordionTrigger>
                  <AccordionContent>
                    <p className="text-muted-foreground">{f.answer}</p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>
      <section className="w-full ">
        <div className="mx-auto py-24 gradient rounded-lg">
          <div className="flex flex-col items-center justify-center space-y-4 text-center max-w-3xl mx-auto px-4">
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
              Ready to get started?
            </h2>
            <p className="mx-auto max-w-[600px] text-muted-foreground text-base md:text-lg leading-relaxed">
              Set up your profile in two minutes and get industry insights, a mock interview and a tailored resume today.
            </p>
            <Button asChild size="lg" className="px-8 transition-all duration-300 hover:scale-105 hover:shadow-lg" variant="secondary">
              <Link href="/dashboard">
                Get Started <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}