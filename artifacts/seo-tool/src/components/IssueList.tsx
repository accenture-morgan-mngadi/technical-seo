import React from "react";
import { AlertCircle, AlertTriangle, Info } from "lucide-react";
import { Issue } from "@workspace/api-client-react";
import { Badge } from "./ui/badge";

export function IssueList({ issues }: { issues?: Issue[] }) {
  if (!issues || issues.length === 0) return null;

  return (
    <div className="space-y-2 mt-4">
      {issues.map((issue, idx) => (
        <div 
          key={idx} 
          className={`p-3 border flex items-start gap-3 ${
            issue.severity === 'error' ? 'bg-destructive/10 border-destructive/20 text-destructive' :
            issue.severity === 'warning' ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-500' :
            'bg-blue-500/10 border-blue-500/20 text-blue-500'
          }`}
        >
          {issue.severity === 'error' && <AlertCircle className="w-5 h-5 shrink-0" />}
          {issue.severity === 'warning' && <AlertTriangle className="w-5 h-5 shrink-0" />}
          {issue.severity === 'info' && <Info className="w-5 h-5 shrink-0" />}
          <div className="flex-1">
            <p className="text-sm font-medium">{issue.message}</p>
            {issue.line && <p className="text-xs opacity-80 mt-1">Line: {issue.line}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
