import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { cn } from "@/lib/utils";
import { normalizeMath } from "@/lib/normalizeMath";

interface Props {
  children: string;
  className?: string;
}

/**
 * Renders MCQ question / explanation text. Supports GFM markdown tables and
 * LaTeX math (via $...$ / $$...$$ / \(...\) / \[...\]). Also normalizes
 * common non-LaTeX patterns like sqrt(x), √x, x^2 into proper math so they
 * render as symbols instead of code-like text.
 */
export const QuestionContent = ({ children, className }: Props) => {
  const content = normalizeMath(children || "");
  return (
    <div className={cn("prose prose-sm max-w-none dark:prose-invert prose-p:my-0 prose-p:leading-relaxed", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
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
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default QuestionContent;
