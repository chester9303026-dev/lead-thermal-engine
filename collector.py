#!/usr/bin/env python3
"""
collector.py — Lead collector for the Thermal Engine
=====================================================

Pulls wellness / massage / spa businesses from the Google Places API (New)
and writes a CSV that drops straight into the Lead Thermal Engine tool.

WHAT IT FILLS (from Places):
    name, city, has_website, num_locations*, price_tier**, reviews_count,
    rating, phone
WHAT IT LEAVES BLANK (Places can't give these — enrich later or by hand):
    instagram, ig_followers, ig_last_post_days, runs_ads, visual_quality

    *  num_locations is a heuristic: businesses sharing a normalized name are
       grouped and counted (catches small local chains, not perfect).
    ** price_tier only appears for places Google has priced; usually blank for spas.

------------------------------------------------------------------------------
SETUP (one time)
------------------------------------------------------------------------------
1. Google Cloud Console -> create/select a project.
2. Enable "Places API (New)".  (NOT the legacy Places API.)
3. Create an API key, restrict it to Places API (New).
4. pip install requests
5. Set the key in your shell:
       export GOOGLE_MAPS_API_KEY="your_key_here"     # macOS / Linux
       setx GOOGLE_MAPS_API_KEY "your_key_here"        # Windows (new terminal after)

------------------------------------------------------------------------------
RUN
------------------------------------------------------------------------------
    python collector.py

Edit KEYWORDS and CITIES below to aim it. Output -> leads.csv

COST NOTE: Text Search is billed per request. Each city x keyword = up to 3
requests (60 results max). Keep your combos tight; Google's free tier covers
a lot of prospecting, but check current pricing for your volume.
"""

import os
import re
import csv
import sys
import time
import requests

# Load GOOGLE_MAPS_API_KEY from a local .env file if present.
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

# ----------------------------------------------------------------------------
# CONFIG — edit these
# ----------------------------------------------------------------------------
KEYWORDS = [
    "beauty salon",
    "hair salon",
    "barber shop",
    "nail salon",
    "spa",
    "med spa",
    "eyebrow bar",
    "eyelash extensions",
    "dental clinic",
]

# Major Canadian cities across all 10 provinces + 3 territories.
# Add/remove to widen or tighten coverage (each city x keyword costs API calls).
CITIES = [
    # Ontario
    "Toronto", "Ottawa", "Mississauga", "Brampton", "Hamilton", "London",
    "Markham", "Kitchener", "Windsor",
    # Quebec
    "Montreal", "Quebec City", "Laval", "Gatineau", "Sherbrooke",
    # British Columbia
    "Vancouver", "Surrey", "Burnaby", "Victoria", "Kelowna",
    # Alberta
    "Calgary", "Edmonton", "Red Deer", "Lethbridge",
    # Manitoba
    "Winnipeg",
    # Saskatchewan
    "Saskatoon", "Regina",
    # Nova Scotia
    "Halifax",
    # New Brunswick
    "Moncton", "Fredericton", "Saint John",
    # Newfoundland and Labrador
    "St. John's",
    # Prince Edward Island
    "Charlottetown",
    # Territories
    "Whitehorse", "Yellowknife", "Iqaluit",
]

LANGUAGE   = "en"     # language for results
REGION     = "ca"     # bias toward this country (ISO code)
MAX_PAGES  = 3        # 1 page = 20 results; max 3 (=60) per query
OUTPUT     = "leads.csv"

# Try to find each business's REAL Instagram (free — no Google cost):
#   • if their Google "website" is already an Instagram / link-in-bio page, grab the handle
#   • if they have a real website, fetch it once and look for an instagram.com link
# Set False for faster runs (the app's "Find Instagram" search still works as fallback).
ENRICH_IG_FROM_SITE = True

# ----------------------------------------------------------------------------
# Internals
# ----------------------------------------------------------------------------
API_KEY = os.environ.get("GOOGLE_MAPS_API_KEY")
ENDPOINT = "https://places.googleapis.com/v1/places:searchText"

FIELD_MASK = ",".join([
    "places.id",
    "places.displayName",
    "places.formattedAddress",
    "places.addressComponents",
    "places.websiteUri",
    "places.nationalPhoneNumber",
    "places.rating",
    "places.userRatingCount",
    "places.priceLevel",
    "nextPageToken",
])

PRICE_MAP = {
    "PRICE_LEVEL_FREE": "budget",
    "PRICE_LEVEL_INEXPENSIVE": "budget",
    "PRICE_LEVEL_MODERATE": "mid",
    "PRICE_LEVEL_EXPENSIVE": "premium",
    "PRICE_LEVEL_VERY_EXPENSIVE": "premium",
}

CSV_HEADERS = [
    "name", "city", "has_website", "instagram", "ig_followers",
    "ig_last_post_days", "num_locations", "price_tier", "runs_ads",
    "reviews_count", "rating", "visual_quality", "phone",
]


