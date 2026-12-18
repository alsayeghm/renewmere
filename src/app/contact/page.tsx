import { PageFrame } from "@/components/PageFrame";
import { ContactForm } from "@/components/ContactForm";

export const metadata = {
  title: "Contact — Renewmere",
  description: "Questions about Renewmere? Email hello@renewmere.com or use the form.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <PageFrame
      eyebrow="Contact"
      title="Talk to us"
      intro="We read every message. Email hello@renewmere.com or use the form and we'll reply by email."
    >
      <ContactForm />
      {/* Chat widget slot: a third-party chat script can mount here later. No chat tool is installed. */}
      <div id="chat-widget-slot" />
    </PageFrame>
  );
}
