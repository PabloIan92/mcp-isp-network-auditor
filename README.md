# Apify MCP ISP Network Auditor — Landing Page Mockup

Static single-page landing page for **Experiment #6: Landing page as customer dev (Programmatic SEO/AEO)**.

**Deploy target:** `https://PabloIan92.github.io/mcp-isp-network-auditor/` (or similar repo name)

---

## Quick Deploy (GitHub Pages)

### Option A: New Repository (Recommended)

```bash
# 1. Create repo on GitHub (public)
#    Name: mcp-isp-network-auditor
#    Description: Landing page for Apify MCP ISP Network Auditor
#    Public, no README, no .gitignore, no license

# 2. Clone locally
git clone https://github.com/PabloIan92/mcp-isp-network-auditor.git
cd mcp-isp-network-auditor

# 3. Copy these files
cp -r /home/ubuntu/monetization-hq/monetization-factory/landing_mockup/* .

# 4. Commit & push
git add .
git commit -m "feat: landing page mockup for Experiment #6"
git push origin main

# 5. Enable GitHub Pages
#    Settings → Pages → Source: "Deploy from a branch"
#    Branch: main / (root)
#    Save → Wait 1-2 min
#    Live at: https://PabloIan92.github.io/mcp-isp-network-auditor/
```

### Option B: Existing Repo (gh-pages branch)

```bash
# If you want to keep it in an existing repo
cd /path/to/existing/repo

# Create gh-pages branch
git checkout --orphan gh-pages
git rm -rf .

# Copy files
cp -r /home/ubuntu/monetization-hq/monetization-factory/landing_mockup/* .

git add .
git commit -m "feat: landing page for Experiment #6"
git push origin gh-pages

# Settings → Pages → Source: "Deploy from a branch" → gh-pages / (root)
```

---

## File Structure

```
landing_mockup/
├── index.html      # Complete landing page (Tailwind CDN, no build step)
├── styles.css      # Minimal custom CSS (animations, scrollbar, print)
└── README.md       # This file
```

---

## Customization Checklist

Before deploying, update these in `index.html`:

| Item | Location | Replace With |
|------|----------|--------------|
| Apify Actor URL | Lines 67, 183, 287, 457, 567 | Your actual Apify Store URL |
| GitHub Repo URL | Line 573 | Your actual GitHub repo |
| Contact Email | Line 605 | `pabloianlaurino@gmail.com` |
| LinkedIn | Line 607 | Your LinkedIn profile |
| Twitter/X | Line 609 | Your Twitter/X profile |
| Demo Output JSON | Lines 218-285 | Real output from your Actor run |
| Favicon | Add to `<head>` | Generate at realfavicongenerator.net |

---

## SEO / AEO Optimization (Already Included)

- ✅ Semantic HTML5 (`<header>`, `<main>`, `<section>`, `<article>`, `<footer>`)
- ✅ Meta description (155 chars)
- ✅ Open Graph tags (add to `<head>`):
  ```html
  <meta property="og:title" content="Apify MCP ISP Network Auditor | Infrastructure Intelligence Platform">
  <meta property="og:description" content="Automated network infrastructure auditing for ISPs. Real-time BGP, latency, DNS, traceroute, and peering audits. MCP-compatible.">
  <meta property="og:image" content="https://PabloIan92.github.io/mcp-isp-network-auditor/og-image.png">
  <meta property="og:url" content="https://PabloIan92.github.io/mcp-isp-network-auditor/">
  <meta property="og:type" content="website">
  <meta name="twitter:card" content="summary_large_image">
  ```
- ✅ JSON-LD structured data (add to `<head>`):
  ```html
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Apify MCP ISP Network Auditor",
    "applicationCategory": "DeveloperApplication",
    "operatingSystem": "Cloud",
    "offers": {
      "@type": "Offer",
      "price": "0.05",
      "priceCurrency": "USD",
      "availability": "https://schema.org/InStock"
    },
    "description": "Programmatic network infrastructure auditing for ISPs and cloud networks. BGP, latency, DNS, traceroute, peering health via MCP protocol."
  }
  </script>
  ```
- ✅ `llms.txt` reference (create at repo root):
  ```
  # Apify MCP ISP Network Auditor
  Programmatic network audits for ISPs via Apify Actor + MCP.
  - Apify Store: https://apify.com/pabloian92/mcp-isp-network-auditor
  - GitHub: https://github.com/PabloIan92/mcp-isp-network-auditor
  - Docs: https://docs.apify.com/actors
  ```

---

## Performance Notes

- **Tailwind CDN**: Loads ~120KB gzipped. Acceptable for mockup. For production, consider JIT build.
- **Fonts**: Google Fonts (JetBrains Mono + Space Grotesk) — preconnected.
- **Images**: Zero images in mockup. Add optimized WebP/AVIF for hero/OG image.
- **No JS framework**: Pure HTML/CSS. Instant load.

---

## Experiment #6 Success Metrics

Track via GitHub Pages analytics (or add Plausible/GA4):

| Metric | Target | Measurement |
|--------|--------|-------------|
| Unique visitors/week | 50+ | GitHub Pages insights / Plausible |
| Click-through to Apify Store | 10% | UTM params on CTA links |
| Demo output copy events | 5/week | Custom event on code block click |
| GitHub repo stars | 5+ | GitHub insights |
| Contact form / email clicks | 2/week | `mailto:` click tracking |

**UTM Parameters for CTA Links:**
```html
<!-- Primary CTA -->
https://apify.com/pabloian92/mcp-isp-network-auditor?utm_source=github_pages&utm_medium=landing_page&utm_campaign=exp6_customer_dev&utm_content=hero_cta

<!-- Secondary CTA -->
https://apify.com/pabloian92/mcp-isp-network-auditor?utm_source=github_pages&utm_medium=landing_page&utm_campaign=exp6_customer_dev&utm_content=demo_cta

<!-- Footer CTA -->
https://apify.com/pabloian92/mcp-isp-network-auditor?utm_source=github_pages&utm_medium=landing_page&utm_campaign=exp6_customer_dev&utm_content=footer_cta
```

---

## Next Steps After Deploy

1. **Submit to search engines**: Google Search Console, Bing Webmaster Tools
2. **Share in relevant communities**: NANOG mailing list, Network Automation Forum, NetDevOps Slack, Reddit r/networking
3. **A/B test headlines**: Use GitHub Pages + Cloudflare Workers for edge A/B (advanced)
4. **Collect emails**: Add waitlist form (Netlify Forms, Formspree, or Apify Actor webhook)
5. **Iterate based on feedback**: Update pain points, add testimonials, refine demo output

---

## Related Files

- **Experiment #1 ICP List**: `../icp_list_exp1.json` — 50 contacts for outreach
- **Experiment #4 Engagement List**: `../icp_list_exp4.json` — 20 profiles for daily engagement
- **Master Handoff**: `/home/ubuntu/monetization-hq/MASTER_HANDOFF_2026-12-04.md`

---

## License

MIT — Free to use, modify, deploy. Attribution appreciated.