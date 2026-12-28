#!/usr/bin/env python3
"""
Builds davidcharles.info.

GitHub runs this every evening, and whenever home-intro.html, a post, or
anything in scripts/ or assets/ changes (see .github/workflows/build-site.yml).

What it does:
  1. Checks Substack for new newsletter issues  -> newsletter-archive/posts.json
  2. Rebuilds the homepage, the newsletter archive and the blog archive
  3. Re-wraps every old blog post and page in the site design. Each post keeps
     its own words between <!--content:start--> and <!--content:end-->; you can
     edit those on GitHub and the page is rebuilt around them.
  4. Rebuilds the category, tag and year pages, Random story, the 404 page and
     sitemap.xml

The list of blog posts and pages (titles, dates, categories, tags) lives in
blog-archive/index.json. The look of every page comes from assets/site.css.
"""

import html
import json
import os
import random
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from urllib.parse import quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)

SITE = "https://davidcharles.info"
SUBSTACK = "https://davidcharles.substack.com"
GOATCOUNTER = "davidcharles"    # GoatCounter site code (davidcharles.goatcounter.com). Set to "" to switch stats off.
CSS_VERSION = "50"               # Bump when assets/site.css or site.js changes, so browsers fetch the new one.

NEWSLETTER_DATA = "newsletter-archive/posts.json"
BLOG_DATA = "blog-archive/index.json"
INTRO = "home-intro.html"

MONTHS = ["January", "February", "March", "April", "May", "June", "July",
          "August", "September", "October", "November", "December"]
HOME_HERO = "/wp-content/uploads/2018/02/Lake-in-Cairngorms.jpg"     # the big photo at the top of the homepage
HOME_DOORS = [                                                         # homepage tiles: address, label, photo
    ("/start-here/", "Start here", "/wp-content/uploads/2018/02/Me-in-Cairngorms.jpg"),     # first row: reading
    ("/newsletter-archive/", "Archive", "/wp-content/uploads/2016/01/IMG_1379.jpg"),
    ("/series/", "Series", "/wp-content/uploads/2012/03/Country-road-Tunisia-768x576.jpg"),
    ("/map/", "Adventure map", "/wp-content/uploads/2013/12/Cycling-Around-Britain-122.jpg"),  # second row: perks
    ("/rides/", "Rides", "/wp-content/uploads/2013/08/Cycling-Around-Britain-118.jpg"),
    ("/trees/", "Tree map", "/assets/trees-tile.jpg"),
]
HOME_ISSUES = 10                                                      # newsletter issues listed on the homepage
PERKS = {"/map/", "/trees/", "/rides/"}                                # tiles behind the subscriber password
# The tag on subscriber perks: a closed padlock until this browser has the password (assets/lock.js), then open
PERK_TAG = ('<span class="perk-tag"><span class="when-locked">Subscriber perk</span>'
            '<span class="when-unlocked">Unlocked: you’re awesome</span></span>')
QUICK_PICK = ('<p class="quick-pick">Got <a href="/random-story/?m=2">2 minutes</a>, <a href="/random-story/?m=5">5</a>, '
              '<a href="/random-story/?m=10">10</a> or <a href="/random-story/?m=20">20</a>? '
              '<a href="/random-story/">Pick me a story</a></p>\n')
TILE_COLOURS = ["#2f6b4f", "#4a7a8c", "#8a6d3b", "#5b6e3a", "#7a4e5c", "#3f5a7a", "#9a5b34", "#4f6f63"]
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml,application/json;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-GB,en;q=0.9",
}

changed_files = []


# ---------------------------------------------------------------- helpers

def esc(s):
    return html.escape(s or "", quote=True)


def clean(text, limit=220):
    text = re.sub(r"<[^>]+>", " ", text or "")
    text = html.unescape(re.sub(r"\s+", " ", text)).strip()
    if len(text) > limit:
        text = text[:limit].rsplit(" ", 1)[0].rstrip(",.;:-") + "…"
    return text


def nice(d):
    try:
        y, m, day = d[:10].split("-")
        return f"{int(day)} {MONTHS[int(m) - 1]} {y}"
    except Exception:
        return d or ""


def file_for(url_path):
    return os.path.join(url_path.strip("/"), "index.html") if url_path.strip("/") else "index.html"


def read(path):
    return open(path, encoding="utf-8", errors="ignore").read() if os.path.exists(path) else None


def write_if_changed(path, text):
    if read(path) != text:
        os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
        changed_files.append(path)


