import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Info, Upload } from "lucide-react";
import toast from "react-hot-toast";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { z } from "zod";
import FormInput from "@/components/forms/FormInput";
import PageLoader from "@/components/shared/PageLoader";
import { useAuth } from "@/context/useAuth";
import { getApiErrorMessage, type ApiErrorPayload } from "@/utils/apiError";
import PosCard from "../../components/PosCard";
import {
  INDIAN_STATES,
  MONTHS,
  useLogo,
  useOrganisation,
  useSaveLogo,
  useSaveOrganisation,
  type Organisation,
} from "./organisation.api";
import SubscriptionCard from "./SubscriptionCard";

const VIEW_PATH = "/pos/admin/organisation";
const MAX_LOGO_BYTES = 500 * 1024;

const required = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

// The same rules are checked again on the server
const schema = z.object({
  legalName: required("Legal name", 150),
  tradeName: z.string().trim().max(150, "Trade name must be at most 150 characters"),
  pan: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{5}\d{4}[A-Z]$/, "PAN must be 10 characters, like AAAAA9999A"),
  contactEmail: required("Contact email", 200).pipe(z.email("Contact email is not valid")),
  contactPhone: z
    .string()
    .transform((value) => value.replace(/[\s-]/g, "").replace(/^\+91/, ""))
    .refine(
      (value) => /^[6-9]\d{9}$/.test(value),
      "Contact phone must be a 10-digit mobile number",
    ),
  financialYearStartMonth: z.string().min(1, "Financial year start is required"),
  addressLine1: required("Address line 1", 200),
  addressLine2: z.string().trim().max(200, "Address line 2 must be at most 200 characters"),
  city: required("City", 100),
  state: z.string().min(1, "State is required"),
  pinCode: z.string().trim().regex(/^[1-9]\d{5}$/, "PIN code must have 6 digits"),
});

type FormValues = z.infer<typeof schema>;
const FIELDS = Object.keys(schema.shape) as (keyof FormValues)[];

const logoProblem = (file: File): string | null => {
  if (file.type !== "image/png" && file.type !== "image/jpeg") return "Choose a PNG or JPG image.";
  return file.size > MAX_LOGO_BYTES ? "The logo must be 500 KB or smaller." : null;
};

