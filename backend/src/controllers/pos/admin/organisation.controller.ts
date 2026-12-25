import type { Request, Response } from "express";
import {
  getLogo,
  getOrganisation,
  saveLogo,
  updateOrganisation,
} from "../../../services/pos/admin/organisation.service.js";
import { parseInput, sendError } from "../../../utils/apiError.js";
import { organisationSchema } from "../../../validations/pos/admin/organisation.validation.js";

export const getOrganisationController = async (req: Request, res: Response) => {
  try {
    res.json({ data: await getOrganisation(req.user!.id) });
  } catch (error) {
    sendError(res, error);
  }
};

export const updateOrganisationController = async (req: Request, res: Response) => {
  try {
    const input = parseInput(organisationSchema, req.body);
    res.json({ message: "Organisation saved", data: await updateOrganisation(req.user!.id, input) });
  } catch (error) {
    sendError(res, error);
  }
};

export const getLogoController = async (req: Request, res: Response) => {
  try {
    const logo = await getLogo(req.user!.id);
    res.type(logo.contentType).set("Cache-Control", "private, no-cache").send(Buffer.from(logo.data));
  } catch (error) {
    sendError(res, error);
  }
};

export const saveLogoController = async (req: Request, res: Response) => {
  try {
    await saveLogo(req.user!.id, req.body);
    res.json({ message: "Logo saved" });
  } catch (error) {
    sendError(res, error);
  }
};
