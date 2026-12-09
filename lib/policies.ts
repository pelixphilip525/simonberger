export const policyDefaults: Record<string, { title: string; body: string }> = {
  shipping: {
    title: "Shipping and Delivery",
    body: "Original glass works travel in a crate. International delivery is offered, and the freight cost is confirmed for your address before any payment is taken.\n\nYou can also collect a work by appointment. That option has no freight charge. The studio confirms the appointment before the work is released.\n\nImport duties, taxes, and brokerage in the destination country are not included unless the invoice says so. The recipient is responsible for customs clearance unless the studio has agreed otherwise in writing.\n\nA tracking reference is added to the order when the crate is dispatched. Dates on this site are shown in UTC.",
  },
  returns: {
    title: "Returns and Refunds",
    body: "These are unique objects. A sale of an original work can be reversed only when the studio agrees in writing. Commissioned portraits are made from your references and are not returned unless the work arrives damaged.\n\nIf a crate arrives damaged, write to the studio within 48 hours of delivery and include photographs of the crate and the work. Do not discard the packing until the studio has replied.\n\nCryptocurrency refunds, when agreed, are a separate transfer recorded by the studio. The website does not broadcast a refund on its own. A refund is entered against the order only after that transfer is made.",
  },
  privacy: {
    title: "Privacy",
    body: "The studio collects the details you submit: name, email, telephone, shipping address, order notes, and, for a commission, the photographs and documents you upload.\n\nCommission files are stored privately. They are available to you and to the studio, not to other visitors.\n\nPayment records store the receiving address, the expected amount, the exchange rate and its time, and the transaction hash you submit. The site never asks for a seed phrase or a private key.\n\nMessages are used to fulfil the order, to reply to you, and to send the letters you subscribe to. You can unsubscribe from the letter with the link in each message, and you can ask for your account to be closed.\n\nThe site does not sell personal information.",
  },
  terms: {
    title: "Terms",
    body: "An order for a priced work is an offer to buy that work at the published price, plus any delivery and tax shown before you pay. The contract is complete when payment is verified. A request for a work without a published price is an enquiry. It does not reserve the work and it does not take payment.\n\nA commission request is a brief. Production begins when the studio accepts it and any requested payment has been verified.\n\nYou receive the physical artwork. Copyright in the image remains with the artist. Commission references are used only to consider and make the work you asked for.\n\nAccounts must be opened with accurate details. You are responsible for activity under your password.",
  },
  payment: {
    title: "Payment",
    body: "Prices are in US dollars. If you pay in a digital currency, the token amount is calculated from a published exchange rate at the moment the payment instruction is created. The rate, its source, and the time are shown before you send anything.\n\nTwo methods can be offered, once the studio has configured them: a transfer to the studio wallet, or a payment from a browser wallet on the stated network. The site never asks for a seed phrase or a private key.\n\nAn order is not marked paid because the browser says the transaction succeeded. The server reads the transaction, checks the network, the destination, the token, the amount, and the confirmations, and only then records the payment. A transaction hash can be used once.\n\nPayment instructions expire. A transfer that arrives after the window is held for the studio to review. It is not ignored, and it is not treated as paid automatically.",
  },
};

export const faqs = [
  {
    q: "How is the portrait made?",
    a: "By controlled impact. The hammer opens fractures in the glass. From close up they are a network of cracks. From further away they form a face or a figure.",
  },
  {
    q: "Are the works on the site for sale?",
    a: "Only when a price is published and the status is available. Otherwise the work can be requested. The studio confirms availability before a sale.",
  },
  {
    q: "Can I commission a portrait from my own photograph?",
    a: "Yes. The commission form accepts photographs, reference images, PDFs, and a written brief. The studio reviews the material before confirming a price or a production time.",
  },
  {
    q: "When do I pay for a commission?",
    a: "After the studio confirms the amount. Until then the request is a brief, not a charge.",
  },
  {
    q: "How does international delivery work?",
    a: "Works are crated. Freight is quoted for your address before payment, unless you choose collection by appointment.",
  },
  {
    q: "Which currency is used?",
    a: "US dollars. A digital-currency payment shows the token amount and the exchange rate before you send it.",
  },
  {
    q: "Do you store wallet keys?",
    a: "No. A browser wallet stays in your own browser. The server only receives the transaction hash and checks it on the network.",
  },
];
