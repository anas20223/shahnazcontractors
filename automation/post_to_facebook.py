#!/usr/bin/env python3
"""Daily Facebook Page auto-poster for Shahnaz Co.

Uses only the Python standard library so GitHub Actions runs quickly with zero
extra package installs.

Environment variables:
  FB_PAGE_ID             Target Facebook Page ID (required for live posting)
  FB_PAGE_ACCESS_TOKEN   Long-lived Page Access Token with pages_manage_posts
                         (passed in POST body only, never logged)
  FB_GRAPH_VERSION       Optional Graph API version (default: v21.0)
  DRY_RUN                "true" to preview the next post without calling Meta API
  FORCE_POST             "true" to allow posting again on the same PKT calendar day
  POST_NUMBER            Optional 1-based post number (1..len(posts)) override
  LOOP_QUEUE             "true" (default) to cycle back to day 1 after day 30
"""

from __future__ import annotations

import datetime as dt
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
POSTS_FILE = ROOT / "posts.json"
STATE_FILE = ROOT / "state.json"

# Pakistan Standard Time (UTC+5) has no DST.
PKT = dt.timezone(dt.timedelta(hours=5), name="PKT")


def env_bool(name: str, default: bool = False) -> bool:
    raw = os.environ.get(name)
    if raw is None or raw.strip() == "":
        return default
    return raw.strip().lower() in {"1", "true", "yes", "y", "on"}


def load_json(path: Path) -> object:
    with path.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def save_json(path: Path, data: object) -> None:
    with path.open("w", encoding="utf-8") as fh:
        json.dump(data, fh, indent=2, ensure_ascii=False)
        fh.write("\n")


def select_post(posts: list[dict], state: dict, post_number_raw: str) -> tuple[int, dict]:
    if not posts:
        raise ValueError("automation/posts.json is empty.")

    if post_number_raw.strip():
        num = int(post_number_raw.strip())
        if num < 1 or num > len(posts):
            raise ValueError(f"POST_NUMBER must be between 1 and {len(posts)}, got {num}.")
        idx = num - 1
    else:
        idx = int(state.get("next_index", 0)) % len(posts)

    return idx, posts[idx]


def sanitize_secret(text: str, secret: str) -> str:
    if secret and secret in text:
        return text.replace(secret, "***REDACTED***")
    return text


def publish_to_facebook(
    page_id: str,
    access_token: str,
    graph_version: str,
    post: dict,
) -> dict:
    video_url = (post.get("video_url") or "").strip()
    image_url = (post.get("image_url") or "").strip()
    message = (post.get("message") or "").strip()
    title = (post.get("title") or "").strip()
    if not message:
        raise ValueError("Post message is empty.")

    timeout = 30
    if video_url:
        endpoint = f"https://graph-video.facebook.com/{graph_version}/{page_id}/videos"
        payload = {
            "file_url": video_url,
            "description": message,
            "access_token": access_token,
        }
        if title:
            payload["title"] = title
        timeout = 90
    elif image_url:
        endpoint = f"https://graph.facebook.com/{graph_version}/{page_id}/photos"
        payload = {"url": image_url, "caption": message, "access_token": access_token}
    else:
        endpoint = f"https://graph.facebook.com/{graph_version}/{page_id}/feed"
        payload = {"message": message, "access_token": access_token}

    data = urllib.parse.urlencode(payload).encode("utf-8")
    req = urllib.request.Request(endpoint, data=data, method="POST")

    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = resp.read().decode("utf-8", errors="replace")
            return json.loads(body)
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")
        safe_body = sanitize_secret(err_body, access_token)
        raise RuntimeError(f"Meta Graph API HTTP {exc.code}: {safe_body}") from None
    except urllib.error.URLError as exc:
        safe_reason = sanitize_secret(str(exc.reason), access_token)
        raise RuntimeError(f"Network error contacting Meta Graph API: {safe_reason}") from None


def main() -> int:
    posts = load_json(POSTS_FILE)
    state = load_json(STATE_FILE) if STATE_FILE.exists() else {
        "next_index": 0,
        "cycle": 1,
        "last_posted_date": None,
        "history": [],
    }

    now_pkt = dt.datetime.now(PKT)
    today_pkt = now_pkt.strftime("%Y-%m-%d")

    dry_run = env_bool("DRY_RUN", False)
    force_post = env_bool("FORCE_POST", False)
    loop_queue = env_bool("LOOP_QUEUE", True)
    post_number_raw = os.environ.get("POST_NUMBER", "")
    graph_version = os.environ.get("FB_GRAPH_VERSION", "v21.0").strip() or "v21.0"
    page_id = os.environ.get("FB_PAGE_ID", "").strip()
    access_token = os.environ.get("FB_PAGE_ACCESS_TOKEN", "").strip()

    idx, post = select_post(posts, state, post_number_raw)
    post_day = post.get("day", idx + 1)
    title = post.get("title", f"Post #{idx + 1}")
    category = post.get("category", "general")
    video_url = post.get("video_url")
    image_url = post.get("image_url")

    print(f"Date (PKT): {today_pkt} {now_pkt.strftime('%H:%M')}")
    print(f"Selected: Day {post_day} / {len(posts)} [{category}] — {title}")
    if video_url:
        print(f"Media attached: VIDEO ({video_url})")
    elif image_url:
        print(f"Media attached: IMAGE ({image_url})")
    else:
        print("Media attached: None (text-only feed post)")

    if dry_run:
        print("\n--- DRY RUN PREVIEW (no post published, state unchanged) ---")
        print(post["message"])
        print("--- END PREVIEW ---")
        return 0

    if not page_id or not access_token:
        print(
            "\n::warning::Facebook credentials are not configured yet. "
            "Add FB_PAGE_ID and FB_PAGE_ACCESS_TOKEN in GitHub Repository "
            "Settings -> Secrets and variables -> Actions. "
            "See automation/SETUP_GUIDE.md for step-by-step instructions. "
            "Skipping publish cleanly."
        )
        return 0

    if not force_post and state.get("last_posted_date") == today_pkt:
        print(
            f"\nAlready posted today ({today_pkt} PKT). Skipping to avoid duplicate post. "
            "Set FORCE_POST=true to override."
        )
        return 0

    if not loop_queue and int(state.get("cycle", 1)) > 1:
        print("\nQueue completed and LOOP_QUEUE=false. Add new posts to automation/posts.json.")
        return 0

    result = publish_to_facebook(page_id, access_token, graph_version, post)
    fb_id = result.get("post_id") or result.get("id") or "unknown"
    print(f"\nPublished successfully! Facebook Post ID: {fb_id}")

    # Advance queue state.
    next_idx = idx + 1
    cycle = int(state.get("cycle", 1))
    if next_idx >= len(posts):
        next_idx = 0
        cycle += 1
        print(f"Queue reached end of {len(posts)} posts — wrapping to Day 1 (Cycle {cycle}).")

    history = list(state.get("history", []))
    history.insert(0, {
        "date_pkt": today_pkt,
        "day": post_day,
        "title": title,
        "fb_post_id": str(fb_id),
    })

    new_state = {
        "next_index": next_idx,
        "cycle": cycle,
        "last_posted_date": today_pkt,
        "history": history[:15],
    }
    save_json(STATE_FILE, new_state)
    print(f"Updated state.json -> next_index={next_idx} (Day {next_idx + 1}), cycle={cycle}.")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:  # noqa: BLE001
        print(f"::error::{exc}", file=sys.stderr)
        sys.exit(1)
