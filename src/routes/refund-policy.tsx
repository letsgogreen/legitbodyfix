import { createFileRoute } from "@tanstack/react-router";

import { LegalPage } from "@/components/site/LegalPage";

export const Route = createFileRoute("/refund-policy")({ component: RefundPolicyPage });

function RefundPolicyPage() {
  return (
    <LegalPage eyebrow="Purchases" title="Refund policy">
      <section><h2>1. How purchases are sold</h2><p>LegitBodyFix is operated by Song J. Digital programs are sold directly by LegitBodyFix, and payments are processed through PayPal. Digital access begins after PayPal confirms a completed payment.</p></section>
      <section><h2>2. Refund eligibility</h2><p>If you were charged twice, received the wrong product, or cannot access the purchased content because of a verified technical problem we cannot resolve, you may request a refund. Submit the request within 7 calendar days of purchase. We review requests individually and may confirm account activity or attempt to fix access before issuing a refund. Mandatory local consumer rights, including any statutory withdrawal right, always apply.</p><p>A refund or replacement may also be appropriate when a material technical defect prevents access or the purchased product is not delivered as described. Evidence of fraud or refund abuse may make a request ineligible.</p></section>
      <section><h2>3. Digital content already used</h2><p>In jurisdictions where the law permits, a statutory withdrawal right may end after you expressly consent to immediate access and begin downloading, streaming, or otherwise using the digital content. This does not remove rights that apply to faulty, misdescribed, or inaccessible content.</p></section>
      <section><h2>4. Requesting a refund</h2><p>Open the purchase in your <a href="https://www.paypal.com/myaccount/activities/" target="_blank" rel="noreferrer">PayPal activity</a> and use its seller-contact or resolution option. Include the checkout email and the PayPal transaction ID. You can also email <a href="mailto:thriveinside@protonmail.com">thriveinside@protonmail.com</a> if you need help identifying or accessing your purchase.</p></section>
      <section><h2>5. Processing</h2><p>If approved, the refund is issued through PayPal to the original payment method where possible. Processing time depends on the payment provider and applicable law.</p></section>
    </LegalPage>
  );
}
