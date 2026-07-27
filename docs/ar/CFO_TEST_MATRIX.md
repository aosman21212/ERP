# مصفوفة اختبار المدير المالي

**النسخة الإنجليزية (مرجع):** [English](../CFO_TEST_MATRIX.md)

اختبار قبول يدوي لدقة المالية والضوابط والامتثال والتقارير.  
**إعداد قابل للتكرار:** تشغيل Docker → تسجيل الدخول `admin` / `admin123` → اختياري **الإعدادات → إعادة تعيين بيانات الاختبار** (`/settings/danger-zone`).

**دليل الحالة:** **Pass** = مدعوم من البداية للنهاية | **Partial** = جزء من الوظيفة يعمل | **Gap** = غير منفّذ | **N/A** = خارج نطاق المنتج الحالي

**الأتمتة:** معرّفات مثل `CFO-GL-01` تُشغَّل عبر `npm run test:cfo`. اختبارات CRUD الكاملة عبر `npm run test:crud` (معرّفات مثل `CRUD-CFG-payment-terms`). انظر [README](../../README.md).

---

## 1. دفتر الأستاذ العام ودليل الحسابات

| ID | المهمة | Status | شروط مسبقة | الخطوات (واجهة / API) | النتيجة المتوقعة | Auto | Evidence |
|----|--------|--------|------------|------------------------|------------------|------|----------|
| GL-01 | إنشاء/تعديل/إيقاف حسابات GL | Partial | تسجيل دخول Admin | `/accounting/accounts` — إنشاء/تعديل؛ وضع علامة deprecated | يُحفظ الحساب؛ علامة deprecated في القائمة | — | Account code/name |
| GL-02 | تجميع التسلسل الهرمي parent-child | Gap | — | — | إجماليات الأب تشمل الأبناء | — | — |
| GL-03 | ترحيل قيد يومية يدوي؛ مدين = دائن | Pass | COA + journals seeded | `/accounting` → manual entry OR `POST /api/journal-entries/manual` | قيود متوازنة؛ رفض غير المتوازن | CFO-GL-01, CFO-GL-02 | JE state POSTED |
| GL-04 | قيود يومية متعددة العملات وإعادة تقييم FX | Gap | — | — | قيود FX وإعادة تقييم | — | — |
| GL-05 | إقفال فترة محاسبية؛ منع الترحيل | Pass | P0 periods | `/accounting/fiscal-periods` — close period | فشل الترحيل في فترة مغلقة | CFO-GL-05 | Period state CLOSED |
| GL-06 | إعادة فتح فترة مغلقة + تدقيق | Pass | Closed period | Reopen API/UI | Period OPEN؛ حدث تدقيق | CFO-AUD-01 | `/api/audit-events` |
| GL-07 | ميزان المراجعة يطابق الدفاتر الفرعية | Partial | Posted transactions | `/accounting/reports/trial-balance` | Debits = credits | CFO-GL-04, CFO-RPT-02 | TB total ~ 0 |
| GL-08 | تواريخ القفل تمنع الترحيل | Pass | Set lock date | `/accounting/lock-dates` then post JE on/before lock | 400 error | CFO-GL-03 | Error message |

---

## 2. الحسابات الدائنة (Accounts Payable)

| ID | المهمة | Status | شروط مسبقة | الخطوات | النتيجة المتوقعة | Auto | Evidence |
|----|--------|--------|------------|---------|------------------|------|----------|
| AP-01 | مورد، أمر شراء، استلام، مطابقة ثلاثية | Partial | Vendor + product | `/purchase` → confirm → `/purchase/bills` | PO→bill يعمل؛ لا GRN/3-way | CFO-AP-01 | Bill POSTED |
| AP-02 | مطابقة جزئية؛ سماحية زيادة/نقص | Gap | — | — | قواعد السماحية | — | — |
| AP-03 | دفعة مجمّعة (batch) + GL | Pass | Posted bill | `/accounting/batch-payments` | Batch CONFIRMED؛ مدفوعات | CFO-AP-02 | Batch state |
| AP-04 | تطبيق إشعار دائن للمورد | Pass | Posted bill | `/purchase/credit-notes` | CN يرحّل ويُخصم من AP | CFO-AP-03 | documentType |
| AP-05 | دقة أعمار الديون 30/60/90 | Partial | Posted unpaid bills | `/accounting/reports/aged-payable` | وجود الشرائح | CFO-AP-04 | Bucket amounts |
| AP-06 | موافقة فوق العتبة | Gap | — | — | سير عمل قبل الترحيل | — | — |

