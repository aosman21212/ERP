"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui";
import { TranslatedPageHeader } from "@/components/TranslatedPageHeader";
import { ReportBreadcrumb } from "@/components/ReportBreadcrumb";
import { ExportButtons } from "@/components/ExportButtons";
import { useT } from "@/lib/i18n/useT";

interface Line {
  id: number;
  createdAt: string;
  username: string;
  entityType: string;
  entityId?: string;
  action: string;
  detail?: string;
}

export default function AuditTrailPage() {
  const t = useT();
  const { data, isLoading } = useQuery({
    queryKey: ["audit-trail-report"],
    queryFn: () => api<Line[]>("/api/reports/audit-trail"),
  });

  return (
    <div>
      <ReportBreadcrumb current={t("pages.auditTrail.title")} />
      <TranslatedPageHeader titleKey="pages.auditTrail.title" subtitleKey="pages.auditTrail.subtitle" />
      <ExportButtons exportPath="/api/reports/audit-trail" filenameBase="audit-trail" />
      <div className="card overflow-hidden">
        {isLoading ? (
          <Spinner />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(data || []).map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 whitespace-nowrap text-xs">{l.createdAt}</td>
                  <td className="px-4 py-3">{l.username}</td>
                  <td className="px-4 py-3">
                    {l.entityType} {l.entityId || ""}
                  </td>
                  <td className="px-4 py-3">{l.action}</td>
                  <td className="px-4 py-3 text-gray-600">{l.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
