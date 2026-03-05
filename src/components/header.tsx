'use client';

import Link from 'next/link';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { UserNav } from '@/components/user-nav';
import Logo from './logo';
import { cn } from '@/lib/utils';
import { usePathname } from 'next/navigation';
import { ThemeToggle } from './theme-toggle';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Menu } from 'lucide-react';
import React from 'react';

export default function Header() {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const navLinks = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/live', label: 'Live Scores' },
    { href: '/predictions', label: 'My Predictions' },
    { href: '/ai-performance', label: 'AI Performance' },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        {/* Mobile menu for logged-in users */}
        {user && (
          <div className="md:hidden">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="mr-2">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle Menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-full max-w-xs">
                <nav className="grid gap-6 text-lg font-medium p-6">
                  <Link
                    href="/"
                    className="flex items-center gap-2 text-lg font-semibold mb-4"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Logo />
                  </Link>
                  {navLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        'transition-colors hover:text-foreground',
                        pathname === link.href ? 'text-foreground' : 'text-muted-foreground'
                      )}
                    >
                      {link.label}
                    </Link>
                  ))}
                   <Link
                      href="/debug/api-compare"
                      onClick={() => setMobileMenuOpen(false)}
                      className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                      API Compare Tool
                    </Link>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        )}

        <div className="mr-4 items-center hidden md:flex">
          <Logo />
        </div>
        
        {/* This makes sure the logo is centered on mobile when not logged in */}
        <div className="md:hidden flex-1">
             <div className="flex justify-center">
                {!user && <Logo />}
            </div>
        </div>


        {/* Desktop navigation for logged-in users */}
        {user && (
          <nav className="hidden items-center gap-6 text-sm md:flex">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'transition-colors hover:text-foreground/80',
                  pathname === link.href ? 'text-foreground' : 'text-foreground/60'
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        )}

        <div className="flex flex-1 items-center justify-end gap-2">
          <ThemeToggle />
          {loading ? null : user ? (
            <>
              <div className="hidden md:flex">
                 <Button asChild variant="outline" size="sm">
                    <Link href="/debug/api-compare">API-Compare Tool</Link>
                </Button>
              </div>
              <UserNav user={user} />
            </>
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild>
                <Link href="/signup">Sign Up</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
