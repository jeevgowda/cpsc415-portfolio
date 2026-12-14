"""The browser check against the deployed site (spec section 5, the fourth of the four checks).

    SITE_URL=https://jeevan-portfolio-7w1.pages.dev .venv/bin/python -m pytest tests/browser -v -s

One billed question (about $0.0009 on the site's own key). The process that runs this test needs no key:
the point is that the browser never sees one. Adapted from voice/test_browser.py (Week 7).
"""
import os

import pytest
from playwright.sync_api import sync_playwright

URL = os.environ.get("SITE_URL", "").rstrip("/")
pytestmark = pytest.mark.skipif(not URL, reason="SITE_URL not set: the live browser check is skipped")


def test_live_page_answers_and_the_key_never_reaches_the_browser():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        requests = []
        page.on("request", lambda r: requests.append((r.url, r.headers.get("authorization"))))

        page.goto(URL)
        html = page.content()
        assert "sk-or" not in html                                          # check 1: page source
        assert "Jeevan Gowda Kumaraswamy" in html and "Not yet" in html     # the profile rendered on the server

        page.fill("#question", "Has Jeevan shipped anything in Swift?")
        page.click("#ask-button")
        page.wait_for_function("document.querySelector('#chat-log').innerText.length > 80", timeout=60_000)
        page.wait_for_timeout(500)
        log = page.inner_text("#chat-log")
        browser.close()

    print("\n" + log)
    assert "not" in log.lower()                                             # Swift is in "not yet": an honest answer says so
    assert all(auth is None for _, auth in requests)                        # check 2: no Authorization header left the browser
    assert all("openrouter" not in url for url, _ in requests)              # the browser never called the provider
    assert any(url.endswith("/api/ask") for url, _ in requests)             # it called our own route
