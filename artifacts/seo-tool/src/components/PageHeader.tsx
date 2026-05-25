import React from "react";

export function PageHeader({ title, description }: { title: string, description: string }) {
  return (
    <div className="mb-8 border-b border-border pb-6">
      <h1 className="text-2xl font-bold tracking-tighter uppercase mb-2 text-foreground">{title}</h1>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}
