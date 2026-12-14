import html
import logging
import re
import xml.etree.ElementTree as ET
from typing import Any
from urllib.parse import quote_plus

import httpx

from app.core.config import get_settings

logger = logging.getLogger("creative_intelligence_studio.web_research")

_TAG_RE = re.compile(r"<[^>]+>")


def _clean_html(raw: str | None) -> str:
    if not raw:
        return ""
    return re.sub(r"\s+", " ", _TAG_RE.sub(" ", html.unescape(raw))).strip()


def search_exa(query: str, num_results: int = 4) -> tuple[list[dict[str, Any]], str]:
    """Search the web via Exa neural search API."""
    settings = get_settings()
    if not settings.exa_api_key:
        return [], "skipped: EXA_API_KEY not configured"

    try:
        with httpx.Client(timeout=25.0) as client:
            resp = client.post(
                "https://api.exa.ai/search",
                headers={
                    "x-api-key": settings.exa_api_key,
                    "Content-Type": "application/json",
                },
                json={
                    "query": query,
                    "numResults": num_results,
                    "type": "auto",
                    "contents": {"text": {"maxCharacters": 1200}},
                },
            )
            resp.raise_for_status()
            data = resp.json()
        results: list[dict[str, Any]] = []
        for item in data.get("results", []):
            url = item.get("url")
            title = (item.get("title") or url or "Exa Research Result").strip()
            text = (item.get("text") or item.get("snippet") or "").strip()
            if not text:
                continue
            results.append(
                {
                    "provider": "exa",
                    "source_type": "article",
                    "title": title[:290],
                    "source_url": url,
                    "raw_content": text,
                    "metadata_json": {
                        "provider": "exa",
                        "score": item.get("score"),
                        "published_date": item.get("publishedDate"),
                    },
                }
            )
        return results, f"ok ({len(results)} results)"
    except Exception as exc:
        logger.warning("Exa search failed: %s", exc)
        return [], f"error: {exc}"


def search_tavily(query: str, max_results: int = 4) -> tuple[list[dict[str, Any]], str]:
    """Search the web via Tavily API."""
    settings = get_settings()
    if not settings.tavily_api_key:
        return [], "skipped: TAVILY_API_KEY not configured"

    try:
        with httpx.Client(timeout=25.0) as client:
            resp = client.post(
                "https://api.tavily.com/search",
                headers={"Content-Type": "application/json"},
                json={
                    "api_key": settings.tavily_api_key,
                    "query": query,
                    "search_depth": "advanced",
                    "max_results": max_results,
                    "include_answer": True,
                },
            )
            resp.raise_for_status()
            data = resp.json()

        results: list[dict[str, Any]] = []
        if data.get("answer"):
            results.append(
                {
                    "provider": "tavily",
                    "source_type": "note",
                    "title": f"Tavily Synthesis: {query[:220]}",
                    "source_url": None,
                    "raw_content": str(data["answer"]).strip(),
                    "metadata_json": {"provider": "tavily", "kind": "answer_summary"},
                }
            )
        for item in data.get("results", []):
            url = item.get("url")
            title = (item.get("title") or url or "Tavily Research Result").strip()
            content = (item.get("content") or "").strip()
            if not content:
                continue
            results.append(
                {
                    "provider": "tavily",
                    "source_type": "article",
                    "title": title[:290],
                    "source_url": url,
                    "raw_content": content,
                    "metadata_json": {"provider": "tavily", "score": item.get("score")},
                }
            )
        return results, f"ok ({len(results)} results)"
    except Exception as exc:
        logger.warning("Tavily search failed: %s", exc)
        return [], f"error: {exc}"


def search_google(query: str, num_results: int = 4) -> tuple[list[dict[str, Any]], str]:
    """Search Google via Custom Search JSON API when configured, else Google News RSS."""
    settings = get_settings()
    if settings.google_api_key and settings.google_cse_id:
        try:
            with httpx.Client(timeout=20.0) as client:
                resp = client.get(
                    "https://www.googleapis.com/customsearch/v1",
                    params={
                        "key": settings.google_api_key,
                        "cx": settings.google_cse_id,
                        "q": query,
                        "num": min(max(num_results, 1), 10),
                    },
                )
                resp.raise_for_status()
                data = resp.json()
            results = [
                {
                    "provider": "google",
                    "source_type": "article",
                    "title": (item.get("title") or "Google Search Result")[:290],
                    "source_url": item.get("link"),
                    "raw_content": (item.get("snippet") or "").strip(),
                    "metadata_json": {"provider": "google_cse"},
                }
                for item in data.get("items", [])
                if item.get("snippet")
            ]
            return results, f"ok ({len(results)} results via Google CSE)"
        except Exception as exc:
            logger.warning("Google CSE search failed, falling back to Google News RSS: %s", exc)

    # Google News RSS fallback (no extra key required, returns real Google-indexed results)
    rss_url = f"https://news.google.com/rss/search?q={quote_plus(query)}&hl=en-US&gl=US&ceid=US:en"
    try:
        with httpx.Client(timeout=20.0, follow_redirects=True) as client:
            resp = client.get(rss_url, headers={"User-Agent": "Mozilla/5.0"})
            resp.raise_for_status()
            root = ET.fromstring(resp.text)

        results: list[dict[str, Any]] = []
        for item in root.findall("./channel/item")[:num_results]:
            title = (item.findtext("title") or "Google Result").strip()
            link = (item.findtext("link") or "").strip() or None
            desc = _clean_html(item.findtext("description"))
            pub_date = (item.findtext("pubDate") or "").strip()
            results.append(
                {
                    "provider": "google",
                    "source_type": "article",
                    "title": title[:290],
                    "source_url": link,
                    "raw_content": desc or title,
                    "metadata_json": {"provider": "google_news_rss", "pub_date": pub_date},
                }
            )
        return results, f"ok ({len(results)} results via Google News)"
    except Exception as exc:
        logger.warning("Google RSS search failed: %s", exc)
        return [], f"error: {exc}"


def run_multi_provider_research(
    query: str,
    providers: list[str] | None = None,
    max_results_per_provider: int = 4,
) -> tuple[list[dict[str, Any]], dict[str, str]]:
    """Run Exa, Tavily, and Google research and return normalized source payloads + status."""
    active_providers = providers or ["exa", "tavily", "google"]
    all_results: list[dict[str, Any]] = []
    status_map: dict[str, str] = {}

    dispatch = {
        "exa": search_exa,
        "tavily": search_tavily,
        "google": search_google,
    }

    for provider in active_providers:
        fn = dispatch.get(provider.lower())
        if fn is None:
            status_map[provider] = "skipped: unknown provider"
            continue
        items, status_msg = fn(query, max_results_per_provider)
        status_map[provider] = status_msg
        all_results.extend(items)

    return all_results, status_map
