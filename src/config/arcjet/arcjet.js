import arcjet, { shield, detectBot, slidingWindow } from "@arcjet/node";
import logger from "../logger/winston.js";

const key = process.env.ARCJET_KEY;
const isProduction = process.env.NODE_ENV === "production";

if (!key && isProduction) {
  throw new Error("ARCJET_KEY must be configured in production");
}

if (!key) {
  logger.warn("Arcjet is disabled because ARCJET_KEY is not configured");
}

const ruleMode = isProduction ? "LIVE" : "DRY_RUN";
const aj = key ? arcjet({
  key,
  rules: [
    shield({ mode: ruleMode }),
    detectBot({
      mode: ruleMode,
      allow: [
        "CATEGORY:SEARCH_ENGINE",
        "CATEGORY:PREVIEW",
      ],
    }),
    slidingWindow({
      mode: ruleMode,
      interval: '2s',
      max: 5,
    }),
  ],
}) : null;

export default aj;