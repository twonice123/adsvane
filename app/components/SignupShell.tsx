// The Sign in screen's look (purple-pink background, Goozio logo, white rounded card),
// used by every Create account step so the whole flow feels like one screen.
export default function SignupShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="si">
      <header className="si-top">
        <span className="si-logo">Goo<span>zio</span></span>
        <p className="si-tag">Find trusted local pros near you</p>
      </header>
      <div className="si-box si-flow">{children}</div>
    </div>
  );
}
