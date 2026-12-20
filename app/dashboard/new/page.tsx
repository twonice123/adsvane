import StartForm from "@/app/signup/StartForm";
import SignupShell from "@/app/components/SignupShell";

export const metadata = { title: "Create your business profile", robots: { index: false } };

export default function NewBusiness() {
  return (
    <SignupShell>
      <StartForm needAccount={false} />
    </SignupShell>
  );
}
