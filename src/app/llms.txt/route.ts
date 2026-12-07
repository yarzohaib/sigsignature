export const dynamic = "force-static";

export async function GET() {
  const content = `# Sig Signature

> Sig Signature is a free online email signature generator by The Nevon. It produces lightweight, table-based HTML email signatures that render consistently in Gmail, Outlook, Apple Mail and 40+ other email clients.

Signatures are built with nested tables and inline CSS so they survive the Microsoft Word rendering engine used by desktop Outlook as well as WebKit-based clients such as Apple Mail. Output is kept under 10 KB so Gmail never clips it, images are served retina-ready from a CDN, and no tracking pixels are added. The free plan includes up to 3 active signatures, standard templates, one-click HTML copy and PNG export. The Premium plan ($10/project) adds unlimited signatures, team member management, brand palettes and automated sync.

## Product

- [Home](https://www.sigsignature.com/): Overview of the free email signature creator and builder
- [Design Studio](https://www.sigsignature.com/design-studio): Build and customize an email signature with a live preview
- [Templates](https://www.sigsignature.com/templates): Gallery of ready-made email signature templates
- [Pricing](https://www.sigsignature.com/pricing): Free and Premium plan details
- [Draw Signature Online](https://www.sigsignature.com/e-signature): Create a free e-signature by typing, drawing or uploading a PDF

## Email Client Generators

- [Gmail Signature Generator](https://www.sigsignature.com/gmail-signature-generator): Create and install an email signature for Gmail
- [Outlook Signature Generator](https://www.sigsignature.com/outlook-signature-generator): Create and install an email signature for Outlook on Windows, Mac and web
- [Apple Mail Signature Generator](https://www.sigsignature.com/apple-mail-signature-generator): Create and install an email signature for Apple Mail on macOS and iOS

## Help & Resources

- [Help Center](https://www.sigsignature.com/help): Step-by-step guides for creating, installing and managing signatures
- [Blog](https://www.sigsignature.com/blog): Articles on email signature design, branding and deliverability
- [Use Cases](https://www.sigsignature.com/use-cases): How sales, marketing and recruiting teams use Sig Signature
- [Product Updates](https://www.sigsignature.com/updates): Release notes and new features

## Company

- [About](https://www.sigsignature.com/about): About Sig Signature and The Nevon
- [Team](https://www.sigsignature.com/team): The people building Sig Signature
- [Contact](https://www.sigsignature.com/contact): Support and contact form (team@thenevon.com)
- [The Nevon](https://www.thenevon.com): Developer of Sig Signature

## Optional

- [Privacy Policy](https://www.sigsignature.com/privacy): How user data is collected and handled
- [Terms of Service](https://www.sigsignature.com/terms): Terms governing use of Sig Signature
- [Cookie Policy](https://www.sigsignature.com/cookies): Cookies used on the site
`;

  return new Response(content, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
