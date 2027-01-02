import { parseBlocks, type PageBlock } from "../lib/page-content";

function Block({ block }: { block: PageBlock }) {
  if (block.type === "heading") return <h2>{block.text}</h2>;
  if (block.type === "list") return <ul>{block.items.map((item, index) => <li key={index}>{item}</li>)}</ul>;
  return <p style={{ whiteSpace: "pre-line" }}>{block.text}</p>;
}

export function PageText({ body }: { body: string }) {
  return <>{parseBlocks(body).map((block, index) => <Block block={block} key={index} />)}</>;
}

// Each "## Question" heading followed by text becomes a collapsible answer.
export function FaqText({ body }: { body: string }) {
  const items: { question: string; answer: PageBlock[] }[] = [];
  const intro: PageBlock[] = [];
  for (const block of parseBlocks(body)) {
    if (block.type === "heading") items.push({ question: block.text, answer: [] });
    else if (items.length) items[items.length - 1].answer.push(block);
    else intro.push(block);
  }
  return (
    <>
      {intro.map((block, index) => <Block block={block} key={index} />)}
      <div className="faq-cards">
        {items.map(({ question, answer }, index) => (
          <details key={index}>
            <summary>{question}</summary>
            <div className="faq-answer">{answer.map((block, position) => <Block block={block} key={position} />)}</div>
          </details>
        ))}
      </div>
    </>
  );
}
