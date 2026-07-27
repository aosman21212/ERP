export interface PartnerContact {
  id?: number;
  name: string;
  type?: string;
  email?: string;
  phone?: string;
  street?: string;
  city?: string;
}

export interface PartnerBankAccount {
  id?: number;
  accountNumber: string;
  bankName?: string;
  sendMoney?: boolean;
}

export interface Partner {
  id: number;
  name: string;
  company?: boolean;
  customer: boolean;
  vendor: boolean;
  englishName?: string;
  email?: string;
  phone?: string;
  mobile?: string;
  website?: string;
  address?: string;
  street?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
  buildingNumber?: string;
  plotIdentification?: string;
  commercialRegistration?: string;
  vat?: string;
  language?: string;
  tags?: string;
  partnerRevenueType?: string;
  salesperson?: string;
  salesTeam?: string;
  paymentTermId?: number;
  paymentTermName?: string;
  pricelist?: string;
  buyer?: string;
  purchasePaymentTermId?: number;
  purchasePaymentTermName?: string;
  receiptReminder?: boolean;
  supplierCurrency?: string;
  fiscalPositionId?: number;
  fiscalPositionName?: string;
  creditLimit?: number;
  companyId?: string;
  reference?: string;
  companyName?: string;
  industry?: string;
  customerLocation?: string;
  supplierLocation?: string;
  einvoiceFormat?: string;
  accountReceivableId?: number;
  accountReceivableName?: string;
  accountPayableId?: number;
  accountPayableName?: string;
  notes?: string;
  saleOrderWarning?: string;
  contacts?: PartnerContact[];
  bankAccounts?: PartnerBankAccount[];
}

export interface Product {
  id: number;
  name: string;
  sku?: string;
  salePrice: number;
  costPrice: number;
  uomId?: number;
  uomName?: string;
  taxId?: number;
  taxName?: string;
  taxRate?: number;
}

export interface Tax {
  id: number;
  name: string;
  rate: number;
}

export interface Uom {
  id: number;
  name: string;
  code?: string;
}

export interface Account {
  id: number;
  code: string;
  name: string;
  type: string;
  allowReconciliation?: boolean;
  deprecated?: boolean;
  defaultTaxId?: number | null;
  defaultTaxName?: string | null;
  groupId?: number | null;
  groupName?: string | null;
  balance?: number;
  hasTransactions?: boolean;
}

export interface AccountGroup {
  id: number;
  name: string;
  codeStart?: string;
  codeEnd?: string;
}

export interface Journal {
  id: number;
  code: string;
  name: string;
  type: string;
  defaultAccountId?: number;
  defaultAccount?: Account;
}

export interface OrderLine {
  id?: number;
  productId?: number | null;
  productName?: string;
  description?: string;
  quantity: number;
  unitPrice: number;
  taxId?: number | null;
  taxRate?: number;
  subtotal?: number;
  accountId?: number | null;
  accountCode?: string;
  accountName?: string;
  uomId?: number | null;
  uomName?: string;
  discount?: number;
}

export interface SaleOptionalLine {
  id?: number;
  productId?: number | null;
  productName?: string;
  description?: string;
  quantity: number;
  uomId?: number | null;
  uomName?: string;
  unitPrice: number;
  discount?: number;
}

export interface SaleOrder {
  id: number;
  name: string;
  partnerId: number;
  partnerName: string;
  orderDate: string;
  state: string;
  amountUntaxed: number;
  amountTax: number;
  amountTotal: number;
  salesperson?: string;
  salesTeam?: string;
  companyName?: string;
  onlineSignature?: boolean;
  onlinePayment?: boolean;
  customerReference?: string;
  tags?: string;
  fiscalPositionId?: number;
  fiscalPositionName?: string;
  analyticAccountId?: number;
  analyticAccountName?: string;
  sourceDocument?: string;
  opportunity?: string;
  campaign?: string;
  medium?: string;
  source?: string;
  subscriptionStartDate?: string;
  incoterm?: string;
  incotermLocation?: string;
  shippingPolicy?: string;
  deliveryDate?: string;
  notes?: string;
  lines: OrderLine[];
  optionalLines?: SaleOptionalLine[];
}

export interface CustomerInvoice {
  id: number;
  name: string;
  saleOrderId?: number;
  partnerId: number;
  partnerName: string;
  invoiceDate: string;
  dueDate?: string;
  narration?: string;
  customerReference?: string;
  salesperson?: string;
  salesTeam?: string;
  recipientBank?: string;
  paymentReference?: string;
  deliveryDate?: string;
  campaign?: string;
  medium?: string;
  source?: string;
  companyName?: string;
  incoterm?: string;
  incotermLocation?: string;
  fiscalPositionId?: number;
  fiscalPositionName?: string;
  inalterabilityHash?: string;
  zatcaQrBase64?: string;
  paymentMethod?: string;
  autoPost?: string;
  reviewed?: boolean;
  state: string;
  amountUntaxed: number;
  amountTax: number;
  amountTotal: number;
  journalEntryId?: number;
  documentType?: string;
  reversedInvoiceId?: number;
  reversedInvoiceName?: string;
  lines: OrderLine[];
}

