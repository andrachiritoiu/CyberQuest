import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "../ui/card";

interface EmptyPanelProps {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: ReactNode;
}

export function EmptyPanel({ icon: Icon, title, body, action }: EmptyPanelProps) {
  return (
    <Card className="flex items-start gap-4 p-6">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-aqua-400/15 to-violette-500/10 text-aqua-300 ring-1 ring-inset ring-aqua-400/20">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-white">{title}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-300">{body}</p>
        {action ? <div className="mt-4">{action}</div> : null}
      </div>
    </Card>
  );
}
