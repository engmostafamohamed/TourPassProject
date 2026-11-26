# Screens

Every screen of the prototype, its file, and its screenshot. Open `design/TourPass-single-file.html`
to click through any of them (admin sign-in: nadia@tourpass.eg / super2026 — demo only).

## Website — `design/tourpass.html` (route `#/…`)
| Screen | Route | Screenshot | Notes |
|---|---|---|---|
| Home | `#/` | `web-home.jpg` | Sections arranged in Admin → Settings → Website & pages (`design/site-layout.js`): hero, trust, strip, places, featured, pillars, why, deals (countdown), stats, how, quote. |
| Programmes | `#/programs` | `web-programs.jpg` | Filters: type, city, price, rating, length, more filters (level, style, kids, language, pickup, dates). "New" badge when no reviews. |
| Programme | `#/program/<id>` | `web-program-eg11.jpg` | Price/deal/deposit, next departures (seats, guaranteed, full → waitlist), child line, highlights, included/not, day-by-day timeline (time · length, note), guide, before-you-book (facts, pickups per city, cancellation, bring, FAQ), gallery, rating. |
| Destinations + AI city guide | `#/destinations` | `web-destinations-and-city-guide.jpg` | Cities, then the city guide (`TpExplore.dc.html` + `explore-kit.js`): interests, cards (ours first, AI suggestions marked), read more, listen, sources, ask AI, add to trip, trip tray → AI chat plan. |
| About, Guides, Journal, FAQ, Contact | `#/about` … | `web-*.jpg` | CMS-editable texts (`tour-strings.js`, Admin → Settings → Website). |
| AI chat (all pages) | — | — | `TpAi.dc.html`: Ask, Explore a city, Offers, Most booked, Cities, Price search; plan card → App or team. |
| Human chat (all pages) | — | — | `TpChat.dc.html` → Admin Messages. |

## Booking — `design/tourpass-booking.html` (`#/book/<id>`)
Steps 1–4: date & travellers → add-ons → traveller details → payment. Screenshot `booking-step1.jpg`. Rules in `tp-store.js` (`book`, `progx.quote`).

## Client app — `design/tourpass-app.html` (`#/app`)
Views: dash, trips (route map, progress, documents), program, book, pay, custom (trip builder), deals, vouchers, wallet, loyalty, invoices, messages, notif, profile. Screenshot `app-home.jpg`.

## Admin — `design/tourpass-admin.html` (`#/admin`)
| Group | Sections (screenshot `admin-<name>.jpg`) |
|---|---|
| Operate | Overview, Bookings, Programmes (+ editor: `admin-programme-editor.jpg`), Deals & vouchers, Customers |
| Website | Places & destinations |
| Money | Payments, Invoices, Reports |
| Engage | Reviews, Messages, AI chats, Broadcasts, Loyalty |
| Growth | Visitors, Campaigns |
| People | Agents (applications, commissions, payouts), Team (staff, roles, permissions) |
| System | Settings: website & pages, booking & payment texts, places, app texts, agents programme & rules, staff, roles, AI, WhatsApp |

### Programme editor tabs
What travellers see: Basics, Content, Day by day (each day: label, title, text + optional place, start time, length, why it's worth it, things to do), Photos ·
Selling: Departures & seats, Price & deal, Add-ons · Details: Route, Policies & info (meeting, pickups per city, group & **guide**, languages, level, bring, FAQ, cancellation) ·
More: SEO, Translations, Agents, History. Plus the "ready to publish" checklist, wizard for new programmes, schedule publishing, and the AI builder.