export interface PurchaseOrder {
  id: number;
  name: string;
  partnerId: number;
  partnerName: string;
  orderDate: string;
  state: string;
  amountUntaxed: number;
  amountTax: number;
  amountTotal: number;
  lines: OrderLine[];
}

export interface VendorBill {
  id: number;
  name: string;
  purchaseOrderId?: number;
  partnerId: number;
  partnerName: string;
  billDate: string;
  dueDate?: string;
  narration?: string;
  vendorReference?: string;
  recipientBank?: string;
  paymentReference?: string;
  deliveryDate?: string;
  companyName?: string;
  fiscalPositionId?: number;
  fiscalPositionName?: string;
  paymentMethod?: string;
  autoPost?: string;
  reviewed?: boolean;
  state: string;
  amountUntaxed: number;
  amountTax: number;
  amountTotal: number;
  journalEntryId?: number;
  documentType?: string;
  reversedBillId?: number;
  reversedBillName?: string;
  lines: OrderLine[];
}

export interface JournalEntryLine {
  id?: number;
  accountId?: number;
  accountCode: string;
  accountName: string;
  partnerId?: number;
  partnerName?: string;
  label?: string;
  debit: number;
  credit: number;
  reconciled?: boolean;
  amountResidual?: number;
  entryId?: number;
  entryNumber?: string;
  entryDate?: string;
  journalName?: string;
}

export interface JournalEntry {
  id: number;
  entryNumber: string;
  journalName: string;
  entryDate: string;
  reference?: string;
  state: string;
  lines: JournalEntryLine[];
}

export interface Payment {
  id: number;
  partnerId?: number;
  partnerName?: string;
  journalId?: number;
  journalName?: string;
  amount: number;
  paymentDate: string;
  paymentType: string;
  memo?: string;
  customerInvoiceId?: number;
  vendorBillId?: number;
  state?: string;
  paymentMethod?: string;
  bankAccountLabel?: string;
}

export interface CompanySettings {
  id: number;
  lockDate?: string | null;
  adviserLockDate?: string | null;
  fiscalYearStart?: string | null;
  fiscalYearEnd?: string | null;
  taxReturnPeriodicity?: string | null;
  companyName?: string | null;
  street?: string | null;
  city?: string | null;
  zip?: string | null;
  country?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  vat?: string | null;
  district?: string | null;
  buildingNumber?: string | null;
  plotIdentification?: string | null;
  commercialRegistration?: string | null;
  identificationScheme?: string | null;
  fiscalLocalizationPackage?: string | null;
  currencyId?: number | null;
  currencyCode?: string | null;
  logoUrl?: string | null;
  documentPrimaryColor?: string | null;
  documentFooter?: string | null;
  termsUrl?: string | null;
  accountingOnboardingDismissed?: boolean;
  invoicingOnboardingDismissed?: boolean;
  openingBalancesSet?: boolean;
}

export interface TransferRule {
  id?: number;
  name: string;
  journal?: Journal;
  sourceAccount?: Account;
  destAccount?: Account;
  amount?: number;
  percent?: number;
  active: boolean;
  frequency: string;
}

export interface AnalyticAccount {
  id?: number;
  code?: string;
  name: string;
  active: boolean;
}

export interface AnalyticLine {
  id?: number;
  journalEntryLineId: number;
  analyticAccountId?: number;
  analyticAccount?: AnalyticAccount;
  amount: number;
}

export interface BudgetLine {
  id?: number;
  account?: Account;
  plannedAmount: number;
}

export interface Budget {
  id?: number;
  name: string;
  dateFrom: string;
  dateTo: string;
  state?: string;
  lines?: BudgetLine[];
}

export interface AssetModel {
  id?: number;
  name: string;
  depreciationMonths?: number;
  method?: string;
}

export interface Asset {
  id?: number;
  name: string;
  category?: string;
  assetGroup?: string;
  assetModel?: AssetModel | null;
  purchaseValue: number;
  salvageValue?: number;
  acquisitionDate?: string;
  prorataDate?: string;
  usefulLifeMonths?: number;
  durationValue?: number;
  durationUnit?: string;
  method?: string;
  computation?: string;
  accumulatedDepreciation?: number;
  bookValue?: number;
  depreciableValue?: number;
  fixedAssetAccount?: Account | null;
  depreciationAccount?: Account | null;
  expenseAccount?: Account | null;
  journal?: Journal | null;
  state?: string;
}
