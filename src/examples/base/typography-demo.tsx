import { Blockquote, H1, H2, H3, InlineCode, Lead, List, Muted, P } from "@/components/atom/typography"

export default function TypographyDemo() {
  return (
    <div className="max-w-xl">
      <H1>Typography</H1>
      <Lead>A consistent scale for headings, body and inline text.</Lead>
      <H2>Headings</H2>
      <P>
        Body copy uses <InlineCode>leading-7</InlineCode> and spaces itself from the previous block.
      </P>
      <H3>Quotes and lists</H3>
      <Blockquote>Logical properties keep this quote correct in both directions.</Blockquote>
      <List>
        <li>Semantic color tokens</li>
        <li>RTL-safe spacing</li>
      </List>
      <Muted>Muted helper text.</Muted>
    </div>
  )
}
