import { Route, Switch } from "wouter";
import Agent from "./pages/Agent";
import Landing from "./qdp/Landing";
import Start from "./qdp/Start";
import PoolPage from "./qdp/Pool";
import Open from "./qdp/Open";
import Join from "./pages/Join";
import Make from "./pages/Make";
import Pact from "./pages/Pact";
import Admin from "./pages/Admin";
import Store from "./pages/Store";
import Wall from "./pages/Wall";
import Week from "./pages/Week";
import { NotFound, Privacy, Terms } from "./pages/Info";

import Code from "./pages/Code";
import { Changelog, HowItWorks, Ideas, QuittersDay } from "./pages/Guides";
import { keepSourceTag } from "./lib/grow";

keepSourceTag();

export default function App() {
  return <Switch>
    <Route path="/" component={Landing} />
    <Route path="/start" component={Start} />
    <Route path="/open" component={Open} />
    <Route path="/p/:slug" component={PoolPage} />
    <Route path="/make" component={Make} />
    <Route path="/week" component={Week} />
    <Route path="/code" component={Code} />
    <Route path="/how-it-works" component={HowItWorks} />
    <Route path="/ideas" component={Ideas} />
    <Route path="/quitters-day" component={QuittersDay} />
    <Route path="/changelog" component={Changelog} />
    <Route path="/wall" component={Wall} />
    <Route path="/admin" component={Admin} />
    <Route path="/store" component={Store} />
    <Route path="/join/:slug" component={Join} />
    <Route path="/r/:slug" component={Pact} />
    <Route path="/agent" component={Agent} />
    <Route path="/privacy" component={Privacy} />
    <Route path="/terms" component={Terms} />
    <Route path="/:slug" component={PoolPage} />
    <Route component={NotFound} />
  </Switch>;
}
