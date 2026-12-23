import type { Metadata } from "next";
import Link from "next/link";

// Public (see middleware.ts): Google's sign-in screen links here, and requires
// it before the app can be published. Keep it true: if sign-in ever asks
// Google for more than name and email, this page has to say so.
export const metadata: Metadata = { title: "Privacy policy · Supreme Art ERP" };

const h: React.CSSProperties = { fontSize: 16, fontWeight: 700, margin: "24px 0 6px" };
const para: React.CSSProperties = { margin: "0 0 10px" };

export default function PrivacyPage() {
  return (
    <article style={{ maxWidth: 680, margin: "0 auto", padding: "32px 20px 64px", lineHeight: 1.65, fontSize: 14.5, color: "var(--text)" }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Privacy policy</h1>
      <p style={{ color: "var(--text2)", fontSize: 13, margin: "4px 0 18px" }}>Supreme Art ERP · last updated 23 December 2026</p>

      <p style={para}>
        Supreme Art ERP is the internal system Supreme Art (Pvt) Ltd uses to run its factory: attendance, leave, payroll,
        purchasing and gate records. Only people the company has approved can sign in.
      </p>

      <h2 style={h}>What we get from Google</h2>
      <p style={para}>
        When you sign in with Google we receive your name, your email address and whether Google has verified that address.
        We use the email address to check that you are an approved user, and your name to show who is signed in and who made
        each change. Google may also send a link to your profile picture; we don&apos;t keep it.
      </p>
      <p style={para}>
        We never see your Google password, and we can&apos;t read your Gmail, Drive, calendar, contacts or anything else in
        your account.
      </p>

      <h2 style={h}>What we keep</h2>
      <p style={para}>
        Your name, email address, role and the time you last signed in, for as long as you have an account. While you are
        signed in, a cookie in your browser keeps you signed in for up to 30 days. The system also records changes people
        make, with their name and the time, as part of the company&apos;s records.
      </p>

      <h2 style={h}>Who we share it with</h2>
      <p style={para}>
        We don&apos;t sell your information, use it for advertising, or give it to other companies for their own use. It is
        stored with the hosting and backup providers that run the system for us. We use information received from Google only
        to sign you in and to show who did what.
      </p>

      <h2 style={h}>Your choices</h2>
      <p style={para}>
        You can remove the ERP&apos;s access in your{" "}
        <a href="https://myaccount.google.com/connections" rel="noreferrer">Google account settings</a> at any time. To have
        your account or its details corrected or removed, write to{" "}
        <a href="mailto:info@supremeart.pk">info@supremeart.pk</a>. We may need to keep records the company is required to
        hold, such as attendance and payroll.
      </p>

      <p style={{ marginTop: 32 }}><Link href="/login">← Back to sign in</Link></p>
    </article>
  );
}
