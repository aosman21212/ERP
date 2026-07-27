"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Account, Partner } from "@/lib/types";
import { money } from "@/lib/format";
import { ErrorBox, Modal } from "@/components/ui";
import { HelpLabel } from "@/components/OdooForm";

type ContactForm = {
  key: string;
  name: string;
  type: string;
  email: string;
  phone: string;
  street: string;
  city: string;
};

type BankForm = {
  key: string;
  accountNumber: string;
  bankName: string;
  sendMoney: boolean;
};

const uid = () => Math.random().toString(36).slice(2);

function emptyPartner(defaults?: Partial<Partner>): Partner {
  return {
    id: 0,
    name: "",
    company: true,
    customer: defaults?.customer ?? false,
    vendor: defaults?.vendor ?? false,
    englishName: "",
    email: "",
    phone: "",
    mobile: "",
    website: "",
    street: "",
    neighborhood: "",
    city: "",
    state: "",
    zip: "",
    country: "",
    buildingNumber: "",
    plotIdentification: "",
    commercialRegistration: "",
    vat: "",
    language: "English (US)",
    tags: "",
    partnerRevenueType: "",
    salesperson: "",
    salesTeam: "Sales",
    paymentTermId: undefined,
    pricelist: "Public Pricelist (SAR)",
    buyer: "",
    purchasePaymentTermId: undefined,
    receiptReminder: false,
    supplierCurrency: "SAR",
    fiscalPositionId: undefined,
    creditLimit: 0,
    companyId: "",
    reference: "",
    companyName: "YourCompany",
    industry: "",
    customerLocation: "Partner Locations/Customers",
    supplierLocation: "Partner Locations/Vendors",
    einvoiceFormat: "",
    accountReceivableId: undefined,
    accountPayableId: undefined,
    notes: "",
    saleOrderWarning: "",
    contacts: [],
    bankAccounts: [],
  };
}

interface Props {
  open: boolean;
  onClose: () => void;
  initial?: Partner | null;
  defaults?: Partial<Partner>;
  title?: string;
}

