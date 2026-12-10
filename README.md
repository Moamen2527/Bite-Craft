# BiteCraft — Interactive 3D Food Studio, AR & Ordering Platform

**BiteCraft** is a bilingual (English / Arabic RTL) craft burger & wood-fired pizza ordering platform featuring real-time 3D food customization, **Made with AR** (`<model-viewer>` WebXR / Quick Look / Scene Viewer), a server-side **BiteCraft AI Chef** powered by `@google/genai`, a **Creator Community**, and a full RBAC **Admin Control Center** backed by PostgreSQL (Cloud SQL + Drizzle ORM).

## Key Features

- **Photorealistic 3D Burger Studio (`/studio/burger`)**:
  - 4 sizes (`Regular`, `Large`, `Double`, `Triple`), 8 artisan buns, 9 proteins, 10 melted cheeses, 13 fresh vegetables, 13 sauces, and 8 gourmet extras.
  - Real-time Three.js PBR engine (`RoomEnvironment`, organic sculpted geometry, toasted crumb/grill/melted-cheese textures, camera presets, zoom controls, exploded layer view, snapshot export, and dynamic `.glb` override).
- **Photorealistic 3D Pizza Studio (`/studio/pizza`)**:
  - 5 sizes (`10"`–`18"`), 10 dough/crust styles, 6 crust finishes, 10 sauces + intensity, 14 cheeses + level, 13 meats, 21 veggies, 12 premium toppings, 6 final seasonings, and **Whole / Half & Half / Quarter (Q1–Q4)** placement.
- **Made with AR**: Exports customized 3D creations on the fly into binary `.glb` inside `<model-viewer>` for tabletop AR placement and shareable AR links.
- **BiteCraft AI Chef**: Bilingual culinary assistant grounded in the live database catalog & allergen tables, returning verified studio blueprints with one-click **Apply to 3D Studio** and Web Speech API voice support.
- **Full Storefront & Menu (`/menu`)**: 51+ seeded menu products across Burgers, Pizza, Fries, Mozzarella Sticks, Sides, Extras, Drinks, Desserts, and Combos with EGP pricing, VAT calculation, coupons (`CRAFT15`), Cash on Delivery / Paymob checkout, and Google/local auth.
- **Admin Control Center (`/admin`)**: Orders dispatch, menu CRUD, Studio Ingredients & Allergens manager, 3D `.glb` Model Asset uploader, AI Chef conversation logs, inventory movements, CMS, coupons, RBAC staff, and audit trails.

## Environment Variables

See `.env.example` for optional integrations (`GEMINI_API_KEY`, `CLOUD_SQL_*` / `DATABASE_URL`, `PAYMOB_*`, `SMTP_*`).
If `GEMINI_API_KEY` is configured in AI Studio Secrets, the BiteCraft AI Chef responds live via `@google/genai`.

## Development & Verification

```bash
npm run dev          # Express + Vite middleware on port 3000
npm run test:pricing # Node native unit tests (src/lib/pricing.test.ts)
npm run build        # Production Vite bundle
```

See `/docs/3D-ASSET-PIPELINE.md` for details on upgrading individual studio ingredients with external `.glb` 3D assets.
