import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

import { Readability } from "@mozilla/readability";
import { JSDOM } from "jsdom";

import { hasTavilyEnv } from "@/lib/ai/models";
import { extractUrlContent } from "@/lib/search/tavily";

import { MAX_DOCUMENT_BYTES } from "./constants";
import { normalizeSourceUrl } from "./url-utils";

export type ExtractedPage = {
  title: string;
  text: string;
  sourceUrl: string;
};

export type FetchUrlFallback = {
  title?: string;
  snippet?: string;
};

export { normalizeSourceUrl } from "./url-utils";

class FetchBlockedError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`Failed to fetch URL (${status}).`);
    this.name = "FetchBlockedError";
    this.status = status;
  }
}

const blockedHostnames = new Set(["localhost"]);

const browserFetchHeaders = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
  "Cache-Control": "no-cache",
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "none",
  "Sec-Fetch-User": "?1",
  "Upgrade-Insecure-Requests": "1",
};

const isPrivateIpv4 = (address: string) => {
  const parts = address.split(".").map(Number);

  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part))) {
    return false;
  }

  const [first, second] = parts;

  return (
    first === 10 ||
    first === 127 ||
    (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168) ||
    (first === 0 && second === 0)
  );
};

const isPrivateAddress = (address: string) => {
  if (address === "::1" || address.startsWith("fe80:") || address.startsWith("fc") || address.startsWith("fd")) {
    return true;
  }

  const ipVersion = isIP(address);

  return ipVersion === 4 ? isPrivateIpv4(address) : false;
};

export const assertSafeFetchUrl = async (url: string) => {
  const parsed = new URL(url);

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Only http and https URLs are supported.");
  }

  if (
    blockedHostnames.has(parsed.hostname) ||
    parsed.hostname.endsWith(".localhost") ||
    parsed.hostname.endsWith(".local")
  ) {
    throw new Error("This URL cannot be imported.");
  }

  const { address } = await lookup(parsed.hostname);

  if (isPrivateAddress(address)) {
    throw new Error("This URL cannot be imported.");
  }
};

const stripHtml = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const buildPageFromText = ({
  title,
  text,
  sourceUrl,
}: {
  title: string;
  text: string;
  sourceUrl: string;
}): ExtractedPage => {
  const normalizedText = text.trim();

  if (!normalizedText) {
    throw new Error("The URL did not contain any readable text.");
  }

  if (Buffer.byteLength(normalizedText, "utf-8") > MAX_DOCUMENT_BYTES) {
    throw new Error("Extracted content exceeds the 20 MB limit.");
  }

  return {
    title,
    text: normalizedText,
    sourceUrl,
  };
};

const buildPageFromSnippet = (url: string, fallback?: FetchUrlFallback) => {
  const snippet = fallback?.snippet?.trim();

  if (!snippet) {
    throw new FetchBlockedError(403);
  }

  const title = fallback?.title?.trim() || new URL(url).hostname;
  const text = `${title}\nSource: ${url}\n\n${snippet}`;

  return buildPageFromText({
    title,
    text,
    sourceUrl: url,
  });
};

const parseFetchedResponse = async (response: Response, url: string) => {
  const contentType = response.headers.get("content-type") ?? "";
  const normalizedUrl = normalizeSourceUrl(response.url || url);

  if (contentType.includes("text/plain")) {
    const text = (await response.text()).trim();

    return buildPageFromText({
      title: new URL(normalizedUrl).hostname,
      text,
      sourceUrl: normalizedUrl,
    });
  }

  const html = await response.text();
  const dom = new JSDOM(html, { url: normalizedUrl });
  const readable = new Readability(dom.window.document).parse();
  const text = readable?.textContent?.trim() ?? stripHtml(html);
  const title = readable?.title?.trim() || new URL(normalizedUrl).hostname;

  return buildPageFromText({
    title,
    text,
    sourceUrl: normalizedUrl,
  });
};

const directFetchAndExtract = async (url: string) => {
  await assertSafeFetchUrl(url);

  const response = await fetch(url, {
    headers: browserFetchHeaders,
    redirect: "follow",
  });

  if (!response.ok) {
    throw response.status === 401 || response.status === 403 || response.status === 429
      ? new FetchBlockedError(response.status)
      : new Error(`Failed to fetch URL (${response.status}).`);
  }

  return parseFetchedResponse(response, url);
};

const shouldTryFallbackFetch = (error: unknown) =>
  error instanceof FetchBlockedError ||
  (error instanceof Error &&
    /failed to fetch url \((401|403|429)\)/i.test(error.message));

export const fetchAndExtractUrl = async (url: string, fallback?: FetchUrlFallback) => {
  const normalizedUrl = normalizeSourceUrl(url);

  try {
    return await directFetchAndExtract(normalizedUrl);
  } catch (error) {
    if (hasTavilyEnv() && shouldTryFallbackFetch(error)) {
      try {
        const extracted = await extractUrlContent(normalizedUrl);

        return buildPageFromText({
          title: extracted.title,
          text: extracted.text,
          sourceUrl: normalizedUrl,
        });
      } catch {
        /* fall through to snippet fallback */
      }
    }

    if (shouldTryFallbackFetch(error)) {
      try {
        return buildPageFromSnippet(normalizedUrl, fallback);
      } catch {
        throw new Error(
          "This site blocked automated fetching. Try opening the link in your browser and uploading the content manually.",
        );
      }
    }

    throw error instanceof Error ? error : new Error("Failed to import URL.");
  }
};

export const buildImportedFileName = (title: string, sourceUrl: string) => {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

  return slug ? `${slug}.txt` : `${new URL(sourceUrl).hostname}.txt`;
};
