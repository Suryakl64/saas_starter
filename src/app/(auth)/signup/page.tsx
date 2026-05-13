import { SignupForm } from "@/features/auth/signup-form";

export default function SignupPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
        <p className="text-sm text-muted-foreground">Start a workspace and invite your team in minutes.</p>
      </div>
      <SignupForm />
    </div>
  );
}
