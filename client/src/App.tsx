import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import CreateResolution from "./pages/CreateResolution";
import ResolutionPage from "./pages/ResolutionPage";
import MessagePage, { ThanksPage } from "./pages/MessagePage";
import ReportPage from "./pages/ReportPage";
import PairPage from "./pages/PairPage";
import { AboutPage, ContactPage, PrivacyPage, RecoverPage, TermsPage } from "./pages/InfoPages";

function Router() {
  return <Switch>
    <Route path="/" component={Home} />
    <Route path="/create" component={CreateResolution} />
    <Route path="/r/:slug/message" component={MessagePage} />
    <Route path="/r/:slug/thanks" component={ThanksPage} />
    <Route path="/r/:slug/report" component={ReportPage} />
    <Route path="/pair/:sourceSlug/:targetSlug" component={PairPage} />
    <Route path="/r/:slug" component={ResolutionPage} />
    <Route path="/recover" component={RecoverPage} />
    <Route path="/about" component={AboutPage} />
    <Route path="/privacy" component={PrivacyPage} />
    <Route path="/terms" component={TermsPage} />
    <Route path="/contact" component={ContactPage} />
    <Route path="/404" component={NotFound} />
    <Route component={NotFound} />
  </Switch>;
}

function App() {
  return <ErrorBoundary><ThemeProvider defaultTheme="light"><TooltipProvider><Toaster /><Router /></TooltipProvider></ThemeProvider></ErrorBoundary>;
}

export default App;
