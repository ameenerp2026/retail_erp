import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/services/apiClient";
import { getStates } from "@/services/location.service";

const URL = "/api/pos/organisation";
const QUERY_KEY = ["pos", "organisation"];

export type OrganisationGstin = {
  id: number;
  gstin: string;
  state: string;
  registrationType: string;
  status: string;
  locationCount: number;
};

export type OrganisationActivity = {
  id: number;
  userName: string | null;
  description: string | null;
  changes: { field: string; before: string | null; after: string | null }[] | null;
  createdAt: string;
};

export type OrganisationInput = {
  legalName: string;
  tradeName: string | null;
  pan: string;
  contactEmail: string;
  contactPhone: string;
  financialYearStartMonth: number;
  addressLine1: string;
  addressLine2: string | null;
  city: string | null;
  state: string;
  pinCode: string;
};

export type Organisation = OrganisationInput & {
  createdAt: string;
  logoUpdatedAt: string | null;
  planName: string | null;
  storeLimit: number | null;
  activeStores: number;
  identityLocked: boolean;
  profileComplete: boolean;
  gstins: OrganisationGstin[];
  activity: OrganisationActivity[];
};

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const INDIAN_STATES = getStates("IN");

export const stateName = (code: string) =>
  INDIAN_STATES.find(({ isoCode }) => isoCode === code)?.name ?? code;

/** The ERP can change the same record, so it is read again on every visit. */
export const useOrganisation = () =>
  useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => (await apiClient.get<{ data: Organisation }>(URL)).data.data,
    staleTime: 0,
  });

const readAsDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error("The logo could not be read"));
    reader.readAsDataURL(blob);
  });

/** The image needs the login token, so a plain image address does not work. */
export const useLogo = (updatedAt: string | null | undefined) =>
  useQuery({
    queryKey: [...QUERY_KEY, "logo", updatedAt],
    queryFn: async () =>
      readAsDataUrl((await apiClient.get<Blob>(`${URL}/logo`, { responseType: "blob" })).data),
    enabled: Boolean(updatedAt),
    staleTime: Infinity,
  });

export const useSaveOrganisation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: OrganisationInput) => apiClient.patch(URL, input),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ["organization-groups"] }),
      ]),
  });
};

export const useSaveLogo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) =>
      apiClient.put(`${URL}/logo`, file, { headers: { "Content-Type": file.type } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
  });
};
