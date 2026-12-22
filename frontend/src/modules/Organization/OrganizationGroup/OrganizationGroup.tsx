import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import FormInput from "../../../components/forms/FormInput";
import {
  organizationSchema,
  type OrganizationFormData,
} from "../../../components/forms/validate.schema";
import toast from "react-hot-toast";
import apiClient from "../../../services/apiClient";
import { getCountries, getStates } from "../../../services/location.service";
import { useAuth } from "@/context/useAuth";
import { getApiErrorMessage } from "@/utils/apiError";

const QUERY_KEY = ["organization-groups"];

type SavedOrganizationGroup = { id: number } & {
  [Field in keyof Omit<OrganizationFormData, "logo">]?: string | null;
};

const EMPTY_FORM: OrganizationFormData = {
  shortName: "",
  financialYear: "April - March",
  currency: "INR",
  companyName: "",
  cinNumber: "",
  panNumber: "",
  email: "",
  phoneNumber: "",
  website: "",
  address: "",
  state: "",
  country: "IN",
  pinCode: "",
};

const toFormValues = (saved: SavedOrganizationGroup): OrganizationFormData =>
  Object.fromEntries(
    Object.entries(EMPTY_FORM).map(([field, empty]) => [
      field,
      saved[field as keyof typeof EMPTY_FORM & keyof SavedOrganizationGroup] ?? empty,
    ]),
  ) as OrganizationFormData;

