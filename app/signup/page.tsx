import AuthForm from "@/components/auth-form";

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const params = await searchParams;
  const accountType = params.type === "developer" ? "developer" : "individual";
  return <AuthForm mode="signup" accountType={accountType} />;
}