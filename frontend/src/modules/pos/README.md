# POS folder structure

The POS shares its login, users and database with the ERP. Folders follow the POS menu.

## Where a new screen goes

Example: GSTIN in the Admin menu.

| What | Where |
|---|---|
| Pages, API hooks | `frontend/src/modules/pos/admin/gstin/` |
| Page address | `frontend/src/routes/PosRoutes.tsx` |
| Menu item | `frontend/src/config/posNavigation.ts` |
| API address | `backend/src/routes/pos/admin/gstin.routes.ts`, added to `backend/src/routes/pos/index.ts` |
| Request handling | `backend/src/controllers/pos/admin/gstin.controller.ts` |
| Business rules | `backend/src/services/pos/admin/gstin.service.ts` |
| Input checks | `backend/src/validations/pos/admin/gstin.validation.ts` |
| Tests | `backend/tests/pos/admin/gstin.test.ts` |

Use `admin/organisation` as the example to copy.

## Rules

1. Used by one screen: keep it in that screen's folder.
2. Used by several POS screens: `modules/pos/components/`.
3. Used by the ERP and the POS: `components/shared/` or `components/forms/`.
4. POS and ERP pages do not import from each other's folders.
5. Every POS API needs `authMiddleware` and `authorize`.
