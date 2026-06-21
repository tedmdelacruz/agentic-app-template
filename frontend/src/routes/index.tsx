import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Zap, Shield, BarChart3 } from "lucide-react";
import { auth } from "../api/client";

export const Route = createFileRoute("/")({
  component: LandingPage,
});

const apiDocsUrl = `${import.meta.env.API_BASE_URL.replace(/\/$/, "")}/api/docs`;

const FEATURES = [
  {
    icon: Zap,
    title: "Blazing Fast",
    description:
      "Built on a modern async stack — Django Ninja, Celery, and Redis — your jobs run in parallel and stream results in real time.",
  },
  {
    icon: Shield,
    title: "Secure by Default",
    description:
      "JWT authentication protects every endpoint. Tokens refresh automatically so sessions stay alive without extra clicks.",
  },
  {
    icon: BarChart3,
    title: "Full Observability",
    description:
      "Monitor every worker and task in the Flower dashboard. No guessing — see exactly what's running and when.",
  },
];

function LandingPage() {
  const isLoggedIn = auth.isAuthenticated();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Nav */}
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <span className="text-lg font-semibold tracking-tight">Acme</span>
          <nav className="flex items-center gap-3">
            {isLoggedIn ? (
              <Button asChild>
                <Link to="/app">Go to app</Link>
              </Button>
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <Link to="/login">Sign in</Link>
                </Button>
                <Button asChild>
                  <Link to="/login">Get started</Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <span className="mb-4 inline-block rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground">
          Now in public beta
        </span>
        <h1 className="mb-4 max-w-2xl text-5xl font-bold tracking-tight">
          Acme
        </h1>
        <p className="mb-8 max-w-xl text-lg text-muted-foreground">
          A production-ready scaffold for async Python workloads — live progress
          via SSE, a real-time Celery dashboard, and JWT auth out of the box.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button size="lg" asChild>
            <Link to="/login">Start for free</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <a href={apiDocsUrl} target="_blank" rel="noopener noreferrer">
              View API docs
            </a>
          </Button>
        </div>
      </section>

      {/* Feature cards */}
      <section className="border-t bg-muted/40 px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-12 text-center text-3xl font-bold tracking-tight">
            Everything you need, nothing you don't
          </h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <Card key={title}>
                <CardHeader>
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle className="text-base">{title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-center px-6">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Acme. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