function OrganizationGroup() {
  const { hasPermission } = useAuth();
  const queryClient = useQueryClient();
  const { data: groups, isLoading } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const res = await apiClient.get<{ data: SavedOrganizationGroup[] }>(
        "/api/organization/org-group",
      );
      return res.data.data;
    },
    enabled: hasPermission("ORG_GROUP_VIEW"),
  });

  // A user belongs to one company; an administrator of several picks one
  const [selectedId, setSelectedId] = useState<number | "new" | null>(null);
  const current =
    selectedId === "new"
      ? undefined
      : (groups?.find((group) => group.id === selectedId) ?? groups?.[0]);
  const canCreate = hasPermission("ORG_GROUP_CREATE");
  const canSave = current ? hasPermission("ORG_GROUP_EDIT") : canCreate;

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<OrganizationFormData>({
    resolver: zodResolver(organizationSchema),
    defaultValues: EMPTY_FORM,
    values: current ? toFormValues(current) : EMPTY_FORM,
  });

  const onSave = async (data: OrganizationFormData) => {
    const url = "/api/organization/org-group";
    try {
      const res = current
        ? await apiClient.patch<{ data: SavedOrganizationGroup }>(`${url}/${current.id}`, data)
        : await apiClient.post<{ data: SavedOrganizationGroup }>(url, data);
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      setSelectedId(res.data.data.id);
      toast.success("Saved successfully");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to save"));
    }
  };

  const selectedCountry = useWatch({ name: "country", control });
  const countries = getCountries();
  const states = selectedCountry ? getStates(selectedCountry) : [];

  if (!hasPermission("ORG_GROUP_VIEW")) {
    return <p>You do not have permission to view the organization group.</p>;
  }

  if (isLoading) {
    return <div className="page-shell text-sm text-slate-500">Loading...</div>;
  }

  return (
    <form
      onSubmit={handleSubmit(onSave)}
      className="page-shell"
    >
      <div className="page-header">
        <div>
          <h2 className="page-title">Org Group — Company Master</h2>
          <p className="page-subtitle">
            Core company identity and registration details
          </p>
        </div>
        <div className="page-actions">
          {((groups?.length ?? 0) > 1 || selectedId === "new") && (
            <select
              aria-label="Company"
              value={selectedId === "new" ? "" : current?.id}
              onChange={(event) => setSelectedId(Number(event.target.value))}
              className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm"
            >
              {selectedId === "new" && <option value="">New company</option>}
              {groups?.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.companyName}
                </option>
              ))}
            </select>
          )}
          {canCreate && current && (
            <button
              type="button"
              onClick={() => setSelectedId("new")}
              className="h-10 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              New Company
            </button>
          )}
          {canSave && (
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-10 items-center gap-2 rounded-xl bg-[linear-gradient(#093055,#043793)] px-3 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50 sm:px-4"
            >
              <Save size={14} />
              <span>{isSubmitting ? "Saving..." : "Save Changes"}</span>
            </button>
          )}
        </div>
      </div>
      <fieldset
        disabled={!canSave}
        className="space-y-4 disabled:opacity-60 sm:space-y-6"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
          <div className="lg:col-span-4">
            <div className="section-card h-full">
              <h4 className="section-title text-[#043793]">Company Identity</h4>
              <div className="flex items-center justify-center my-4">
                <div className="flex justify-center items-center bg-[linear-gradient(#043793,#093055)] w-25 h-25 rounded-2xl">
                  <p className="flex text-center text-[#FFFFFF]">
                    {(current?.shortName || current?.companyName || "").slice(0, 2).toUpperCase()}
                  </p>
                </div>
              </div>
              <FormInput
                label="Short Name"
                placeholder="Enter short name"
                {...register("shortName")}
                error={errors.shortName?.message}
              />
              <FormInput
                label="Financial Year"
                readOnly
                {...register("financialYear")}
                error={errors.financialYear?.message}
              />
              <FormInput
                label="Base Currency"
                type="select"
                selectPlaceholder="Select base currency"
                options={[
                  { label: "INR - Indian Rupee", value: "INR" },
                  { label: "USD - US Dollar", value: "USD" },
                  { label: "EUR - Euro", value: "EUR" },
                  { label: "GBP - British Pound", value: "GBP" },
                  { label: "AED - UAE Dirham", value: "AED" },
                ]}
                {...register("currency")}
                error={errors.currency?.message}
              />
            </div>
          </div>
          <div className="lg:col-span-8">
            <div className="section-card h-full">
              <div className="flex flex-col gap-3">
                <p className="section-title text-[#043793]">Company Details</p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormInput
                    label="Company Name"
                    required
                    placeholder="Enter company name"
                    {...register("companyName")}
                    error={errors.companyName?.message}
                  />
                  <FormInput
                    label="CIN Number"
                    placeholder="U52110MH2008PTC185234"
                    {...register("cinNumber")}
                    error={errors.cinNumber?.message}
                  />

                  <FormInput
                    label="PAN Number"
                    required
                    placeholder="Enter PAN number"
                    {...register("panNumber")}
                    error={errors.panNumber?.message}
                  />
                  <FormInput
                    label="Email Address"
                    type="email"
                    placeholder="Enter email address"
                    {...register("email")}
                    error={errors.email?.message}
                  />
                  <FormInput
                    label="Phone Number"
                    placeholder="Enter phone number"
                    {...register("phoneNumber")}
                    error={errors.phoneNumber?.message}
                  />
                  <FormInput
                    label="Website"
                    placeholder="Enter website"
                    {...register("website")}
                    error={errors.website?.message}
                  />
                </div>
                <div className="grid grid-cols-1">
                  <FormInput
                    label="Registered Address"
                    type="textarea"
                    required
                    placeholder="Enter registered address"
                    {...register("address")}
                    error={errors.address?.message}
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormInput
                    label="State"
                    type="select"
                    selectPlaceholder="Select state"
                    options={states.map((s) => ({
                      label: s.name,
                      value: s.isoCode,
                    }))}
                    {...register("state")}
                    error={errors.state?.message}
                  />
                  <FormInput
                    label="Country"
                    type="select"
                    selectPlaceholder="Select country"
                    options={countries.map((c) => ({
                      label: c.name,
                      value: c.isoCode,
                    }))}
                    {...register("country")}
                    error={errors.country?.message}
                  />
                  <FormInput
                    label="Pin Code"
                    placeholder="Enter pin code"
                    {...register("pinCode")}
                    error={errors.pinCode?.message}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </fieldset>
    </form>
  );
}

export default OrganizationGroup;
