import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import logo from "@/assets/logo.png";
import { ChevronDown, Menu, X } from "lucide-react";
import { useAuth, signOut } from "@/lib/auth";
import { hasMin } from "@/lib/permissions";
import { useSiteSettings } from "@/lib/cms";
import { readSocialSettings } from "@/lib/social-accounts";
import { SocialAccounts } from "@/components/SocialAccounts";
import { Button } from "@/components/ui/button";

const primaryNav = [
  { to: "/about", label: "About" },
  { to: "/divisions", label: "Service Lines" },
  { to: "/projects", label: "Projects" },
  { to: "/request", label: "Request Service" },
 ] as const;

const moreNav = [
  { to: "/blog", label: "Knowledge & Insights" },
  { to: "/contact", label: "Contact" },
  { to: "/track", label: "Track Request" },
] as const;

export function Header() {
  const [open, setOpen] = useState(false);
  const { session, role } = useAuth();
  const settings = useSiteSettings();
  const navigate = useNavigate();
  const isAdminTier = hasMin(role, "viewer");
  const dashboardTo = isAdminTier ? "/admin" : "/dashboard";

  const handleLogout = async () => {
    await signOut();
    navigate({ to: "/" });
  };

  const linkClass = "rounded-md px-3 py-2 text-sm font-medium text-foreground/80 transition hover:bg-accent hover:text-foreground";
  const activeClass = { className: "rounded-md px-3 py-2 text-sm font-semibold text-brand-blue bg-accent" };
  const logoSrc = settings.logo_url || logo;
  const socialAccounts = readSocialSettings(settings.social_links);
  const showSocialAccounts = socialAccounts.some((account) => account.handle.trim());

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
      <div className={`min-h-8 border-b ${showSocialAccounts ? "bg-secondary text-secondary-foreground" : "border-transparent"}`}>
        <div className="mx-auto min-h-8 max-w-7xl px-4">
          {showSocialAccounts && <SocialAccounts accounts={socialAccounts} className="skywave-social-strip" />}
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" className="flex items-center gap-3">
          <img src={logoSrc} alt="SKYWAVE NEXUS Integrated Solutions logo" className="h-11 w-11 object-contain" />
          <div className="leading-tight">
            <div className="text-sm font-bold text-brand-navy sm:text-base">SKYWAVE NEXUS</div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-brand-blue sm:text-xs">
              Integrated Solutions
            </div>
          </div>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {primaryNav.map((n) => (
            <Link key={n.to} to={n.to} className={linkClass} activeProps={activeClass}>{n.label}</Link>
          ))}
          <details className="group relative">
            <summary className={`${linkClass} inline-flex cursor-pointer list-none items-center gap-1`}>
              More <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
            </summary>
            <div className="absolute right-0 top-full z-50 mt-1 min-w-52 border bg-popover p-1 text-popover-foreground shadow-elegant">
              {moreNav.map((n) => <Link key={n.to} to={n.to} className="block rounded-md px-3 py-2 text-sm hover:bg-accent">{n.label}</Link>)}
            </div>
          </details>
          <details className="group relative">
            <summary className={`${linkClass} inline-flex cursor-pointer list-none items-center gap-1`}>
              Account <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
            </summary>
            <div className="absolute right-0 top-full z-50 mt-1 min-w-40 border bg-popover p-1 text-popover-foreground shadow-elegant">
              {session ? (
                <>
                  <Link to={dashboardTo} className="block rounded-md px-3 py-2 text-sm hover:bg-accent">Dashboard</Link>
                  <Button variant="ghost" onClick={handleLogout} className="w-full justify-start">Sign out</Button>
                </>
              ) : (
                <>
                  <Link to="/sign-in" className="block rounded-md px-3 py-2 text-sm hover:bg-accent">Sign in</Link>
                  <Link to="/sign-up" className="block rounded-md px-3 py-2 text-sm hover:bg-accent">Create account</Link>
                </>
              )}
            </div>
          </details>
        </nav>

        <Button variant="ghost" size="icon" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="shrink-0 lg:hidden">
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </Button>
      </div>
      {open && (
        <div className="border-t bg-background lg:hidden">
          <nav aria-label="Mobile navigation" className="mx-auto flex max-w-7xl flex-col px-4 py-2">
            {primaryNav.map((n) => (
              <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="rounded-md px-3 py-3 text-sm font-medium hover:bg-accent" activeProps={{ className: "rounded-md px-3 py-3 text-sm font-semibold text-brand-blue bg-accent" }}>{n.label}</Link>
            ))}
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between rounded-md px-3 py-3 text-sm font-medium hover:bg-accent">
                More <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
              </summary>
              <div className="border-l pl-3">
                {moreNav.map((n) => <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="block rounded-md px-3 py-2 text-sm hover:bg-accent">{n.label}</Link>)}
              </div>
            </details>
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between rounded-md px-3 py-3 text-sm font-medium hover:bg-accent">
                Account <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
              </summary>
              <div className="border-l pl-3">
                {session ? (
                  <>
                    <Link to={dashboardTo} onClick={() => setOpen(false)} className="block rounded-md px-3 py-2 text-sm font-semibold text-brand-blue">Dashboard</Link>
                    <Button variant="ghost" onClick={() => { setOpen(false); handleLogout(); }} className="justify-start">Sign out</Button>
                  </>
                ) : (
                  <>
                    <Link to="/sign-in" onClick={() => setOpen(false)} className="block rounded-md px-3 py-2 text-sm">Sign in</Link>
                    <Link to="/sign-up" onClick={() => setOpen(false)} className="block rounded-md px-3 py-2 text-sm">Create account</Link>
                  </>
                )}
              </div>
            </details>
          </nav>
        </div>
      )}
    </header>
  );
}