---

## 3. الحسابات المدينة (Accounts Receivable)

| ID | المهمة | Status | شروط مسبقة | الخطوات | النتيجة المتوقعة | Auto | Evidence |
|----|--------|--------|------------|---------|------------------|------|----------|
| AR-01 | فاتورة + دفع جزئي/كامل | Pass | Customer | `/sales` → invoice → post → pay | حالات PAID / POSTED | CFO-AR-01 | Invoice state |
| AR-02 | تطبيق حد الائتمان | Pass | Partner limit set | Set low limit on customer; confirm SO | منع عند تجاوز الحد | CFO-AR-03 | 400 response |
| AR-03 | أعمار AR مقابل GL | Partial | Posted AR | `/accounting/reports/aged-receivable` | الشرائح مقابل فواتير مفتوحة | CFO-AR-02 | Report JSON |
| AR-04 | شطب ديون معدومة | Gap | — | — | قيد يومية شطب | — | — |
| AR-05 | مطالبات / تذكيرات | Gap | Follow-up levels config only | `/settings/follow-up-levels` | خطابات/أتمتة | — | — |

---

## 4. إدارة النقد والبنوك

| ID | المهمة | Status | الخطوات | النتيجة المتوقعة | Auto |
|----|--------|--------|---------|------------------|------|
| CASH-01 | تسوية بنك: استيراد، مطابقة | Partial | `/accounting/bank-reconciliation` — import CSV | Statement + lines | CFO-CASH-01 |
| CASH-02 | نقد موحّد متعدد البنوك | Gap | — | لوحة treasury | — |
| CASH-03 | توقع التدفق النقدي | Gap | — | تقرير التوقع | — |
| CASH-04 | تحويل بين الشركات / elimination | Partial | `/accounting/transfers` | قيد تحويل داخلي | — |

---

## 5. الموازنات والتنبؤ

| ID | المهمة | Status | الخطوات | النتيجة المتوقعة | Auto |
|----|--------|--------|---------|------------------|------|
| BUD-01 | موازنة سنوية حسب الحساب | Pass | `/accounting/budgets` — lines with accounts | Budget CONFIRMED | — |
| BUD-02 | انحراف الموازنة مقابل الفعلي | Pass | `/accounting/reports/budget-vs-actual` | مخطط مقابل فعلي لكل بند | CFO-BUD-01 |
| BUD-03 | قفل الموازنة / تجاوز | Gap | — | منع تجاوز الإنفاق | — |
| BUD-04 | توقع متجدد (rolling) | Gap | — | — | — |

---

## 6. الأصول الثابتة

| ID | المهمة | Status | الخطوات | النتيجة المتوقعة | Auto |
|----|--------|--------|---------|------------------|------|
| FA-01 | رسملة أصل؛ جدول إهلاك | Partial | `/accounting/assets` + asset model | Asset OPEN | — |
| FA-02 | ترحيل إهلاك شهري | Pass | Run depreciate on asset | قيد يومية جديد | CFO-FA-01 |
| FA-03 | استبعاد / ربح-خسارة | Gap | — | — | — |
| FA-04 | إعادة تقييم / انخفاض قيمة | Gap | — | — | — |

---

## 7. التقارير المالية والدمج

| ID | المهمة | Status | الخطوات | النتيجة المتوقعة | Auto |
|----|--------|--------|---------|------------------|------|
| RPT-01 | P&L، BS متوافقان | Pass | Reports after E2E flow | BS balanced | CFO-RPT-01 |
| RPT-02 | دمج كيانات متعددة | Gap | — | — | — |
| RPT-03 | تفصيل حتى المعاملات | Partial | `/accounting/reports/general-ledger` | بنود GL حسب الحساب | — |
| RPT-04 | تصدير Excel/PDF | Gap | — | — | — |
| RPT-05 | مقارنة MoM / YoY / موازنة | Gap | — | — | — |

---

## 8. الضرائب والامتثال

| ID | المهمة | Status | الخطوات | النتيجة المتوقعة | Auto |
|----|--------|--------|---------|------------------|------|
| TAX-01 | VAT على بنود المبيعات/المشتريات | Pass | Post invoice/bill with tax | Tax lines on JE | — |
| TAX-02 | صيغة الإقرار الضريبي النظامي | Partial | `/accounting/reports/tax-return` | Report lines | CFO-TAX-01 |
| TAX-03 | اقتطاع عند مدفوعات الموردين | Gap | — | — | — |
| TAX-04 | مسار تدقيق غير قابل للتغيير | Partial | Post/close/reset | Events in audit log | CFO-AUD-01 |

