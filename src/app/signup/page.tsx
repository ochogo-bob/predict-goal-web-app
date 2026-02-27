import AuthForm from '@/components/auth-form';
import Logo from '@/components/logo';
import Link from 'next/link';

export default function SignupPage() {
  return (
    <div className="container flex h-[calc(100vh-4rem)] items-center justify-center">
      <div className="flex flex-col items-center space-y-6 w-full max-w-sm">
        <div className="text-center space-y-2">
            <Logo className="justify-center text-2xl"/>
            <h1 className="text-2xl font-headline font-semibold tracking-tight">
                Create an account
            </h1>
            <p className="text-sm text-muted-foreground">
                Enter your email below to create your account
            </p>
        </div>
        <AuthForm mode="signup" />
        <p className="px-8 text-center text-sm text-muted-foreground">
            By clicking continue, you agree to our{' '}
            <Link
                href="/terms"
                className="underline underline-offset-4 hover:text-primary"
            >
                Terms of Service
            </Link>{' '}
            and{' '}
            <Link
                href="/privacy"
                className="underline underline-offset-4 hover:text-primary"
            >
                Privacy Policy
            </Link>
            .
        </p>
      </div>
    </div>
  );
}
