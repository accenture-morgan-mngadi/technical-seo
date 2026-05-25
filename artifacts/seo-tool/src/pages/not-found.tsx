import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-full w-full flex items-center justify-center p-8 bg-background">
      <Card className="w-full max-w-md rounded-none border-border bg-card">
        <CardContent className="pt-8 pb-8 flex flex-col items-center text-center">
          <AlertCircle className="h-12 w-12 text-primary mb-6" />
          <h1 className="text-4xl font-bold tracking-tighter uppercase mb-2">404</h1>
          <p className="text-muted-foreground mb-8 font-mono text-sm">
            ERR_PAGE_NOT_FOUND: The requested path could not be resolved.
          </p>
          <Button asChild className="rounded-none w-full">
            <Link href="/">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Return to Dashboard
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