function OrganisationForm({ organisation }: { organisation: Organisation }) {
  const navigate = useNavigate();
  const saveOrganisation = useSaveOrganisation();
  const saveLogo = useSaveLogo();
  const { data: savedLogo } = useLogo(organisation.logoUpdatedAt);
  const [logo, setLogo] = useState<{ file: File; preview: string } | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      legalName: organisation.legalName,
      tradeName: organisation.tradeName ?? "",
      pan: organisation.pan,
      contactEmail: organisation.contactEmail,
      contactPhone: organisation.contactPhone,
      financialYearStartMonth: String(organisation.financialYearStartMonth),
      addressLine1: organisation.addressLine1,
      addressLine2: organisation.addressLine2 ?? "",
      city: organisation.city ?? "",
      state: organisation.state,
      pinCode: organisation.pinCode,
    },
  });

  // Frees the previous preview when another file is chosen or the page closes
  useEffect(() => () => {
    if (logo) URL.revokeObjectURL(logo.preview);
  }, [logo]);

  const chooseLogo = (file: File | undefined) => {
    if (!file) return;
    const problem = logoProblem(file);
    setLogoError(problem);
    setLogo(problem ? null : { file, preview: URL.createObjectURL(file) });
  };

  const onSave = async (values: FormValues) => {
    try {
      await saveOrganisation.mutateAsync({
        ...values,
        financialYearStartMonth: Number(values.financialYearStartMonth),
      });
    } catch (error) {
      const data = (error as { response?: { data?: ApiErrorPayload } }).response?.data;
      for (const field of FIELDS) {
        const message = data?.errors?.[field]?.[0];
        if (message) setError(field, { message });
      }
      toast.error(getApiErrorMessage(error, "The organisation could not be saved"));
      return;
    }
    if (logo) {
      try {
        await saveLogo.mutateAsync(logo.file);
      } catch (error) {
        const reason = getApiErrorMessage(error, "Please try again.");
        setLogoError(`Your details were saved, but the logo was not. ${reason}`);
        return;
      }
    }
    toast.success("Organisation saved");
    navigate(VIEW_PATH);
  };

  const field = (name: keyof FormValues, label: string) => ({
    label,
    "aria-label": label,
    error: errors[name]?.message,
    ...register(name),
  });
  const locked = organisation.identityLocked;
  const lockedHint = "Locked because a GSTIN is registered";
  const logoImage = logo?.preview ?? savedLogo;

  return (
    <form onSubmit={handleSubmit(onSave)} noValidate className="page-shell">
      <div className="page-header">
        <div className="flex items-start gap-3">
          <Link to={VIEW_PATH} aria-label="Back to organisation" className="mt-1 text-slate-500">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="page-title">Edit organisation</h1>
            <p className="page-subtitle">Changes print on new invoices and labels from now on.</p>
          </div>
        </div>
        <div className="page-actions">
          <Link
            to={VIEW_PATH}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-[#155DFC] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0f4bd0] disabled:opacity-60"
          >
            {isSubmitting ? "Saving..." : "Save changes"}
          </button>
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-4">
          <PosCard title="Business details">
            <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
              <FormInput
                {...field("legalName", "Legal name")}
                required
                readOnly={locked}
                hint={locked ? lockedHint : "As printed on the PAN card"}
              />
              <FormInput {...field("tradeName", "Trade name")} hint="Shown on the bill header" />
              <FormInput
                {...field("pan", "PAN")}
                required
                readOnly={locked}
                hint={locked ? lockedHint : "10 characters, like AAAAA9999A"}
              />
              <FormInput
                {...field("financialYearStartMonth", "Financial year starts")}
                type="select"
                required
                options={MONTHS.map((label, index) => ({ label, value: String(index + 1) }))}
                hint="Document numbers restart each year"
              />
              <FormInput {...field("contactEmail", "Contact email")} type="email" required />
              <FormInput {...field("contactPhone", "Contact phone")} inputMode="tel" required />
              <FormInput label="Time zone" aria-label="Time zone" value="IST (UTC+05:30)" disabled />
              <FormInput label="Currency" aria-label="Currency" value="INR (₹)" disabled />
            </div>
          </PosCard>

          <PosCard title="Registered address">
            <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
              <FormInput {...field("addressLine1", "Address line 1")} required />
              <FormInput {...field("addressLine2", "Address line 2")} />
              <FormInput {...field("city", "City")} required />
              <FormInput
                {...field("state", "State")}
                type="select"
                required
                options={INDIAN_STATES.map(({ name, isoCode }) => ({ label: name, value: isoCode }))}
              />
              <FormInput {...field("pinCode", "PIN code")} inputMode="numeric" required />
            </div>
          </PosCard>
        </div>

        <div className="space-y-4">
          <PosCard title="Logo">
            <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 p-3 text-center text-sm text-slate-600 focus-within:border-[#155DFC] hover:bg-slate-50">
              {logoImage ? (
                <img src={logoImage} alt="Organisation logo" className="max-h-20 max-w-full object-contain" />
              ) : (
                <Upload size={18} />
              )}
              <span className="font-semibold text-[#155DFC]">
                {logoImage ? "Choose another logo" : "Choose a logo"}
              </span>
              <span className="text-xs text-slate-500">PNG or JPG, up to 500 KB</span>
              <input
                type="file"
                aria-label="Logo"
                accept="image/png,image/jpeg"
                className="sr-only"
                onChange={(event) => {
                  chooseLogo(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
            {logoError && (
              <p role="alert" className="mt-2 text-xs text-red-600">
                {logoError}
              </p>
            )}
          </PosCard>

          <SubscriptionCard organisation={organisation} />

          {!organisation.profileComplete && (
            <p className="flex gap-2 rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs text-[#043793]">
              <Info size={14} className="mt-0.5 shrink-0" />
              Legal name, PAN and address must be saved before you can add a store.
            </p>
          )}
        </div>
      </div>
    </form>
  );
}

export default function OrganisationEdit() {
  const { hasPermission } = useAuth();
  const { data: organisation, isPending, isFetchedAfterMount } = useOrganisation();

  if (!hasPermission("ORG_GROUP_EDIT")) return <Navigate to={VIEW_PATH} replace />;
  // The form starts from the latest saved values, not from an older copy
  if (isPending || !isFetchedAfterMount) return <PageLoader />;
  return organisation ? <OrganisationForm organisation={organisation} /> : null;
}
