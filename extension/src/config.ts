import { appRoutes } from "@/config/routes";

/** https://tryclinton.com in the store build, http://localhost:3000 with `npm run ext:dev`. */
export const CLINTON_URL = __CLINTON_URL__;

export const links = {
  login: `${CLINTON_URL}${appRoutes.login}`,
  /** Opened once, right after the extension is added. */
  welcome: `${CLINTON_URL}${appRoutes.login}?from=extension`,
  home: `${CLINTON_URL}${appRoutes.home}`,
  settings: `${CLINTON_URL}${appRoutes.settings}`,
  outbox: `${CLINTON_URL}${appRoutes.outbox}`,
  feedback: `${CLINTON_URL}${appRoutes.feedback}?from=extension`,
  gmail: "https://mail.google.com/",
} as const;