---

## 8ب. توطين السعودية / ZATCA المرحلة 1

| ID | المهمة | Status | الخطوات | النتيجة المتوقعة | Auto |
|----|--------|--------|---------|------------------|------|
| LOC-01 | سرد حزم التوطين | Pass | `GET /api/localization/packages` | `generic` + `sa` | CFO-LOC-01 |
| LOC-02 | تطبيق حزمة السعودية | Pass | `POST /api/localization/apply` `{code:"sa"}` | SAR وVAT 15% ومراكز ضريبية | CFO-LOC-02 |
| LOC-03 | منع تغيير الحزمة بعد قيود مرحّلة | Pass | Apply بعد JE مرحّل | HTTP 400 | CFO-LOC-03 |
| LOC-04 | رمز QR لـ ZATCA على فاتورة SA | Pass | Apply SA + VAT الشركة؛ ترحيل فاتورة | `zatcaQrBase64` | CFO-LOC-04 |
| LOC-05 | QR عند `einvoiceFormat=ZATCA` للشريك | Pass | حزمة generic + شريك ZATCA | QR مرفق | CFO-LOC-05 |
| LOC-06 | لا QR بدون SA أو شريك ZATCA | Pass | حزمة generic؛ ترحيل فاتورة | لا QR | CFO-LOC-06 |
| LOC-07 | مركز Export يعيد توجيه VAT 15% إلى 0% | Pass | حزمة SA + Export FP | `amountTax` ≈ 0 | CFO-LOC-07 |

---

## 9. محاسبة التكاليف / مراكز التكلفة

| ID | المهمة | Status | الخطوات | النتيجة المتوقعة |
|----|--------|--------|---------|------------------|
| COST-01 | توزيع overhead | Gap | — | — |
| COST-02 | P&L لمركز التكلفة | Partial | `/accounting/analytic-accounts`, analytic items | Analytic tagging only |
| COST-03 | ربحية المشروع | Gap | — | — |

---

## 10. الضوابط والأمن وسير الموافقات

| ID | المهمة | Status | الخطوات | النتيجة المتوقعة | Auto |
|----|--------|--------|---------|------------------|------|
| CTRL-01 | SoD: إنشاء مقابل اعتماد الدفع | Gap | — | مستخدمون مختلفون | — |
| CTRL-02 | دور مالية للقراءة فقط | Gap | — | لا ترحيل | — |
| CTRL-03 | موافقة متعددة المستويات > عتبة | Gap | — | — | — |
| CTRL-04 | فشل تسجيل الدخول / الجلسة | Partial | JWT expiry | 401 on bad token | — |
| CTRL-05 | ضوابط التصدير | Gap | — | — | — |
| CTRL-06 | API مقيّد حسب الدور | Pass | Login as `sales` user | Manual JE 403 | CFO-SEC-01 |

---

## 11. إقفال نهاية الشهر / نهاية السنة

| ID | المهمة | Status | الخطوات | النتيجة المتوقعة | Auto |
|----|--------|--------|---------|------------------|------|
| CLOSE-01 | قائمة إقفال (استحقاقات، إلخ) | Partial | Manual JEs + lock dates | Partial coverage | — |
| CLOSE-02 | قيود إقفال نهاية السنة | Pass | `/accounting/year-end` | Closing JE | CFO-CLOSE-01 |
| CLOSE-03 | الافتتاح = أرصدة الإقفال السابق | Partial | Year-end + new year | Manual verify COA | — |

---

## 12. الأداء وسلامة البيانات

| ID | المهمة | Status | ملاحظات |
|----|--------|--------|---------|
| PERF-01 | حمل 100K+ فاتورة | Gap | Not in scope |
| PERF-02 | ترحيل متزامن | Gap | Not in scope |
| PERF-03 | سلامة النسخ الاحتياطي/الاستعادة | Gap | Manual ops |

---

## وثائق ذات صلة

- [CFO_GAP_BACKLOG.md](./CFO_GAP_BACKLOG.md) — أولويات التنفيذ  
- مجموعة الأتمتة: `frontend/scripts/cfo-acceptance-test.mjs`  
- مجموعة CRUD: `frontend/scripts/crud-acceptance-test.mjs` (`npm run test:crud`)