def search(query, page_token=None):
    """One Text Search request. Returns the raw JSON dict."""
    headers = {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": API_KEY,
        "X-Goog-FieldMask": FIELD_MASK,
    }
    body = {"textQuery": query, "languageCode": LANGUAGE, "regionCode": REGION}
    if page_token:
        body["pageToken"] = page_token
    r = requests.post(ENDPOINT, headers=headers, json=body, timeout=30)
    if r.status_code != 200:
        print(f"  ! API {r.status_code}: {r.text[:200]}", file=sys.stderr)
        return {}
    return r.json()


def get_city(place):
    """Pull the locality (city) from address components, fall back to address."""
    for comp in place.get("addressComponents", []):
        if "locality" in comp.get("types", []):
            return comp.get("longText", "")
    # fallback: second-to-last chunk of the formatted address
    addr = place.get("formattedAddress", "")
    parts = [p.strip() for p in addr.split(",") if p.strip()]
    return parts[-2] if len(parts) >= 2 else ""


def normalize_name(name):
    """For chain detection: lowercase, strip punctuation & common suffixes."""
    n = name.lower()
    n = re.sub(r"[^a-z0-9àâäéèêëîïôûüçñ ]", "", n)
    n = re.sub(r"\b(beauty|salon|salons|hair|nail|nails|barber|barbershop|"
              r"spa|med|medspa|esthetics|aesthetics|skin|clinic|dental|"
              r"dentistry|brow|brows|eyebrow|lash|lashes|studio|wellness|"
              r"centre|center|and|the|of)\b", "", n)
    return re.sub(r"\s+", " ", n).strip()


# Hosts that mean "this isn't a real website, it's a social / link-in-bio page".
SOCIAL_HOSTS = ("instagram.com", "facebook.com", "fb.com", "fb.me", "m.me",
                "linktr.ee", "linktree", "tiktok.com", "wa.me", "t.me",
                "x.com", "twitter.com", "beacons.ai", "linkin.bio")
IG_SKIP = {"p", "reel", "reels", "explore", "stories", "tv", "accounts", "about"}


def insta_handle(url):
    """Extract an Instagram handle from a URL, or '' if it isn't one."""
    m = re.search(r"instagram\.com/+([A-Za-z0-9_.]+)", url or "")
    if not m:
        return ""
    h = m.group(1).strip(" /.")
    return "" if h.lower() in IG_SKIP else h


def is_real_website(url):
    """True for a genuine site — not just a social / link-in-bio page used as the 'website'."""
    u = (url or "").lower()
    return bool(u) and not any(host in u for host in SOCIAL_HOSTS)


def instagram_from_site(url):
    """Fetch a business website once and pull the first Instagram handle it links to."""
    try:
        r = requests.get(url, timeout=6,
                         headers={"User-Agent": "Mozilla/5.0 (LeadThermalEngine)"})
        if r.status_code == 200:
            return insta_handle(r.text)
    except requests.RequestException:
        pass
    return ""


def collect():
    if not API_KEY:
        sys.exit("ERROR: set GOOGLE_MAPS_API_KEY in your environment first.")

    seen = {}  # place_id -> row
    for city in CITIES:
        for kw in KEYWORDS:
            query = f"{kw} in {city}"
            print(f"-> {query}")
            token, page = None, 0
            while page < MAX_PAGES:
                data = search(query, token)
                places = data.get("places", [])
                for p in places:
                    pid = p.get("id")
                    if not pid or pid in seen:
                        continue
                    site = p.get("websiteUri", "")
                    real_site = is_real_website(site)
                    ig = insta_handle(site)               # is the "website" itself an IG link?
                    if ENRICH_IG_FROM_SITE and not ig and real_site:
                        ig = instagram_from_site(site)    # else peek at the real site for one
                    seen[pid] = {
                        "name": p.get("displayName", {}).get("text", ""),
                        "city": get_city(p),
                        "has_website": "yes" if real_site else "no",
                        "instagram": ig,
                        "ig_followers": "",
                        "ig_last_post_days": "",
                        "num_locations": 1,
                        "price_tier": PRICE_MAP.get(p.get("priceLevel", ""), ""),
                        "runs_ads": "",
                        "reviews_count": p.get("userRatingCount", 0),
                        "rating": p.get("rating", ""),
                        "visual_quality": "",
                        "phone": p.get("nationalPhoneNumber", ""),
                    }
                token = data.get("nextPageToken")
                page += 1
                if not token:
                    break
                time.sleep(2)  # next-page token needs a moment to activate

    rows = list(seen.values())

    # heuristic chain detection -> num_locations
    groups = {}
    for r in rows:
        key = normalize_name(r["name"])
        groups.setdefault(key, []).append(r)
    for members in groups.values():
        if len(members) > 1:
            for r in members:
                r["num_locations"] = len(members)

    with open(OUTPUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=CSV_HEADERS)
        w.writeheader()
        w.writerows(rows)

    print(f"\nDone. {len(rows)} unique businesses -> {OUTPUT}")
    no_site = sum(1 for r in rows if r["has_website"] == "no")
    print(f"   {no_site} have no website (likely your warmest leads).")
    print("   Next: enrich instagram / ig_last_post_days / visual_quality,")
    print("   then import leads.csv into the Lead Thermal Engine.")


if __name__ == "__main__":
    collect()
