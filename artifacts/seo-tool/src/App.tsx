import React from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout/Shell";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import Robots from "@/pages/Robots";
import Htaccess from "@/pages/Htaccess";
import Sitemap from "@/pages/Sitemap";
import Hreflang from "@/pages/Hreflang";
import Serp from "@/pages/Serp";
import Schema from "@/pages/Schema";
import BlogList from "@/pages/BlogList";
import BlogPostDetail from "@/pages/BlogPostDetail";

const queryClient = new QueryClient();

function AppRouter() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/robots" component={Robots} />
        <Route path="/htaccess" component={Htaccess} />
        <Route path="/sitemap" component={Sitemap} />
        <Route path="/hreflang" component={Hreflang} />
        <Route path="/serp" component={Serp} />
        <Route path="/schema" component={Schema} />
        <Route path="/blog" component={BlogList} />
        <Route path="/blog/:slug" component={BlogPostDetail} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AppRouter />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
