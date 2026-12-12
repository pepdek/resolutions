import { Route, Switch } from "wouter";
import Agent from "./pages/Agent";
import Home from "./pages/Home";
import Join from "./pages/Join";
import Make from "./pages/Make";
import Pact from "./pages/Pact";
import Admin from "./pages/Admin";
import Store from "./pages/Store";
import Wall from "./pages/Wall";
import { NotFound, Privacy, Terms } from "./pages/Info";

export default function App() {
  return <Switch>
    <Route path="/" component={Home} />
    <Route path="/make" component={Make} />
    <Route path="/wall" component={Wall} />
    <Route path="/admin" component={Admin} />
    <Route path="/store" component={Store} />
    <Route path="/join/:slug" component={Join} />
    <Route path="/r/:slug" component={Pact} />
    <Route path="/agent" component={Agent} />
    <Route path="/privacy" component={Privacy} />
    <Route path="/terms" component={Terms} />
    <Route component={NotFound} />
  </Switch>;
}