export default function PartnerForm({ open, onClose, initial = null, defaults, title }: Props) {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"contacts" | "sales" | "accounting" | "notes">("contacts");
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<Partner>(emptyPartner(defaults));
  const [contacts, setContacts] = useState<ContactForm[]>([]);
  const [banks, setBanks] = useState<BankForm[]>([]);

  const { data: paymentTerms } = useQuery({
    queryKey: ["payment-terms"],
    queryFn: () => api<{ id: number; name: string }[]>("/api/config/payment-terms"),
  });
  const { data: fiscalPositions } = useQuery({
    queryKey: ["fiscal-positions"],
    queryFn: () => api<{ id: number; name: string }[]>("/api/config/fiscal-positions"),
  });
  const { data: accounts } = useQuery({
    queryKey: ["accounts"],
    queryFn: () => api<Account[]>("/api/accounts"),
  });

  useEffect(() => {
    if (!open) return;
    setTab("contacts");
    setError(null);
    if (initial) {
      setForm({ ...emptyPartner(defaults), ...initial });
      setContacts(
        (initial.contacts || []).map((c) => ({
          key: uid(),
          name: c.name || "",
          type: c.type || "Contact",
          email: c.email || "",
          phone: c.phone || "",
          street: c.street || "",
          city: c.city || "",
        }))
      );
      setBanks(
        (initial.bankAccounts || []).map((b) => ({
          key: uid(),
          accountNumber: b.accountNumber || "",
          bankName: b.bankName || "",
          sendMoney: !!b.sendMoney,
        }))
      );
    } else {
      setForm(emptyPartner(defaults));
      setContacts([]);
      setBanks([]);
    }
  }, [open, initial, defaults]);

  const save = useMutation({
    mutationFn: () => {
      const body = {
        ...form,
        paymentTermId: form.paymentTermId || null,
        purchasePaymentTermId: form.purchasePaymentTermId || null,
        fiscalPositionId: form.fiscalPositionId || null,
        accountReceivableId: form.accountReceivableId || null,
        accountPayableId: form.accountPayableId || null,
        contacts: contacts
          .filter((c) => c.name.trim())
          .map((c) => ({
            name: c.name,
            type: c.type,
            email: c.email || null,
            phone: c.phone || null,
            street: c.street || null,
            city: c.city || null,
          })),
        bankAccounts: banks
          .filter((b) => b.accountNumber.trim())
          .map((b) => ({
            accountNumber: b.accountNumber,
            bankName: b.bankName || null,
            sendMoney: b.sendMoney,
          })),
      };
      return form.id
        ? api<Partner>(`/api/partners/${form.id}`, { method: "PUT", body: JSON.stringify(body) })
        : api<Partner>("/api/partners", { method: "POST", body: JSON.stringify(body) });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["partners"] });
      onClose();
    },
    onError: (e: any) => setError(e.message),
  });

  const receivableAccounts = (accounts || []).filter(
    (a) => a.type === "Receivable" || a.code === "121000"
  );
  const payableAccounts = (accounts || []).filter(
    (a) => a.type === "Payable" || a.code === "211000"
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title || (form.id ? "Edit Partner" : "New Partner")}
      wide
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.name.trim()) {
            setError("Name is required");
            return;
          }
          save.mutate();
        }}
      >
        {error && <ErrorBox message={error} />}

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={!form.company}
                  onChange={() => setForm({ ...form, company: false })}
                />
                Individual
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={!!form.company}
                  onChange={() => setForm({ ...form, company: true })}
                />
                Company
              </label>
            </div>
            <input
              className="input text-xl font-medium"
              placeholder="e.g. Lumber Inc"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <div className="flex gap-6">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.customer}
                  onChange={(e) => setForm({ ...form, customer: e.target.checked })}
                />
                Customer
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.vendor}
                  onChange={(e) => setForm({ ...form, vendor: e.target.checked })}
                />
                Vendor
              </label>
            </div>
          </div>
          <div className="flex h-24 w-24 items-center justify-center rounded-md border border-dashed border-gray-300 bg-gray-50 text-xs text-gray-400">
            + Photo
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-3">
            <div>
              <HelpLabel>English Name</HelpLabel>
              <input
                className="input"
                value={form.englishName || ""}
                onChange={(e) => setForm({ ...form, englishName: e.target.value })}
              />
            </div>
            <div className="space-y-2 rounded-md border border-gray-100 p-3">
              <div className="text-xs font-semibold uppercase text-gray-500">Address</div>
              {(
                [
                  ["street", "Street"],
                  ["neighborhood", "Neighborhood"],
                  ["city", "City"],
                  ["state", "State"],
                  ["zip", "ZIP"],
                  ["country", "Country"],
                  ["buildingNumber", "Building Number"],
                  ["plotIdentification", "Plot Identification"],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="grid grid-cols-[140px_1fr] items-center gap-2">
                  <span className="text-xs text-gray-500">{label}</span>
                  <input
                    className="input"
                    value={(form as any)[key] || ""}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  />
                </div>
              ))}
            </div>
            <div>
              <HelpLabel>Commercial Registration No.</HelpLabel>
              <input
                className="input"
                value={form.commercialRegistration || ""}
                onChange={(e) => setForm({ ...form, commercialRegistration: e.target.value })}
              />
            </div>
            <div>
              <HelpLabel>Tax ID</HelpLabel>
              <input
                className="input"
                placeholder="e.g. BE0477472701"
                value={form.vat || ""}
                onChange={(e) => setForm({ ...form, vat: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="label">Phone</label>
              <input
                className="input"
                value={form.phone || ""}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Mobile</label>
              <input
                className="input"
                value={form.mobile || ""}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Email</label>
              <input
                className="input"
                type="email"
                value={form.email || ""}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Website</label>
              <input
                className="input"
                placeholder="e.g. https://www.odoo.com"
                value={form.website || ""}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Language</label>
              <select
                className="input"
                value={form.language || "English (US)"}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
              >
                <option>English (US)</option>
                <option>Arabic</option>
                <option>French</option>
              </select>
            </div>
            <div>
              <label className="label">Tags</label>
              <input
                className="input"
                placeholder="e.g. B2B, VIP, Consulting"
                value={form.tags || ""}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
              />
            </div>
            <div>
              <HelpLabel>Partner Revenue Type</HelpLabel>
              <select
                className="input"
                value={form.partnerRevenueType || ""}
                onChange={(e) => setForm({ ...form, partnerRevenueType: e.target.value })}
              >
                <option value="">—</option>
                <option value="B2B">B2B</option>
                <option value="B2C">B2C</option>
                <option value="Government">Government</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex gap-4 border-b text-sm">
          {(
            [
              ["contacts", "Contacts & Addresses"],
              ["sales", "Sales & Purchase"],
              ["accounting", "Accounting"],
              ["notes", "Internal Notes"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={`pb-2 ${
                tab === k ? "border-b-2 border-brand font-medium text-brand" : "text-gray-500"
              }`}
              onClick={() => setTab(k)}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "contacts" && (
          <div className="space-y-3">
            {contacts.map((c, idx) => (
              <div key={c.key} className="grid grid-cols-12 gap-2 rounded-md border border-gray-100 p-3">
                <input
                  className="input col-span-3"
                  placeholder="Name"
                  value={c.name}
                  onChange={(e) =>
                    setContacts((rows) =>
                      rows.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r))
                    )
                  }
                />
                <select
                  className="input col-span-2"
                  value={c.type}
                  onChange={(e) =>
                    setContacts((rows) =>
                      rows.map((r, i) => (i === idx ? { ...r, type: e.target.value } : r))
                    )
                  }
                >
                  <option>Contact</option>
                  <option>Invoice Address</option>
                  <option>Delivery Address</option>
                  <option>Other</option>
                </select>
                <input
                  className="input col-span-2"
                  placeholder="Email"
                  value={c.email}
                  onChange={(e) =>
                    setContacts((rows) =>
                      rows.map((r, i) => (i === idx ? { ...r, email: e.target.value } : r))
                    )
                  }
                />
                <input
                  className="input col-span-2"
                  placeholder="Phone"
                  value={c.phone}
                  onChange={(e) =>
                    setContacts((rows) =>
                      rows.map((r, i) => (i === idx ? { ...r, phone: e.target.value } : r))
                    )
                  }
                />
                <input
                  className="input col-span-2"
                  placeholder="City"
                  value={c.city}
                  onChange={(e) =>
                    setContacts((rows) =>
                      rows.map((r, i) => (i === idx ? { ...r, city: e.target.value } : r))
                    )
                  }
                />
                <button
                  type="button"
                  className="col-span-1 text-red-500"
                  onClick={() => setContacts((rows) => rows.filter((_, i) => i !== idx))}
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn-secondary"
              onClick={() =>
                setContacts((rows) => [
                  ...rows,
                  { key: uid(), name: "", type: "Contact", email: "", phone: "", street: "", city: "" },
                ])
              }
            >
              Add
            </button>
          </div>
        )}

        {tab === "sales" && (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="space-y-6">
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">Sales</h3>
                <div>
                  <HelpLabel>Salesperson</HelpLabel>
                  <input
                    className="input"
                    value={form.salesperson || ""}
                    onChange={(e) => setForm({ ...form, salesperson: e.target.value })}
                  />
                </div>
                <div>
                  <HelpLabel>Sales Team</HelpLabel>
                  <input
                    className="input"
                    value={form.salesTeam || ""}
                    onChange={(e) => setForm({ ...form, salesTeam: e.target.value })}
                  />
                </div>
                <div>
                  <HelpLabel>Payment Terms</HelpLabel>
                  <select
                    className="input"
                    value={form.paymentTermId ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        paymentTermId: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                  >
                    <option value="">—</option>
                    {(paymentTerms || []).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <HelpLabel>Pricelist</HelpLabel>
                  <input
                    className="input"
                    value={form.pricelist || ""}
                    onChange={(e) => setForm({ ...form, pricelist: e.target.value })}
                  />
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Fiscal Information
                </h3>
                <div>
                  <HelpLabel>Fiscal Position</HelpLabel>
                  <select
                    className="input"
                    value={form.fiscalPositionId ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        fiscalPositionId: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                  >
                    <option value="">—</option>
                    {(fiscalPositions || []).map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <HelpLabel>Credit Limit</HelpLabel>
                  <input
                    className="input"
                    type="number"
                    step="0.01"
                    value={form.creditLimit ?? 0}
                    onChange={(e) => setForm({ ...form, creditLimit: Number(e.target.value) })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <div className="text-gray-500">Total Due</div>
                    <div className="font-medium">{money(0)}</div>
                  </div>
                  <div>
                    <div className="text-gray-500">Credit Available</div>
                    <div className="font-medium">{money(Number(form.creditLimit || 0))}</div>
                  </div>
                </div>
              </section>
            </div>

            <div className="space-y-6">
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Purchase
                </h3>
                <div>
                  <HelpLabel>Buyer</HelpLabel>
                  <input
                    className="input"
                    value={form.buyer || ""}
                    onChange={(e) => setForm({ ...form, buyer: e.target.value })}
                  />
                </div>
                <div>
                  <HelpLabel>Payment Terms</HelpLabel>
                  <select
                    className="input"
                    value={form.purchasePaymentTermId ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        purchasePaymentTermId: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                  >
                    <option value="">—</option>
                    {(paymentTerms || []).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={!!form.receiptReminder}
                    onChange={(e) => setForm({ ...form, receiptReminder: e.target.checked })}
                  />
                  Receipt Reminder
                </label>
                <div>
                  <HelpLabel>Supplier Currency</HelpLabel>
                  <select
                    className="input"
                    value={form.supplierCurrency || "SAR"}
                    onChange={(e) => setForm({ ...form, supplierCurrency: e.target.value })}
                  >
                    <option>SAR</option>
                    <option>USD</option>
                    <option>EUR</option>
                  </select>
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">Misc</h3>
                {(
                  [
                    ["companyId", "Company ID"],
                    ["reference", "Reference"],
                    ["companyName", "Company"],
                    ["industry", "Industry"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <HelpLabel>{label}</HelpLabel>
                    <input
                      className="input"
                      value={(form as any)[key] || ""}
                      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    />
                  </div>
                ))}
              </section>
            </div>

            <section className="space-y-3 md:col-span-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Inventory
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <HelpLabel>Customer Location</HelpLabel>
                  <input
                    className="input"
                    value={form.customerLocation || ""}
                    onChange={(e) => setForm({ ...form, customerLocation: e.target.value })}
                  />
                </div>
                <div>
                  <HelpLabel>Supplier Location</HelpLabel>
                  <input
                    className="input"
                    value={form.supplierLocation || ""}
                    onChange={(e) => setForm({ ...form, supplierLocation: e.target.value })}
                  />
                </div>
              </div>
            </section>
          </div>
        )}

        {tab === "accounting" && (
          <div className="space-y-6">
            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Bank Accounts
              </h3>
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-2 py-2">Account Number</th>
                    <th className="px-2 py-2">Bank</th>
                    <th className="px-2 py-2">Send Money</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {banks.map((b, idx) => (
                    <tr key={b.key}>
                      <td className="px-2 py-1">
                        <input
                          className="input"
                          value={b.accountNumber}
                          onChange={(e) =>
                            setBanks((rows) =>
                              rows.map((r, i) =>
                                i === idx ? { ...r, accountNumber: e.target.value } : r
                              )
                            )
                          }
                        />
                      </td>
                      <td className="px-2 py-1">
                        <input
                          className="input"
                          value={b.bankName}
                          onChange={(e) =>
                            setBanks((rows) =>
                              rows.map((r, i) =>
                                i === idx ? { ...r, bankName: e.target.value } : r
                              )
                            )
                          }
                        />
                      </td>
                      <td className="px-2 py-1">
                        <input
                          type="checkbox"
                          checked={b.sendMoney}
                          onChange={(e) =>
                            setBanks((rows) =>
                              rows.map((r, i) =>
                                i === idx ? { ...r, sendMoney: e.target.checked } : r
                              )
                            )
                          }
                        />
                      </td>
                      <td className="px-2 py-1">
                        <button
                          type="button"
                          className="text-red-500"
                          onClick={() => setBanks((rows) => rows.filter((_, i) => i !== idx))}
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button
                type="button"
                className="text-sm text-brand"
                onClick={() =>
                  setBanks((rows) => [
                    ...rows,
                    { key: uid(), accountNumber: "", bankName: "", sendMoney: false },
                  ])
                }
              >
                Add a line
              </button>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Electronic Invoicing
              </h3>
              <div>
                <HelpLabel>Format</HelpLabel>
                <select
                  className="input"
                  value={form.einvoiceFormat || ""}
                  onChange={(e) => setForm({ ...form, einvoiceFormat: e.target.value })}
                >
                  <option value="">—</option>
                  <option value="UBL">UBL</option>
                  <option value="ZATCA">ZATCA</option>
                  <option value="PDF">PDF</option>
                </select>
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Accounting Entries
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <HelpLabel>Account Receivable</HelpLabel>
                  <select
                    className="input"
                    value={form.accountReceivableId ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        accountReceivableId: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                  >
                    <option value="">—</option>
                    {receivableAccounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.code} {a.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <HelpLabel>Account Payable</HelpLabel>
                  <select
                    className="input"
                    value={form.accountPayableId ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        accountPayableId: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                  >
                    <option value="">—</option>
                    {payableAccounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.code} {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>
          </div>
        )}

        {tab === "notes" && (
          <div className="space-y-4">
            <div>
              <label className="label">Internal notes</label>
              <textarea
                className="input min-h-[140px]"
                placeholder="Internal notes..."
                value={form.notes || ""}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
            <div>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                Warning on the Sales Order
              </div>
              <textarea
                className="input min-h-[80px]"
                placeholder="No Message"
                value={form.saleOrderWarning || ""}
                onChange={(e) => setForm({ ...form, saleOrderWarning: e.target.value })}
              />
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 border-t pt-4">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={save.isPending}>
            {save.isPending ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
