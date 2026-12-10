# BiteCraft Documentation

<p align="center"><img src="assets/bitecraft-logo-640.webp" alt="BiteCraft logo" width="360"></p>

> **Don't Just Eat. Create Your Own Bite.**

BiteCraft is a restaurant website where customers order food, build their own burgers and pizzas in 3D studios, name and save those creations, and share them with a community.

**Project status: planning. No application code exists yet.** Every feature in this package is a specification, not a description of working software.

## Documentation index

| # | Document | What it answers | Main readers |
|---|----------|-----------------|--------------|
| 1 | [README](README.md) | Where do I start? | Everyone |
| 2 | [Brand Guidelines](BRAND_GUIDELINES.md) | How does BiteCraft look and sound? | Design, content |
| 3 | [Product Requirements](PRODUCT_REQUIREMENTS.md) | What are we building? | Product, dev, QA |
| 4 | [UI/UX Guidelines](UI_UX_GUIDELINES.md) | What is on each page and how does it behave? | Design, frontend |
| 5 | [User Flows](USER_FLOWS.md) | How do users get things done? | Product, design, QA |
| 6 | [Technical Architecture](TECHNICAL_ARCHITECTURE.md) | How is the code organized? | Developers |
| 7 | [Components](COMPONENTS_DOCUMENTATION.md) | Which components exist and what are their props? | Frontend |
| 8 | [Burger Studio](BURGER_STUDIO_SPECIFICATION.md) | How does the 3D burger builder work? | Frontend, 3D artist |
| 9 | [Pizza Studio](PIZZA_STUDIO_SPECIFICATION.md) | How does the 3D pizza builder work? | Frontend, 3D artist |
| 10 | [Community](COMMUNITY_SPECIFICATION.md) | How do publishing, likes and comments work? | Product, dev |
| 11 | [Database Design](DATABASE_DESIGN.md) | How will data be stored later? | Backend (future) |
| 12 | [API Specification](API_SPECIFICATION.md) | What will the server expose later? | Backend (future) |
| 13 | [Bilingual System](BILINGUAL_SYSTEM.md) | How do English and Arabic work? | Frontend, content |
| 14 | [Development Roadmap](DEVELOPMENT_ROADMAP.md) | In what order do we build? | Everyone |
| 15 | [Testing Checklist](TESTING_CHECKLIST.md) | How do we know it works? | QA, dev |

**New developer path:** 3 → 6 → 14 → 7, then the specification for the feature you are building.

## Scope labels

| Label | Meaning |
|-------|---------|
| **MVP** | Part of the first, frontend-only release |
| **Future** | Needs a backend or is deliberately postponed |

## What the MVP can and cannot do

| Area | MVP (frontend only) | Future (with backend) |
|------|--------------------|-----------------------|
| Data | Static catalog files and LocalStorage | Database and API |
| Accounts | Local profile (name only, **no password**) | Registration and sign-in |
| Community | Demo posts plus your own, **visible only in your browser** | Shared between all users |
| Checkout | Simulated order. **Nothing reaches a kitchen and no money moves** | Real orders and payments |
| Admin | Not included | Dashboard |

## Assumptions to confirm

These were not part of the brief. Change them early if they are wrong.

| Assumption | Value used in the docs | Where to change it |
|------------|------------------------|--------------------|
| Currency | Egyptian Pound (EGP), stored as integer piastres | `src/config/commerce.js` |
| Tax rate | 14%, added on top of menu prices (**placeholder, confirm with an accountant**) | same |
| Delivery fee | 30.00 EGP, flat | same |
| Menu items, ingredients and prices | Sample data | `src/data/` |
| Build tool | Vite | [Architecture](TECHNICAL_ARCHITECTURE.md) |
| Arabic style | Modern Standard Arabic, friendly tone | [Bilingual System](BILINGUAL_SYSTEM.md) |

## Open items

1. **Vector logo.** The supplied logo is a raster image. A designer should provide SVG masters, a small icon mark and an Arabic lockup. See [Brand Guidelines](BRAND_GUIDELINES.md#3-logo).
2. **Real menu and prices.**
3. **3D models.** None exist yet. The studios start with simple generated shapes.
4. **Legal pages** (privacy, terms) need reviewed text before a public launch.

## Naming conventions

| Item | Convention | Example |
|------|-----------|---------|
| React components and their files | PascalCase | `ProductCard.jsx` |
| Hooks | `use` + camelCase | `useCart.js` |
| Other JS files, variables, functions | camelCase | `pricing.js`, `calculatePrice` |
| IDs and URL slugs | kebab-case | `beef-patty` |
| Translation keys | dot.separated camelCase | `cart.empty.title` |
| LocalStorage keys | `bitecraft.v1.<name>` | `bitecraft.v1.cart` |
| Database tables and columns | snake_case | `community_posts` |
| Money | integer piastres, suffix `Minor` | `priceMinor: 12000` = 120.00 EGP |

The database entities named in the brief (`Custom_Burgers`, `Order_Items`, and so on) are written in lowercase in SQL (`custom_burgers`, `order_items`).

## Glossary

| Term | Meaning |
|------|---------|
| Product | A fixed menu item |
| Ingredient | A part that can be used in a studio |
| Recipe | The data describing one custom burger or pizza |
| Creation | A recipe that has been named and saved |
| Post | A published creation in the community |
| Remix | Opening someone's recipe in a studio and changing it |
