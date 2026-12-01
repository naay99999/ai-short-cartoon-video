import ReactMarkdown from "react-markdown";

export function Markdown({ children }: { children: string }) {
  return (
    <div className="md max-w-[72ch] text-[15px] leading-relaxed">
      <ReactMarkdown>{children}</ReactMarkdown>
    </div>
  );
}
