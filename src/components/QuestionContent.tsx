import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

interface Props {
  children: string;
  className?: string;
}

/**
 * Renders MCQ question / explanation text. Supports GFM markdown tables so
 * AI-generated questions that include tabular data display correctly.
 * Plain text without markdown still renders normally.
 */
export const QuestionContent = ({ children, className }: Props) => {
  return (
    <div className={cn("prose prose-sm max-w-none dark:prose-invert prose-p:my-0 prose-p:leading-relaxed", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          table: ({ node, ...props }) => (
            <div className="my-2 overflow-x-auto -mx-1">
              <table className="min-w-full border-collapse border border-border text-xs md:text-sm" {...props} />
            </div>
          ),
          thead: ({ node, ...props }) => <thead className="bg-muted" {...props} />,
          th: ({ node, ...props }) => (
            <th className="border border-border px-2 py-1.5 text-left font-semibold" {...props} />
          ),
          td: ({ node, ...props }) => (
            <td className="border border-border px-2 py-1.5 align-top" {...props} />
          ),
          p: ({ node, ...props }) => <p className="my-1" {...props} />,
        }}
      >
        {children || ""}
      </ReactMarkdown>
    </div>
  );
};

export default QuestionContent;
