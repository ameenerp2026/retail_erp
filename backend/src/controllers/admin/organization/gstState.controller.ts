import { Request, Response } from "express";
import type { AuthRequest } from "../../../middleware/auth.middleware.js";
import {
  getGstStateTable,
  getGstStateStats,
  getGstStateOptions,
  getGstStateById,
  getLinkedStoresByState as fetchLinkedStores,
  updateGstState,
  syncGstStates,
  exportGstStatesCsv,
} from "../../../services/admin/organization/gstState.service.js";

function parseStateId(raw: string | string[] | undefined): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function getGstStateTableHandler(req: Request, res: Response) {
  try {
    const rows = await getGstStateTable((req as AuthRequest).user!.id);
    res.status(200).json({ data: rows });
  } catch (err) {
    console.error("[gstState.controller] getGstStateTableHandler failed:", err);
    res.status(500).json({ error: "Failed to fetch GST state details." });
  }
}

export async function getGstStateStatsHandler(req: Request, res: Response) {
  try {
    const stats = await getGstStateStats((req as AuthRequest).user!.id);
    res.status(200).json({ data: stats });
  } catch (err) {
    console.error("[gstState.controller] getGstStateStatsHandler failed:", err);
    res.status(500).json({ error: "Failed to fetch GST state stats." });
  }
}

// Lightweight list for dropdowns (id, code, isoCode, name only)
export async function getGstStateOptionsHandler(req: Request, res: Response) {
  try {
    const options = await getGstStateOptions();
    res.status(200).json({ data: options });
  } catch (err) {
    console.error("[gstState.controller] getGstStateOptionsHandler failed:", err);
    res.status(500).json({ error: "Failed to fetch GST state options." });
  }
}

// POST /api/gst-states/sync
export async function syncGstStatesHandler(req: Request, res: Response) {
  try {
    const userId = (req as AuthRequest).user!.id;
    const result = await syncGstStates(userId);
    res.status(200).json({
      message: `Synced ${result.synced} GST states successfully.`,
      data: result,
    });
  } catch (err) {
    console.error("[gstState.controller] syncGstStatesHandler failed:", err);
    res.status(500).json({ error: "Failed to sync GST state database." });
  }
}

// GET /api/gst-states/export
export async function exportGstStatesHandler(req: Request, res: Response) {
  try {
    const csv = await exportGstStatesCsv((req as AuthRequest).user!.id);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="gst-states.csv"');
    res.status(200).send(csv);
  } catch (err) {
    console.error("[gstState.controller] exportGstStatesHandler failed:", err);
    res.status(500).json({ error: "Failed to export GST state details." });
  }
}

// Used by the per-state edit view to load current toggle values
export async function getGstStateByIdHandler(req: Request, res: Response) {
  try {
    const id = parseStateId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid state id." });
    }

    const state = await getGstStateById(id, (req as AuthRequest).user!.id);

    if (!state) {
      return res.status(404).json({ error: "GST state not found." });
    }

    res.status(200).json({ data: state });
  } catch (err) {
    console.error("[gstState.controller] getGstStateByIdHandler failed:", err);
    res.status(500).json({ error: "Failed to fetch GST state." });
  }
}

// Used by the per-state edit view to load linked stores
export async function getLinkedStoresByState(req: Request, res: Response) {
  try {
    const id = parseStateId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid state id." });
    }

    const linkedStores = await fetchLinkedStores(id, (req as AuthRequest).user!.id);
    res.status(200).json({ data: linkedStores });
  } catch (err) {
    console.error("[gstState.controller] getLinkedStoresByState failed:", err);
    res.status(500).json({ error: "Failed to fetch linked stores." });
  }
}

// Saves toggle changes from the edit view
export async function updateGstStateHandler(req: Request, res: Response) {
  try {
    const id = parseStateId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "Invalid state id." });
    }

    const updatedById = (req as AuthRequest).user!.id;
    const { igstEnabled, cgstSgstEnabled } = req.body ?? {};

    const updated = await updateGstState(id, {
      igstEnabled,
      cgstSgstEnabled,
      updatedById,
    });

    res.status(200).json({ data: updated });
  } catch (err: any) {
    if (err?.statusCode === 404 || err?.statusCode === 400) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error("[gstState.controller] updateGstStateHandler failed:", err);
    res.status(500).json({ error: "Failed to update GST state." });
  }
}
