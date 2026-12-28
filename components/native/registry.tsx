import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import ContactPage from "./ContactPage";
import CookiesPage from "./CookiesPage";
import HirevuePracticePage from "./HirevuePracticePage";
import MockVideoInterviewPage from "./MockVideoInterviewPage";
import BehavioralInterviewQuestionsStarPage from "./BehavioralInterviewQuestionsStarPage";
import OneWayVideoInterviewPage from "./OneWayVideoInterviewPage";
import VideoInterviewPreparationPage from "./VideoInterviewPreparationPage";
import PricingPage from "./PricingPage";
import PrivacyPage from "./PrivacyPage";
import RefundPage from "./RefundPage";
import TermsPage from "./TermsPage";
import AboutPage from "./AboutPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/behavioral-interview-questions-star/": BehavioralInterviewQuestionsStarPage,
  "/about/": AboutPage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/hirevue-practice/": HirevuePracticePage,
  "/mock-video-interview/": MockVideoInterviewPage,
  "/one-way-video-interview/": OneWayVideoInterviewPage,
  "/video-interview-preparation/": VideoInterviewPreparationPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund/": RefundPage,
  "/terms/": TermsPage,
};

