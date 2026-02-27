import AuthForm from '@/components/auth-form';
import Logo from '@/components/logo';

export default function LoginPage() {
  return (
    <div className="container flex h-[calc(100vh-4rem)] items-center justify-center">
      <div className="flex flex-col items-center space-y-6 w-full max-w-sm">
        <div className="text-center space-y-2">
            <Logo className="justify-center text-2xl"/>
            <h1 className="text-2xl font-headline font-semibold tracking-tight">
                Welcome back
            </h1>
            <p className="text-sm text-muted-foreground">
                Enter your email and password to sign in to your account
            </p>
        </div>
        <AuthForm mode="login" />
      </div>
    </div>
  );
}