def slugify(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


# ---------------------------------------------------------------- page template

FEATHER_PAGES = ("/", "/start-here/", "/meet-the-forest/")   # the three feathers show in the footer of these pages only
NAV = [("/start-here/", "Start here"), ("/newsletter-archive/", "Archive"), ("/books/", "Books"), ("/meet-the-forest/", "Walks"), ("/subscribers/", "Subscribers"), ("/search/", "Search")]
# Pages that light up a menu item other than their own: both archives sit under "Archive"
NAV_SAME = {"/blog-archive/": "/newsletter-archive/"}


def archive_tabs(here):
    """The switch between the two archives (newsletter and old blog), at the top of each."""
    return ('<nav class="archive-tabs" aria-label="Archive">' + "".join(
        f'<a href="{u}"{" aria-current=" + chr(34) + "page" + chr(34) if u == here else ""}>{t}</a>'
        for u, t in (("/newsletter-archive/", "Newsletter"), ("/blog-archive/", "Old blog"))) + '</nav>\n')


# Search Console: paste the content="..." code Google gives for the HTML-tag method here.
GOOGLE_VERIFICATION = ""
BING_VERIFICATION = ""
PERSON = {"@type": "Person", "name": "David Charles", "url": SITE + "/",
          "sameAs": [SUBSTACK, "https://twitter.com/dcisbusy"]}


def page(title, description, path, body, current=None, image=None, kind="website", noindex=False,
         published=None, schema=None):
    if current is None and path:          # a page under a menu item (e.g. /books/ and each book) lights it up
        current = next((u for u, _ in NAV if path.startswith(u)), None)
    nav = "".join(
        f'<a href="{u}"{" aria-current=" + chr(34) + "page" + chr(34) if u == current else ""}>{esc(t)}</a>'
        for u, t in NAV)
    if current in NAV_SAME:
        nav = nav.replace(f'href="{NAV_SAME[current]}"', f'href="{NAV_SAME[current]}" aria-current="page"', 1)
    head = [
        '<!DOCTYPE html>',
        '<html lang="en-GB">',
        '<head>',
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        f'<title>{esc(title)}</title>',
        f'<meta name="description" content="{esc(description)}">',
        f'<link rel="canonical" href="{SITE}{esc(path)}">',
        f'<link rel="stylesheet" href="/assets/site.css?v={CSS_VERSION}">',
        "<script>try{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t;}catch(e){}</script>",
        f'<link rel="alternate" type="application/rss+xml" title="David Charles" href="{SITE}/feed.xml">',
        f'<meta property="og:type" content="{kind}">',
        f'<meta property="og:title" content="{esc(title)}">',
        f'<meta property="og:description" content="{esc(description)}">',
        f'<meta property="og:url" content="{SITE}{esc(path)}">',
        '<meta property="og:site_name" content="David Charles">',
    ]
    card = "cards/" + (path.strip("/").replace("/", "--") or "home") + ".jpg"
    if os.path.exists(card):
        # a share card made by scripts/make_cards.py: photo plus title, 1200 x 630
        head += [f'<meta property="og:image" content="{SITE}/{card}">',
                 '<meta property="og:image:width" content="1200">',
                 '<meta property="og:image:height" content="630">',
                 f'<meta property="og:image:alt" content="{esc(title)}">',
                 '<meta name="twitter:card" content="summary_large_image">',
                 f'<meta name="twitter:image" content="{SITE}/{card}">']
    elif image:
        img = image if image.startswith("http") else SITE + image
        head += [f'<meta property="og:image" content="{esc(img)}">',
                 '<meta name="twitter:card" content="summary_large_image">']
    if noindex:
        head.append('<meta name="robots" content="noindex">')
    if GOOGLE_VERIFICATION and path == "/":
        head.append(f'<meta name="google-site-verification" content="{esc(GOOGLE_VERIFICATION)}">')
    if BING_VERIFICATION and path == "/":
        head.append(f'<meta name="msvalidate.01" content="{esc(BING_VERIFICATION)}">')
    # Structured data (schema.org) so search engines understand what each page is
    card_url = f"{SITE}/{card}" if os.path.exists(card) else (
        (image if image.startswith("http") else SITE + image) if image else None)
    if schema is None and kind == "article":
        schema = {"@context": "https://schema.org", "@type": "BlogPosting",
                  "headline": re.sub(r" \| David Charles$", "", title)[:110], "description": description,
                  "url": SITE + path, "mainEntityOfPage": SITE + path, "author": PERSON, "publisher": PERSON,
                  "inLanguage": "en-GB"}
        if published:
            schema["datePublished"] = published
        if card_url:
            schema["image"] = card_url
    elif schema is None and path == "/":
        schema = {"@context": "https://schema.org", "@graph": [
            {"@type": "WebSite", "name": "David Charles", "url": SITE + "/", "inLanguage": "en-GB",
             "author": PERSON,
             "potentialAction": {"@type": "SearchAction", "target": SITE + "/search/?q={search_term_string}",
                                 "query-input": "required name=search_term_string"}},
            dict(PERSON, description=description)]}
    if schema and not noindex:
        js = json.dumps(schema, ensure_ascii=False).replace("</", "<\\/")
        head.append(f'<script type="application/ld+json">{js}</script>')
    if GOATCOUNTER:
        # Visitor stats, except in a browser where the site editor is switched on: that keeps David's own
        # visits out of the stats and keeps any outside script away from the editor's GitHub key.
        head.append("<script>try{if(!localStorage.getItem('dc-edit-token')){var g=document.createElement('script');"
                    f"g.async=true;g.src='//gc.zgo.at/count.js';g.dataset.goatcounter='https://{GOATCOUNTER}.goatcounter.com/count';"
                    "document.head.appendChild(g);}}catch(e){}</script>")
    contact, contact_attrs = page_text(
        "footer-contact", f'To get in touch, message me through <a href="{SUBSTACK}">my newsletter on Substack</a>.')
    # Three feathers, each linking to its newsletter story: day, dusk, night
    birds = "".join(
        f'<li><a href="{SUBSTACK}/p/{slug}" title="{bird}" aria-label="{bird}: read {story}">'
        f'<span class="feather {css}" aria-hidden="true"></span></a></li>'
        for css, bird, slug, story in (
            ("eagle", "Golden eagle", "iolair-nan-speur-eagle-of-the-skies", "Iolair Nan Speur"),
            ("nightjar", "Nightjar", "unbelievably-lucky", "Unbelievably Lucky"),
            ("tawny-owl", "Tawny owl", "twit-twoo", "Twit-Twoo")))
    birds_line, birds_attrs = page_text(
        "footer-feathers", "Choose a feather for the story.")
    birds_head, birds_head_attrs = page_text("footer-feathers-heading", "One named me, one watched me, one answered me", rich=False)
    feathers = (f'<h2 class="foot-birds-heading"{birds_head_attrs}>{birds_head}</h2>'
                f'<ul class="foot-birds">{birds}</ul><p class="foot-birds-line"{birds_attrs}>{birds_line}</p>'
                '<div class="foot-break" aria-hidden="true">~</div>') if path in FEATHER_PAGES else ""
    footer = (f'<footer class="site-foot">{feathers}<p{contact_attrs}>{contact}</p>'
              '<p class="foot-links"><a href="/start-here/">Start here</a><a href="/newsletter-archive/">Archive</a>'
              '<a href="/books/">Books</a><a href="/meet-the-forest/">Walks</a><a href="/search/">Search</a>'
              f'<a href="{sub_url("footer")}">Subscribe</a><a href="/feed.xml">RSS feed</a></p>'
              '<p class="muted">&copy; David Charles</p></footer>\n')
    return ("\n".join(head) + "\n</head>\n<body>\n<a class=\"skip-link\" href=\"#content\">Skip to content</a>\n<main>\n"
            f'<nav class="top"><a class="name" href="/">David Charles</a>{nav}'
            '<button class="theme-toggle" type="button">Dark</button></nav>\n<span id="content" tabindex="-1"></span>\n'
            f"{body}\n</main>\n{footer}<script src=\"/assets/site.js?v={CSS_VERSION}\" defer></script>\n</body>\n</html>\n")


# Old pages folded into newer ones: the old address forwards to the new place
MOVED = {"/work-with-me/": SUBSTACK, "/writing-services/": SUBSTACK,   # Nov 2026: contact is through Substack
         "/contact-david/": SUBSTACK,                                           # old contact page (Dec 2026)
         "/comedy-courses/": "/category/creative-writing/foiled-comedy-writing/",   # old Chalk + Charms course page
         "/shop/": "/books/#other-books", "/timeline/": "/twenty-years/", "/numbers/": "/twenty-years/#numbers"}


def redirect_page(to):
    return ('<!DOCTYPE html>\n<html lang="en-GB"><head><meta charset="utf-8"><title>Moved</title>'
            f'<link rel="canonical" href="{SITE if to.startswith("/") else ""}{esc(to)}">'
            f'<meta http-equiv="refresh" content="0; url={esc(to)}"></head>'
            f'<body><p><a href="{esc(to)}">This page has moved here.</a></p></body></html>\n')


def sub_url(campaign):
    """The Substack sign-up address, tagged so Substack's stats show which button on the site brought someone."""
    return f"{SUBSTACK}/subscribe?utm_source=davidcharles.info&amp;utm_medium=website&amp;utm_campaign={campaign}"


SUBSCRIBE = f'<a class="button primary" href="{sub_url("home-top")}">Subscribe on Substack</a>'
SUBSCRIBE_ARCHIVE = f'<a class="button primary" href="{sub_url("archive-top")}">Subscribe on Substack</a>'
# The sign-up box at the end of posts. "Subscribe free" opens Substack's own sign-up form in place (site.js);
# nothing loads from Substack until someone taps it. The latest issue is filled in from /assets/latest.json.
class _Inline(__import__("html.parser").parser.HTMLParser):
    """Keeps <a href>, <strong>/<b> and <em>/<i> from a line of site text; everything else is escaped."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out, self.open = [], []

    def handle_starttag(self, tag, attrs):
        href = dict(attrs).get("href") or ""
        if tag == "a" and re.match(r"(https?:|mailto:|/|#)", href):
            self.out.append(f'<a href="{html.escape(href)}">')
        elif tag in ("strong", "b", "em", "i"):
            self.out.append(f"<{'strong' if tag in ('strong', 'b') else 'em'}>")
        else:
            return
        self.open.append(tag)

    def handle_endtag(self, tag):
        if tag in self.open:
            self.open.remove(tag)
            self.out.append({"a": "</a>", "strong": "</strong>", "b": "</strong>"}.get(tag, "</em>"))

    def handle_data(self, data):
        self.out.append(html.escape(data, quote=False))


def inline_html(text):
    p = _Inline()
    p.feed(text)
    p.close()
    return "".join(p.out) + "".join("</a>" if t == "a" else "</strong>" if t in ("strong", "b") else "</em>"
                                    for t in reversed(p.open))


def page_text(key, default, rich=True):
    """A line of site text from data/page-text.json, with the attributes that let the site editor change it.
    rich: the line may hold links, bold and italic (not for lines that sit inside a link or button)."""
    try:
        t = json.load(open("data/page-text.json", encoding="utf-8")).get(key)
    except OSError:
        t = None
    t = t if t is not None else default
    attrs = (f' data-edit-json="data/page-text.json" data-edit-key="{html.escape(json.dumps([key]))}"'
             + (" data-edit-rich" if rich else ""))
    return (inline_html(t) if rich else html.escape(t, quote=False)), attrs


_SH, _SHA = page_text("subscribe-heading", "Enjoyed this? There are more stories in the newsletter.")
_ST, _STA = page_text("subscribe-text", "I write a free newsletter about adventure, nature and how to be human. "
                                        "Join the readers who get it in their inbox.")
TIP_URL = "https://www.paypal.me/dcisbusy"    # PayPal tip link, shown at the end of posts, long pages and ebook pages
_TT, _TTA = page_text("tip-text", "If a story really made your day, you can leave me a tip.")
_TB, _TBA = page_text("tip-button", "Tip on PayPal", rich=False)
TIP_LINE = (f'<p class="tip"><span{_TTA}>{_TT}</span> <a class="tip-link" href="{TIP_URL}" rel="noopener" '
            f'data-goatcounter-click="tip-paypal"><span{_TBA}>{_TB}</span> &rarr;</a></p>')
_BP, _BPA = page_text("books-plug", "Or take a story with you: free ebooks and paperbacks.", rich=False)
_SP, _SPA = page_text("subscribers-plug", "Already a subscriber? Unlock the ebooks and maps.", rich=False)
def share_panel(fold=False):
    """'Share this with someone' (Dec 2026): a ready-made message the reader edits, a choice of where to meet that
    fills it in, then Send (the phone's own share menu), WhatsApp, Email or Copy, with a link to this page.
    Words in data/page-text.json: share-heading (editable on the page), share-message ({place} marks where the
    place goes) and share-places (separated by |). fold: just a button that opens the panel, for the end of posts
    (its heading is then edited on a series page or Meet The Forest). assets/site.js does the rest; each send counts in GoatCounter."""
    heading, attrs = page_text("share-heading", "Share this with someone", rich=False)
    msg = html.unescape(page_text("share-message", "Hey – reading this made me think of you. "
                                                   "Fancy catching up {place}?", rich=False)[0])
    places = [p.strip() for p in html.unescape(page_text(
        "share-places", "in the park|in the woods|on the beach", rich=False)[0]).split("|") if p.strip()]
    first = places[0] if places else ""
    chips = "".join(f'<button type="button" class="share-place" aria-pressed="{"true" if i == 0 else "false"}">'
                    f'{html.escape(p)}</button>' for i, p in enumerate(places))
    top = (f'<details><summary class="button secondary" data-goatcounter-click="share-open">{heading}</summary>'
           if fold else f'<h2{attrs}>{heading}</h2>')
    return (f'<section class="share-panel{" share-fold" if fold else ""}" data-share-places="{html.escape(json.dumps(places))}">'
            + top
            + (f'<div class="share-places" role="group" aria-label="Where?">{chips}</div>' if "{place}" in msg and places else "")
            + '<label class="share-label" for="share-text">Your message (edit it before you send)</label>'
            f'<textarea id="share-text" class="share-text" rows="3">{html.escape(msg.replace("{place}", first))}</textarea>'
            '<p class="share-note">A link to this page goes with it.</p>'
            '<div class="share-buttons">'
            '<button type="button" class="button primary share-native" data-goatcounter-click="share-send" hidden>Send&hellip;</button>'
            '<a class="button secondary share-wa" href="https://wa.me/" target="_blank" rel="noopener" data-goatcounter-click="share-whatsapp">WhatsApp</a>'
            '<a class="button secondary share-mail" href="mailto:" data-goatcounter-click="share-email">Email</a>'
            '<button type="button" class="button secondary share-copy" data-goatcounter-click="share-copy">Copy</button>'
            '</div>' + ("</details>" if fold else "") + '</section>')


SUBSCRIBE_BOX = (
    f'<aside class="newsletter-box subscribe-box"><h2{_SHA}>{_SH}</h2>'
    f'<p{_STA}>{_ST}</p>'
    '<p class="latest" hidden>Latest issue: <a href="/newsletter-archive/"></a></p>'
    f'<div class="buttons"><a class="button primary subscribe-open" href="{sub_url("post-end")}">Subscribe free</a>'
    '<a class="button secondary" href="/newsletter-archive/">Read past issues</a></div>'
    '<div class="subscribe-embed"></div>'
    f'<p class="books-plug"><a href="/books/"><span{_BPA}>{_BP}</span> &rarr;</a></p>'
    f'<p class="books-plug subscribers-plug"><a href="/subscribers/"><span{_SPA}>{_SP}</span> &rarr;</a></p>'
    + TIP_LINE +
    '</aside>')      # the homepage's box
_PT, _PTA = page_text("subscribe-post-text", "I write a free newsletter about adventure, nature and how to be human.")
POST_SUBSCRIBE_BOX = (      # the end of posts and long pages: one heading, one sentence, one button
    f'<aside class="newsletter-box subscribe-box post-subscribe"><h2{_SHA}>{_SH}</h2><p{_PTA}>{_PT}</p>'
    f'<div class="buttons"><a class="button primary subscribe-open" href="{sub_url("post-end")}">Subscribe free</a></div>'
    '<div class="subscribe-embed"></div></aside>')


# ---------------------------------------------------------------- 1. newsletter

def get(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def from_api():
    posts, offset = [], 0
    while offset < 5000:
        batch = json.loads(get(f"{SUBSTACK}/api/v1/archive?sort=new&offset={offset}&limit=50"))
        if not isinstance(batch, list) or not batch:
            break
        for p in batch:
            if p.get("type") not in (None, "newsletter", "podcast"):
                continue
            title = (p.get("title") or "").strip()
            if title:
                posts.append({
                    "url": p.get("canonical_url") or f"{SUBSTACK}/p/{p.get('slug')}",
                    "title": title,
                    "date": (p.get("post_date") or "")[:10],
                    "excerpt": clean(p.get("subtitle") or p.get("description") or ""),
                    "image": p.get("cover_image") or "",
                    "paid": p.get("audience") == "only_paid",
                })
        if len(batch) < 50:
            break
        offset += 50
    return posts


def from_rss():
    root = ET.fromstring(get(f"{SUBSTACK}/feed"))
    posts = []
    for it in root.iter("item"):
        title, link = (it.findtext("title") or "").strip(), (it.findtext("link") or "").strip()
        if not title or not link:
            continue
        try:
            date = parsedate_to_datetime(it.findtext("pubDate")).date().isoformat()
        except Exception:
            date = ""
        enc = it.find("enclosure")
        img = enc.get("url", "") if enc is not None and (enc.get("type") or "").startswith("image") else ""
        posts.append({"url": link, "title": title, "date": date,
                      "excerpt": clean(it.findtext("description")), "image": img, "paid": False})
    return posts


def from_relay():
    # Substack blocks requests from GitHub's servers, so a free feed-reading
    # service fetches the RSS for us. It only carries the latest ~10 issues.
    data = json.loads(get("https://api.rss2json.com/v1/api.json?rss_url=" + quote(f"{SUBSTACK}/feed", safe="")))
    if data.get("status") != "ok":
        raise RuntimeError(data.get("message") or "relay error")
    posts = []
    for it in data.get("items", []):
        title, link = (it.get("title") or "").strip(), (it.get("link") or "").strip()
        if not title or not link:
            continue
        enc = it.get("enclosure") or {}
        img = it.get("thumbnail") or (enc.get("link", "") if str(enc.get("type", "")).startswith("image") else "")
        posts.append({"url": link, "title": title, "date": (it.get("pubDate") or "")[:10],
                      "excerpt": clean(it.get("description")), "image": img, "paid": False})
    return posts


def update_newsletter(offline=False):
    key = lambda u: u.split("?")[0].split("#")[0].rstrip("/").lower()
    known = {}
    if os.path.exists(NEWSLETTER_DATA):
        for p in json.load(open(NEWSLETTER_DATA, encoding="utf-8")):
            known[key(p["url"])] = p
    fetched, errors = [], []
    if not offline:
        for source in (from_api, from_rss, from_relay):
            if source is from_relay and fetched:
                break
            try:
                got = source()
                print(f"{source.__name__}: {len(got)} issues")
                fetched += got
            except Exception as e:
                errors.append(f"{source.__name__}: {e}")
    if not fetched and not known:
        sys.exit("Could not read Substack: " + "; ".join(errors))
    for e in errors:
        print("Note:", e)
    # Only trust issues that really point at the Substack, with https images. This stops a
    # compromised feed relay from adding fake issues or javascript: links to the site.
    ok_url = lambda u: isinstance(u, str) and u.startswith(SUBSTACK + "/p/") and not re.search(r'[\s"<>]', u)
    ok_img = lambda u: isinstance(u, str) and u.startswith("https://") and not re.search(r'[\s"<>]', u)
    fetched = [dict(p, image=p.get("image") if ok_img(p.get("image")) else "", title=p["title"][:300],
                    excerpt=(p.get("excerpt") or "")[:1000], date=p.get("date", "")[:10])
               for p in fetched if ok_url(p.get("url"))]
    for p in fetched:
        merged = dict(known.get(key(p["url"]), {}))
        merged.update({k: v for k, v in p.items() if v or (k == "paid" and "paid" not in merged)})
        known[key(p["url"])] = merged
    issues = sorted(known.values(), key=lambda p: (p.get("date", ""), p["title"]), reverse=True)
    try:                                   # duplicates David chose to hide (data/hidden-issues.json)
        hidden = {key(u) for u in json.load(open("data/hidden-issues.json", encoding="utf-8"))["hidden"]}
    except (OSError, ValueError, KeyError):
        hidden = set()
    write_if_changed(NEWSLETTER_DATA, json.dumps(issues, ensure_ascii=False, indent=1))
    issues = [p for p in issues if key(p["url"]) not in hidden]
    print(f"{len(issues)} newsletter issues ({len(hidden)} hidden)")
    return issues


def issue_list(items, minutes=None):
    minutes = minutes or {}
    parts, year = [], None
    for p in items:
        y = (p.get("date") or "")[:4] or "Undated"
        if y != year:
            if year is not None:
                parts.append("</ol>")
            parts.append(f'<h2>{esc(y)}</h2>\n<ol class="issues">')
            year = y
        if p.get("image"):
            img = f'<img src="{esc(p["image"])}" alt="" loading="lazy" decoding="async" width="120" height="80">'
        else:
            colour = TILE_COLOURS[sum(map(ord, p["title"])) % len(TILE_COLOURS)]
            d = p.get("date") or ""
            day = str(int(d[8:10])) if len(d) >= 10 else ""
            mon = MONTHS[int(d[5:7]) - 1][:3] if len(d) >= 7 else ""
            img = (f'<span class="tile" style="background:{colour}" aria-hidden="true">'
                   f'<b>{esc(day)}</b><small>{esc(mon)}</small></span>')
        paid = ' <span class="paid">Paid</span>' if p.get("paid") else ""
        excerpt = f'<p>{esc(p["excerpt"])}</p>' if p.get("excerpt") else ""
        parts.append(
            f'<li><a href="{esc(p["url"])}">{img}<div>'
            f'<time datetime="{esc(p.get("date"))}">{esc(nice(p.get("date", "")))}'
            f'{" &middot; " + str(minutes[p["url"]]) + " min read" if p["url"] in minutes else ""}</time>'
            f'<h3>{esc(p["title"])}{paid}</h3>{excerpt}</div></a></li>')
    if year is not None:
        parts.append("</ol>")
    return "\n".join(parts)


# ---------------------------------------------------------------- 2. blog posts and pages

def post_rows(items):
    return '<ul class="posts">' + "".join(
        f'<li><time datetime="{esc(p["date"])}">{esc(nice(p["date"]))}</time>'
        f'<a href="{esc(p["url"])}">{esc(p["title"])}</a></li>' for p in items) + "</ul>"


def chips(items):
    return '<ul class="chips">' + "".join(
        f'<li><a href="{esc(u)}">{esc(n)} <span>{c}</span></a></li>' for u, n, c in items) + "</ul>"


CONTENT_RE = re.compile(r"<!--content:start-->(.*?)<!--content:end-->", re.S)

# Dead outside links found by scripts/linkcheck.py, with Internet Archive copies
try:
    DEAD = {u: v["archive"] for u, v in json.load(open("data/dead-links.json", encoding="utf-8")).items()
            if v.get("archive")}
except (OSError, ValueError):
    DEAD = {}


# Image descriptions (alt text) for photos that had none, from data/alt-text.json: {image src: description}
try:
    ALT_TEXT = json.load(open("data/alt-text.json", encoding="utf-8"))
except (OSError, ValueError):
    ALT_TEXT = {}


def add_alt_text(content):
    """Give images with a missing or filename-style alt their description from data/alt-text.json."""
    if not ALT_TEXT:
        return content

    def fix(m):
        tag = m.group(0)
        src = re.search(r'\ssrc="([^"]+)"', tag)
        if not src or src.group(1) not in ALT_TEXT:
            return tag
        alt = re.search(r'\salt="([^"]*)"', tag)
        stem = os.path.splitext(os.path.basename(src.group(1)))[0].lower()
        current = alt.group(1).strip() if alt else ""
        if current and not (re.sub(r"[\W_]+", "", current.lower()) in re.sub(r"[\W_]+", "", stem)
                            or current.lower() in ("image", "photo", "picture")):
            return tag                        # already has a real description
        new = f' alt="{esc(ALT_TEXT[src.group(1)])}"'
        return tag.replace(alt.group(0), new, 1) if alt else tag.replace("<img", "<img" + new, 1)
    return re.sub(r"<img\b[^>]*>", fix, content)


# Old WordPress addresses (e.g. /2017/09/wim-hof/) by the post's last address part: {slug: new address}.
# Filled in by set_slugs() before the posts are built; also written to /assets/slugs.json for the 404 page.
SLUGS = {}


def set_slugs(entries):
    for e in sorted(entries, key=lambda e: e["type"] != "post"):       # posts win over pages
        slug = e["url"].rstrip("/").rsplit("/", 1)[-1]
        if slug:
            SLUGS.setdefault(slug, e["url"])
    # then categories (old addresses like /category/stoicism/ moved under their parent) and tags
    for e in entries:
        for c in e.get("cats", []):
            SLUGS.setdefault(c["url"].rstrip("/").rsplit("/", 1)[-1], c["url"])
    for d in sorted(__import__("glob").glob("tag/*/index.html")):
        SLUGS.setdefault(d.split("/")[1], "/" + os.path.dirname(d) + "/")
    add_old_aliases()


# Old addresses whose post was renamed, set by hand: {old slug: new address}
OLD_ADDRESSES = {"victor-frankl": "/series/viktor-frankl-book-cult/",       # "catch up on the past days"
                 "categories-the-motherlode": "/blog-archive/"}


def add_old_aliases():
    """Old newsletter links whose post was renamed since (e.g. 'victor' became 'viktor', a typo fixed): match each
    one still missing to the closest slug with the same numbers in it, so the 404 page and old_links() can forward it."""
    import difflib
    for k, v in OLD_ADDRESSES.items():
        SLUGS[k] = v
    folders = sorted(__import__("glob").glob("substackpostsexport*/"))
    if not folders:
        return
    missing = set()
    for f in __import__("glob").glob(folders[-1] + "*.html"):
        for m in re.findall(r'href="https?://(?:www\.)?davidcharles\.info(/[^"#?]*)', read(f) or ""):
            slug = m.rstrip("/").rsplit("/", 1)[-1].lower()
            if slug and slug not in SLUGS and not os.path.splitext(slug)[1] and not os.path.exists(m.strip("/") + "/index.html"):
                missing.add(slug)
    keys = list(SLUGS)
    for slug in sorted(missing):
        want = slug.replace("victor", "viktor")
        if want in SLUGS:
            SLUGS[slug] = SLUGS[want]
            continue
        digits = re.findall(r"\d+", slug)
        for k in difflib.get_close_matches(want, keys, n=3, cutoff=0.85):
            if re.findall(r"\d+", k) == digits:
                SLUGS[slug] = SLUGS[k]
                break


def old_links(content):
    """Point links to old addresses on this site that no longer exist (mostly the old /year/month/slug/ ones)
    at the post with the same slug."""
    def fix(m):
        url, frag = m.group(2), m.group(3) or ""
        path = re.sub(r"^https?://(?:www\.)?davidcharles\.info", "", url) or "/"
        if not path.startswith("/") or os.path.splitext(path.rstrip("/"))[1]:
            return m.group(0)
        if os.path.exists(path.strip("/") + "/index.html") or path == "/":
            return m.group(0)
        new = SLUGS.get(path.rstrip("/").rsplit("/", 1)[-1])
        return f'{m.group(1)}"{new}{frag}"' if new else m.group(0)
    return re.sub(r'(href=)"((?:https?://(?:www\.)?davidcharles\.info)?/[^"#?]*)(#[^"]*)?"', fix, content)


def archive_links(content):
    """Point dead links at their Wayback Machine copy: images use the raw-image form (im_), embedded
    players the frame form (if_), ordinary links the normal page. Safe to run again on its own output."""
    if not DEAD:
        return content

    def fix_tag(t):
        tag = t.group(1).lower()

        def fix(m):
            attr, url = m.group(1), m.group(2).replace("&amp;", "&")
            arc_m = re.match(r"https://web\.archive\.org/web/(\d+)(?:im_|if_)?/(https?://.+)$", url)
            orig = arc_m.group(2) if arc_m else url
            arc = DEAD.get(orig)
            if not arc:
                return m.group(0)
            if attr == "src":
                flag = "im_" if tag == "img" else "if_" if tag in ("iframe", "embed") else ""
                arc = re.sub(r"(/web/\d+)(?:im_|if_)?(/)", r"\1" + flag + r"\2", arc, count=1)
            return f'{attr}="{esc(arc)}"'
        return re.sub(r'\b(href|src)="(https?://[^"\s]+)"', fix, t.group(0))
    return re.sub(r"<(\w+)\b[^>]*>", fix_tag, content)


COMMENTS_RE = re.compile(r"<!--comments:start-->(.*?)<!--comments:end-->", re.S)


def wrap_entry(e, extra=None):
    extra = extra or {}
    path = file_for(e["url"])
    s = read(path)
    if s is None:
        print("Missing file for", e["url"])
        return
    m = CONTENT_RE.search(s)
    if not m:
        print("No <!--content:start--> marker in", path, "- left as it is")
        return
    # Substack retired its old image address (cdn.substack.com); the same images live at substackcdn.com
    content = m.group(1).replace("https://cdn.substack.com/image/", "https://substackcdn.com/image/")
    content = add_alt_text(archive_links(old_links(content)))
    c = COMMENTS_RE.search(s)
    comments = c.group(1) if c else ""

    words = len(re.findall(r"[A-Za-z\u00C0-\u024F'\u2019-]+", re.sub(r"<[^>]+>", " ", content)))
    minutes = max(1, round(words / 230))
    listen = ('<p class="listen" hidden><button class="listen-play" type="button">&#9654; Listen</button>'
              '<button class="listen-stop" type="button" hidden>&#9632; Stop</button></p>')
    meta = f'<p class="meta">{minutes} min read</p>' if e["type"] == "page" and words > 300 else ""
    if e["type"] == "post":
        cats = ", ".join(f'<a href="{esc(x["url"])}">{esc(x["name"])}</a>' for x in e.get("cats", []))
        meta = (f'<p class="meta"><time datetime="{esc(e["date"])}">{esc(nice(e["date"]))}</time>'
                + (f" &middot; {cats}" if cats else "") + f" &middot; {minutes} min read</p>")
    body = [f'<article class="entry">\n<header class="entry-head"><h1>{esc(e["title"])}</h1>{meta}'
            f'{listen if words > 150 else ""}</header>']
    if extra.get("newsletter"):
        body.append(f'<p class="first-appeared">This story first appeared in my newsletter. '
                    f'<a href="{esc(extra["newsletter"])}">Read it on Substack</a></p>')
    body.append(f'<div class="entry-content">\n<!--content:start-->{content}<!--content:end-->\n</div>')
    if extra.get("series"):
        body.append(extra["series"])
    # After the story, in this order: where next (series, or related reading), subscribe, share, tags, comments
    if e["type"] == "post" and extra.get("related") and not extra.get("series"):
        body.append('<section class="related"><h2>Related reading</h2><ul class="posts">' + "".join(
            f'<li><time datetime="{esc(r["date"])}">{esc(nice(r["date"]))}</time><a href="{esc(r["url"])}">'
            f'{esc(r["title"])}</a>{" <span class=" + chr(34) + "via" + chr(34) + ">newsletter</span>" if r["source"] == "newsletter" else ""}</li>'
            for r in extra["related"]) + "</ul></section>")
    if e["type"] == "post" or words > 300:
        body.append(POST_SUBSCRIBE_BOX)
    if e["type"] == "post":
        body.append(share_panel(fold=True))
        if e.get("tags"):
            body.append('<p class="tags">Tagged: ' + ", ".join(
                f'<a href="{esc(t["url"])}">{esc(t["name"])}</a>' for t in e["tags"]) + "</p>")
    if comments.strip():
        n = len(re.findall(r'<li id="comment-', comments))
        body.append(f'<section class="comments"><details><summary>{n} comment{"s" if n != 1 else ""}</summary>\n'
                    f"<!--comments:start-->{comments}<!--comments:end-->\n</details></section>")
    body.append("</article>")
    description = e.get("excerpt") or e["title"]
    write_if_changed(path, page(f'{e["title"]} | David Charles', description, e["url"], "\n".join(body),
                                image=e.get("image"), kind="article" if e["type"] == "post" else "website",
                                published=(e.get("date") or "")[:10] or None))


try:      # categories that are also a series (data/series.json): {category address: series slug}
    SERIES_FOR_CATEGORY = {x["category"]: x["slug"] for x in json.load(open("data/series.json", encoding="utf-8"))["series"]
                           if x.get("category")}
except (OSError, ValueError, TypeError, KeyError):
    SERIES_FOR_CATEGORY = {}


def build_blog(entries, ctx=None):
    per_post = (ctx or {}).get("per_post", {})
    posts = sorted([e for e in entries if e["type"] == "post"], key=lambda p: (p["date"], p["title"]))
    for e in posts:
        wrap_entry(e, per_post.get(e["url"]))
    for e in entries:
        if e["type"] == "page":
            wrap_entry(e)
    posts.reverse()                                   # newest first from here on
    years = sorted({p["date"][:4] for p in posts if p["date"]}, reverse=True)

    # Categories (including sub-categories)
    cats = {}
    for p in posts:
        for c in p.get("cats", []):
            cats.setdefault(c["url"], {"name": c["name"], "posts": []})["posts"].append(p)
    # A parent category also lists every post in its sub-categories (no duplicates, newest first)
    order = {id(p): i for i, p in enumerate(posts)}
    for u in sorted(cats, key=lambda u: -u.count("/")):
        seen = {id(p) for p in cats[u]["posts"]}
        for s2 in [s2 for s2 in cats if s2.startswith(u) and s2 != u]:
            for p in cats[s2]["posts"]:
                if id(p) not in seen:
                    seen.add(id(p)); cats[u]["posts"].append(p)
        cats[u]["posts"].sort(key=lambda p: order[id(p)])
    top_cats = sorted([u for u in cats if u.count("/") == 3], key=lambda u: (cats[u]["name"] == "Uncategorised",
                                                                              cats[u]["name"].lower()))
    for u, c in cats.items():
        subs = sorted([s for s in cats if s.startswith(u) and s != u and s.count("/") == u.count("/") + 1],
                      key=lambda s: cats[s]["name"].lower())
        parent = u.rsplit("/", 2)[0] + "/"
        crumbs = (f'<p class="meta crumbs"><a href="/blog-archive/">Blog archive</a>'
                  + (f' &rsaquo; <a href="{esc(parent)}">{esc(cats[parent]["name"])}</a>' if parent in cats else "")
                  + "</p>")
        series = SERIES_FOR_CATEGORY.get(u)          # a category that is also a series points readers to it
        body = (f'{crumbs}<h1>{esc(c["name"])}</h1>\n'
                f'<p class="intro muted">{len(c["posts"])} posts, newest first.</p>\n'
                + (f'<p class="series-pointer"><a class="button primary" href="/series/{esc(series)}/">Read it as a series, '
                   'in order &rarr;</a></p>\n' if series else "")
                + (chips([(s, cats[s]["name"], len(cats[s]["posts"])) for s in subs]) if subs else "")
                + "<h2>All posts</h2>\n" + post_rows(c["posts"]))
        write_if_changed(file_for(u), page(f'{c["name"]}{": every post" if series else ""} | David Charles',
                                           f'{len(c["posts"])} posts from David Charles\'s blog about {c["name"]}.',
                                           u, body))

    # Tags
    tags = {}
    for p in posts:
        for t in p.get("tags", []):
            tags.setdefault(t["url"], {"name": t["name"], "posts": []})["posts"].append(p)
    for u, t in tags.items():
        n = len(t["posts"])
        body = (f'<p class="meta crumbs"><a href="/blog-archive/">Blog archive</a> &rsaquo; Tagged</p>'
                f'<h1>{esc(t["name"])}</h1>\n<p class="intro muted">{n} post{"s" if n != 1 else ""} tagged '
                f'&ldquo;{esc(t["name"])}&rdquo;.</p>\n' + post_rows(t["posts"]))
        write_if_changed(file_for(u), page(f'Posts tagged {t["name"]} | David Charles',
                                           f'Posts by David Charles tagged {t["name"]}.', u, body,
                                           noindex=n < 3))

    # Years
    year_chips = chips([(f"/{y}/", y, sum(1 for p in posts if p["date"].startswith(y))) for y in years])
    for y in years:
        ps = [p for p in posts if p["date"].startswith(y)]
        body = (f'<p class="meta crumbs"><a href="/blog-archive/">Blog archive</a></p><h1>{y}</h1>\n'
                f'<p class="intro muted">{len(ps)} posts from {y}.</p>\n{year_chips}\n<h2>All posts</h2>\n'
                + post_rows(ps))
        write_if_changed(file_for(f"/{y}/"), page(f"{y} | David Charles", f"Blog posts by David Charles from {y}.",
                                                  f"/{y}/", body))

    # Blog archive
    pages = sorted([e for e in entries if e["type"] == "page" and e.get("listed", True)],
                   key=lambda e: e["title"].lower())
    by_year = []
    for y in years:
        by_year.append(f'<h2 id="y{y}"><a href="/{y}/">{y}</a></h2>\n'
                       + post_rows([p for p in posts if p["date"].startswith(y)]))
    def kids(u):
        return sorted([s2 for s2 in cats if s2.startswith(u) and s2 != u and s2.count("/") == u.count("/") + 1],
                      key=lambda s2: cats[s2]["name"].lower())

    def branch(u):
        sub = kids(u)
        return (f'<li><a href="{esc(u)}">{esc(cats[u]["name"])} <span>{len(cats[u]["posts"])}</span></a>'
                + ('<ul>' + "".join(branch(k) for k in sub) + '</ul>' if sub else "") + "</li>")
    cat_tree = '<ul class="cat-tree">' + "".join(branch(u) for u in top_cats) + "</ul>"
    first, last = (years[-1], years[0]) if years else ("", "")
    body = (
        archive_tabs("/blog-archive/") + "<h1>Blog archive</h1>\n"
        f'<p class="intro muted">{len(posts)} posts written between {first} and {last}. For new writing, see the '
        '<a href="/newsletter-archive/">newsletter</a>. Or explore it on the <a href="/map/">map</a>, the '
        '<a href="/photos/">photo wall</a> or in <a href="/twenty-years/">Twenty years</a>, follow a '
        '<a href="/series/">series</a>, or try a <a href="/random-story/">random story</a>.</p>\n'
        + QUICK_PICK +
        '<h2 class="section">Pages</h2>\n<ul class="pages">'
        + "".join(f'<li><a href="{esc(e["url"])}">{esc(e["title"])}</a></li>' for e in pages) + "</ul>\n"
        '<h2 class="section">Categories</h2>\n' + cat_tree + "\n"
        '<h2 class="section">Years</h2>\n' + year_chips + "\n"
        '<h2 class="section">Every post</h2>\n' + "\n".join(by_year))
    write_if_changed("blog-archive/index.html",
                     page("Blog archive | David Charles", f"All {len(posts)} posts from David Charles's blog.",
                          "/blog-archive/", body, "/blog-archive/"))

    # The Random story page is the story picker, made in extras.build_picker
    return posts, pages, cats, years


# ---------------------------------------------------------------- 3. homepage, newsletter page, extras

def build_home(issues, posts, extra="", minutes=None):
    if not os.path.exists(INTRO):
        with open(INTRO, "w", encoding="utf-8") as f:
            f.write("<!-- Edit the words below. This becomes the top of the homepage. -->\n"
                    "<h1>Hello, I'm David Charles</h1>\n<p>Write something here.</p>\n")
    intro = re.sub(r"<!--(?!content:).*?-->\s*", "", read(INTRO), flags=re.S).strip()   # keep the editor markers
    h1 = re.search(r"<h1>(.*?)</h1>", intro, re.S)
    rest = intro.replace(h1.group(0), "", 1).strip() if h1 else intro
    hero = (f'<header class="sh-hero home-hero"><img src="{HOME_HERO}" alt="" fetchpriority="high">'
            f'<div><h1>{h1.group(1) if h1 else "David Charles"}</h1>'
            f'<div class="buttons">{SUBSCRIBE}<a class="button ghost" href="/books/">Free ebooks</a></div></div></header>')
    latest = ""
    if issues:
        p = issues[0]
        pic = (f'<img src="{esc(p["image"])}" alt="" decoding="async">' if p.get("image") else
               f'<span class="ph" style="background:{TILE_COLOURS[0]}" aria-hidden="true"></span>')
        mins = f' &middot; {minutes[p["url"]]} min read' if minutes and p["url"] in minutes else ""
        latest = (f'<a class="home-latest" href="{esc(p["url"])}">{pic}<div><span class="kicker">Latest issue</span>'
                  f'<h2>{esc(p["title"])}</h2>' + (f'<p>{esc(p["excerpt"])}</p>' if p.get("excerpt") else "") +
                  f'<time datetime="{esc(p.get("date"))}">{esc(nice(p.get("date", "")))}{mins}</time></div></a>')
    doors = "".join(
        f'<li><a href="{u}"><img src="{img}" alt="" loading="lazy" decoding="async">'
        + (PERK_TAG if u in PERKS else "")
        + f'<span class="label">{esc(t)}</span></a></li>' for u, t, img in HOME_DOORS if os.path.exists(img.lstrip("/")))
    body = (hero + "\n" + latest + "\n"
            f'<div class="intro home-intro" data-edit-file="{INTRO}">\n{rest}\n</div>\n'
            + (extra or {}).get("forest", "") + (extra or {}).get("books", "") +
            f'<ul class="sh-doors home-doors">{doors}</ul>\n'
            '<aside class="continue-home" hidden><h2 class="section">Carry on reading</h2><ul></ul></aside>\n'
            + (extra or {}).get("otd", "") + '<div id="newsletter"></div>\n' + issue_list(issues[:HOME_ISSUES], minutes)
            + (f'<p class="more-issues"><a class="button secondary" href="/newsletter-archive/">Every issue ({len(issues)}) &rarr;</a></p>\n'
               if len(issues) > HOME_ISSUES else "")
            + SUBSCRIBE_BOX.replace("utm_campaign=post-end", "utm_campaign=home-end")
            + '<script src="/assets/lock.js?v=8" defer></script>')
    write_if_changed("index.html", page(
        "David Charles", "Writer and outdoor instructor. Read every issue of my newsletter, and the archive of my blog.",
        "/", body, "/"))
    body = (archive_tabs("/newsletter-archive/") + "<h1>Newsletter archive</h1>\n"
            '<p class="intro muted">Every issue of my newsletter, newest first. Click any issue to read it on '
            f'Substack.</p>\n<div class="buttons">{SUBSCRIBE_ARCHIVE}<a class="button secondary" href="/subscribers/">For subscribers</a></div>\n'
            + QUICK_PICK + issue_list(issues, minutes))
    write_if_changed("newsletter-archive/index.html", page(
        "Newsletter archive | David Charles",
        "Every issue of David Charles's newsletter, with links to read them on Substack.",
        "/newsletter-archive/", body, "/newsletter-archive/"))


def build_extras(posts, pages, cats, years):
    body = ('<h1>Page not found</h1>\n<p class="intro">Sorry, there\'s nothing at this address. '
            'It may have moved when this site stopped using WordPress.</p>\n'
            '<div class="buttons"><a class="button primary" href="/blog-archive/">Browse the blog archive</a>'
            '<a class="button secondary" href="/">Go to the homepage</a></div>'
            # GoatCounter counts the page's canonical address, so every missing page showed up as /404.html.
            # Count the address people actually asked for instead, e.g. "/404/old-post/" (title "404: Not found").
            # An old address (often /year/month/slug/ from the WordPress days, still linked from old newsletters)
            # forwards to the post with the same slug, from /assets/slugs.json; only a real miss is counted.
            '<script>window.goatcounter={no_onload:true};(function(){'
            'function miss(){var n=0,t=setInterval(function(){if(window.goatcounter&&window.goatcounter.count){clearInterval(t);'
            'window.goatcounter.count({path:"/404"+location.pathname+location.search,title:"404: Not found"});}'
            'else if(++n>50)clearInterval(t);},200);}'
            'var parts=location.pathname.replace(/\\/+$/,"").split("/"),slug=decodeURIComponent(parts[parts.length-1]||"").toLowerCase();'
            'if(!slug){miss();return;}'
            'fetch("/assets/slugs.json").then(function(r){return r.json();}).then(function(m){var to=m[slug];'
            'if(to&&to!==location.pathname){location.replace(to+location.hash);}else miss();}).catch(miss);})();</script>')
    write_if_changed("assets/slugs.json", json.dumps({k.lower(): v for k, v in SLUGS.items()}, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n")
    write_if_changed("404.html", page("Page not found | David Charles", "Page not found.", "/404.html", body,
                                      noindex=True))
    urls = [("/", ""), ("/start-here/", ""), ("/newsletter-archive/", ""), ("/blog-archive/", ""), ("/series/", ""),
            ("/map/", ""), ("/trees/", ""), ("/photos/", ""), ("/twenty-years/", ""), ("/search/", ""),
            ("/random-story/", ""), ("/books/", "")]
    urls += [(u, "") for u in sorted("/" + os.path.dirname(f).replace(os.sep, "/") + "/"
                                     for f in __import__("glob").glob("series/*/index.html")
                                     + [f for f in __import__("glob").glob("books/*/index.html")
                                        if 'name="robots" content="noindex' not in (read(f) or "")])]
    urls += [("/" + os.path.dirname(f).replace(os.sep, "/") + "/", "") for f in sorted(__import__("glob").glob("rides/index.html")
             + __import__("glob").glob("rides/*/index.html")) if "noindex" not in (read(f) or "noindex")]
    if os.path.exists("meet-the-forest/index.html"):
        urls.append(("/meet-the-forest/", ""))
    urls += [(p["url"], p["date"]) for p in posts] + [(p["url"], "") for p in pages]
    urls += [(u, "") for u in cats] + [(f"/{y}/", "") for y in years]
    xml = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u, d in urls:
        xml.append(f"<url><loc>{SITE}{esc(u)}</loc>" + (f"<lastmod>{d[:10]}</lastmod>" if d else "") + "</url>")
    xml.append("</urlset>")
    write_if_changed("sitemap.xml", "\n".join(xml) + "\n")
    exports = "".join(f"Disallow: /{d}/\n" for d in sorted(os.listdir(".")) if d.startswith("substackpostsexport"))
    write_if_changed("robots.txt", f"User-agent: *\nAllow: /\n{exports}Sitemap: {SITE}/sitemap.xml\n")


# ---------------------------------------------------------------- run

if __name__ == "__main__":
    offline = "--offline" in sys.argv          # skip Substack (for testing)
    issues = update_newsletter(offline)
    latest = next((i for i in sorted(issues, key=lambda i: i["date"], reverse=True) if not i.get("paid")), None)
    if latest:
        write_if_changed("assets/latest.json", json.dumps({"title": latest["title"], "url": latest["url"],
                                                            "date": latest["date"]}, ensure_ascii=False) + "\n")
    entries = json.load(open(BLOG_DATA, encoding="utf-8"))
    entries = [e for e in entries if e["url"] not in MOVED]
    for old, new in MOVED.items():
        write_if_changed(old.strip("/") + "/index.html", redirect_page(new))
    sys.modules["build"] = sys.modules[__name__]      # let extras.py share these helpers
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import extras
    ctx = extras.prepare(issues, entries)
    set_slugs(entries)
    posts, pages, cats, years = build_blog(entries, ctx)
    home_extra = extras.build_pages(ctx, entries)
    build_home(issues, posts, home_extra, ctx["minutes"])
    build_extras(posts, pages, cats, years)
    print(f"{len(posts)} blog posts, {len(pages)} pages, {len(cats)} categories")
    print(f"{len(changed_files)} files updated")
    for f in changed_files[:20]:
        print("  ", f)
