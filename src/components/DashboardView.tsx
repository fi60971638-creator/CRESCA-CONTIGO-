import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { useEvalua } from '../context/EvaluaContext';
import {
  Folder,
  Clock,
  FileText,
  CheckCircle2,
  BarChart3,
  PieChart,
  Calendar,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  AlertCircle
} from 'lucide-react';
import { ApplicationStatus, CreditEvaluationDossier } from '../types/evalua';
import { AnimatedNumber } from './dashboard/AnimatedNumber';

type EvolutionRange = '6m' | '1y' | 'custom';

const MONTH_SHORT_ES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Oct',
  'Nov',
  'Dic'
];

function isRejectedDossier(d: CreditEvaluationDossier): boolean {
  const txt = (d.qualitative?.analystConclusion || '').toLowerCase();
  return txt.includes('rechaz');
}

function formatDatePE(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('T')[0].split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export const DashboardView: React.FC = () => {
  const {
    dossiers,
    auditLogs,
    setActiveTab,
    setSelectedDossierId
  } = useEvalua();

  const shouldReduce = useReducedMotion();

  const [evolutionRange, setEvolutionRange] = useState<EvolutionRange>('1y');
  const [customStart, setCustomStart] = useState<string>(() => {
    const now = new Date();
    const d = new Date(now.getFullYear() - 2, now.getMonth(), 1);
    return d.toISOString().slice(0, 7);
  });
  const [customEnd, setCustomEnd] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [hoveredStatusKey, setHoveredStatusKey] = useState<string | null>(null);

  // Real latest update timestamp from dossiers or audit logs
  const lastUpdatedLabel = useMemo(() => {
    const latestAudit = auditLogs[0]?.timestamp;
    if (latestAudit) {
      const [datePart, timePart] = latestAudit.split(' ');
      if (datePart) {
        return `${formatDatePE(datePart)}${timePart ? ` - ${timePart.slice(0, 5)}` : ''}`;
      }
    }
    const latestDossierDate = [...dossiers]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]?.updatedAt;
    if (latestDossierDate) {
      return `${formatDatePE(latestDossierDate)} - 00:00`;
    }
    const now = new Date();
    return `${formatDatePE(now.toISOString().slice(0, 10))} - ${now.toTimeString().slice(0, 5)}`;
  }, [auditLogs, dossiers]);

  // Real KPI calculations directly derived from dossiers
  const totalDossiers = dossiers.length;

  const countInEvaluation = useMemo(
    () =>
      dossiers.filter(
        (d) =>
          !isRejectedDossier(d) &&
          (d.status === 'registrada' ||
            d.status === 'en_evaluacion' ||
            d.status === 'en_verificacion')
      ).length,
    [dossiers]
  );

  const countDocPendingDossiers = useMemo(
    () =>
      dossiers.filter(
        (d) => !isRejectedDossier(d) && d.status === 'documentacion_pendiente'
      ).length,
    [dossiers]
  );

  const countPendingIndividualDocs = useMemo(
    () =>
      dossiers.reduce(
        (sum, d) =>
          sum +
          d.documents.filter((doc) => doc.status === 'Pendiente' || doc.status === 'Observado').length,
        0
      ),
    [dossiers]
  );

  const totalDocumentsCount = useMemo(
    () => dossiers.reduce((sum, d) => sum + d.documents.length, 0),
    [dossiers]
  );

  const countFinalized = useMemo(
    () => dossiers.filter((d) => !isRejectedDossier(d) && d.status === 'finalizada').length,
    [dossiers]
  );

  const countRejected = useMemo(
    () => dossiers.filter((d) => isRejectedDossier(d)).length,
    [dossiers]
  );

  // Real month-over-month variation for Expedientes registrados
  const dossierVariationPct = useMemo(() => {
    if (totalDossiers === 0) return 0;
    const monthCounts: Record<string, number> = {};
    for (const d of dossiers) {
      const ym = d.createdAt.slice(0, 7);
      if (ym) monthCounts[ym] = (monthCounts[ym] || 0) + 1;
    }
    const sortedMonths = Object.keys(monthCounts).sort();
    if (sortedMonths.length >= 2) {
      const latest = monthCounts[sortedMonths[sortedMonths.length - 1]];
      const previous = monthCounts[sortedMonths[sortedMonths.length - 2]];
      if (previous > 0) {
        return Math.round(((latest - previous) / previous) * 100);
      }
    }
    // Single active period fallback: share of dossiers active in evaluation/finalized
    return Math.round(((countFinalized + countInEvaluation) / totalDossiers) * 100);
  }, [dossiers, totalDossiers, countFinalized, countInEvaluation]);

  const evalSharePct = totalDossiers > 0 ? (countInEvaluation / totalDossiers) * 100 : 0;
  const finalizedSharePct = totalDossiers > 0 ? (countFinalized / totalDossiers) * 100 : 0;
  const pendingDocsRatioPct =
    totalDocumentsCount > 0 ? (countPendingIndividualDocs / totalDocumentsCount) * 100 : 0;

  // Monthly buckets for combined Bar + Line chart (Solicitudes & Montos S/)
  const monthlySeries = useMemo(() => {
    const now = new Date();
    const latestDossierMonth = dossiers.reduce((maxYm, d) => {
      const ym = d.createdAt.slice(0, 7);
      return ym > maxYm ? ym : maxYm;
    }, '');
    const anchorDate = (() => {
      const nowYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const chosenYm = latestDossierMonth > nowYm ? latestDossierMonth : nowYm;
      const [y, m] = chosenYm.split('-').map(Number);
      return new Date(y, (m || 1) - 1, 1);
    })();

    const months: { ym: string; label: string; count: number; amount: number }[] = [];

    if (evolutionRange === '6m' || evolutionRange === '1y') {
      const totalMonths = evolutionRange === '6m' ? 6 : 12;
      for (let i = totalMonths - 1; i >= 0; i--) {
        const dt = new Date(anchorDate.getFullYear(), anchorDate.getMonth() - i, 1);
        const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
        months.push({
          ym,
          label: MONTH_SHORT_ES[dt.getMonth()],
          count: 0,
          amount: 0
        });
      }
    } else {
      const [sy, sm] = customStart.split('-').map(Number);
      const [ey, em] = customEnd.split('-').map(Number);
      const startDt = sy && sm ? new Date(sy, sm - 1, 1) : new Date(anchorDate.getFullYear(), anchorDate.getMonth() - 5, 1);
      const endDt = ey && em ? new Date(ey, em - 1, 1) : anchorDate;
      const safeStart = startDt <= endDt ? startDt : endDt;
      const safeEnd = startDt <= endDt ? endDt : startDt;

      const cursor = new Date(safeStart.getFullYear(), safeStart.getMonth(), 1);
      let guard = 0;
      while (cursor <= safeEnd && guard < 36) {
        const ym = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
        months.push({
          ym,
          label: `${MONTH_SHORT_ES[cursor.getMonth()]} ${String(cursor.getFullYear()).slice(2)}`,
          count: 0,
          amount: 0
        });
        cursor.setMonth(cursor.getMonth() + 1);
        guard++;
      }
    }

    const bucketMap = new Map(months.map((b) => [b.ym, b]));
    for (const d of dossiers) {
      const ym = d.createdAt.slice(0, 7);
      const bucket = bucketMap.get(ym);
      if (bucket) {
        bucket.count += 1;
        bucket.amount += d.terms.requestedAmount;
      }
    }

    return months;
  }, [dossiers, evolutionRange, customStart, customEnd]);

  const maxMonthlyCount = Math.max(...monthlySeries.map((m) => m.count), 1);
  const maxMonthlyAmount = Math.max(...monthlySeries.map((m) => m.amount), 1000);

  // Donut segments (4 status buckets summing cleanly to totalDossiers)
  const donutSegments = useMemo(() => {
    const raw = [
      {
        key: 'aprobadas',
        label: 'Aprobadas / Final.',
        count: countFinalized,
        color: '#16A34A',
        pct: totalDossiers > 0 ? (countFinalized / totalDossiers) * 100 : 0
      },
      {
        key: 'en_proceso',
        label: 'En proceso',
        count: countInEvaluation,
        color: '#1D63DC',
        pct: totalDossiers > 0 ? (countInEvaluation / totalDossiers) * 100 : 0
      },
      {
        key: 'observadas',
        label: 'Observadas',
        count: countDocPendingDossiers,
        color: '#F59E0B',
        pct: totalDossiers > 0 ? (countDocPendingDossiers / totalDossiers) * 100 : 0
      },
      {
        key: 'rechazadas',
        label: 'Rechazadas',
        count: countRejected,
        color: '#DC2626',
        pct: totalDossiers > 0 ? (countRejected / totalDossiers) * 100 : 0
      }
    ];
    return raw;
  }, [countFinalized, countInEvaluation, countDocPendingDossiers, countRejected, totalDossiers]);

  const activeDonutInfo = useMemo(() => {
    if (!hoveredStatusKey) return null;
    return donutSegments.find((s) => s.key === hoveredStatusKey) || null;
  }, [hoveredStatusKey, donutSegments]);

  // Last 5 dossiers sorted by most recent creation date
  const recentFiveDossiers = useMemo(() => {
    return [...dossiers]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5);
  }, [dossiers]);

  const getTableStatusBadge = (d: CreditEvaluationDossier) => {
    if (isRejectedDossier(d)) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#FEE2E2] text-[#B91C1C] whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
          <span>Rechazado</span>
        </span>
      );
    }

    const status: ApplicationStatus = d.status;
    switch (status) {
      case 'finalizada':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#DCFCE7] text-[#15803D] whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
            <span>Finalizado</span>
          </span>
        );
      case 'documentacion_pendiente':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#FFEDD5] text-[#C2410C] whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F97316]" />
            <span>Observado / Pendiente</span>
          </span>
        );
      case 'registrada':
      case 'en_evaluacion':
      case 'en_verificacion':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#DBEAFE] text-[#1D4ED8] whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
            <span>En evaluación</span>
          </span>
        );
    }
  };

  // Chart SVG Dimensions
  const svgW = 580;
  const svgH = 220;
  const padLeft = 36;
  const padRight = 52;
  const padTop = 22;
  const padBottom = 34;
  const plotW = svgW - padLeft - padRight;
  const plotH = svgH - padTop - padBottom;

  const chartNodes = useMemo(() => {
    const len = monthlySeries.length;
    if (len === 0) return [];
    const slotW = plotW / len;
    const barW = Math.min(24, Math.max(10, slotW * 0.48));
    return monthlySeries.map((m, idx) => {
      const cx = padLeft + slotW * idx + slotW / 2;
      const barH = m.count > 0 ? Math.max(8, (m.count / maxMonthlyCount) * (plotH * 0.78)) : 0;
      const barY = padTop + plotH - barH;
      const lineY = padTop + plotH - (m.amount / maxMonthlyAmount) * (plotH * 0.88);
      return {
        ...m,
        cx,
        barW,
        barH,
        barY,
        lineY
      };
    });
  }, [monthlySeries, plotW, plotH, maxMonthlyCount, maxMonthlyAmount]);

  const linePathD = useMemo(() => {
    if (chartNodes.length === 0) return '';
    return chartNodes
      .map((n, idx) => `${idx === 0 ? 'M' : 'L'} ${n.cx.toFixed(1)} ${n.lineY.toFixed(1)}`)
      .join(' ');
  }, [chartNodes]);

  // Donut Geometry
  const donutRadius = 50;
  const donutCircumference = 2 * Math.PI * donutRadius;
  let cumulativePct = 0;

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.28, ease: [0.16, 1, 0.3, 1] as const }
    }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial={shouldReduce ? false : 'hidden'}
      animate="visible"
      className="space-y-5 max-w-[1380px] mx-auto"
    >
      {/* 1. PAGE TITLE & REAL LAST UPDATE STAMP */}
      <motion.div
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div>
          <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#072146] tracking-tight leading-tight">
            Panel de gestión crediticia
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
            Monitorea expedientes, solicitudes y capacidad de pago
          </p>
        </div>

        <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#EAF1FA] border border-[#D4E2F4] self-start sm:self-auto shrink-0">
          <div className="w-8 h-8 rounded-lg bg-white text-[#1666D8] flex items-center justify-center shadow-2xs shrink-0">
            <Calendar className="w-4 h-4" />
          </div>
          <div className="leading-tight">
            <span className="text-[11px] font-medium text-[#475569] block">
              Última actualización:
            </span>
            <span className="text-xs font-bold text-[#072146] font-mono tabular-nums">
              {lastUpdatedLabel}
            </span>
          </div>
        </div>
      </motion.div>

      {/* 2. FOUR STATISTICAL KPI CARDS */}
      <motion.section
        variants={itemVariants}
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {/* Card 1: Expedientes registrados */}
        <motion.button
          type="button"
          whileHover={shouldReduce ? undefined : { y: -2 }}
          transition={{ duration: 0.16 }}
          onClick={() => setActiveTab('expedientes')}
          className="relative overflow-hidden text-left p-4 sm:p-5 rounded-xl bg-white border border-[#E2E8F0] shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center gap-4 group"
        >
          <span className="absolute left-0 top-0 bottom-0 w-1 bg-[#1666D8]" aria-hidden="true" />
          <div className="w-12 h-12 rounded-full bg-[#073578] text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Folder className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-semibold text-[#334155] block truncate">
              Expedientes registrados
            </span>
            <div className="flex items-center gap-2.5 mt-1.5">
              <span className="text-2xl sm:text-[26px] font-extrabold text-[#072146] tracking-tight leading-none">
                <AnimatedNumber value={totalDossiers} />
              </span>
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#DCFCE7] text-[#15803D] tabular-nums">
                {dossierVariationPct >= 0 ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                <span>
                  {dossierVariationPct >= 0 ? `+${dossierVariationPct}%` : `${dossierVariationPct}%`}
                </span>
              </span>
            </div>
          </div>
        </motion.button>

        {/* Card 2: En evaluación activa */}
        <motion.button
          type="button"
          whileHover={shouldReduce ? undefined : { y: -2 }}
          transition={{ duration: 0.16 }}
          onClick={() => setActiveTab('solicitudes')}
          className="relative overflow-hidden text-left p-4 sm:p-5 rounded-xl bg-white border border-[#E2E8F0] shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center gap-4 group"
        >
          <span className="absolute left-0 top-0 bottom-0 w-1 bg-[#2563EB]" aria-hidden="true" />
          <div className="w-12 h-12 rounded-full bg-[#1666D8] text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Clock className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-semibold text-[#334155] block truncate">
              En evaluación activa
            </span>
            <div className="flex items-center gap-2.5 mt-1.5">
              <span className="text-2xl sm:text-[26px] font-extrabold text-[#072146] tracking-tight leading-none">
                <AnimatedNumber value={countInEvaluation} />
              </span>
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#DBEAFE] text-[#1D4ED8] tabular-nums">
                <span>{evalSharePct.toFixed(0)}%</span>
              </span>
            </div>
          </div>
        </motion.button>

        {/* Card 3: Documentos pendientes */}
        <motion.button
          type="button"
          whileHover={shouldReduce ? undefined : { y: -2 }}
          transition={{ duration: 0.16 }}
          onClick={() => setActiveTab('documentos')}
          className="relative overflow-hidden text-left p-4 sm:p-5 rounded-xl bg-white border border-[#E2E8F0] shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center gap-4 group"
        >
          <span className="absolute left-0 top-0 bottom-0 w-1 bg-[#F59E0B]" aria-hidden="true" />
          <div className="w-12 h-12 rounded-full bg-[#F59E0B] text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-semibold text-[#334155] block truncate">
              Documentos pendientes
            </span>
            <div className="flex items-center gap-2.5 mt-1.5">
              <span className="text-2xl sm:text-[26px] font-extrabold text-[#072146] tracking-tight leading-none">
                <AnimatedNumber value={countPendingIndividualDocs} />
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                  countPendingIndividualDocs > 0
                    ? 'bg-[#FFEDD5] text-[#C2410C]'
                    : 'bg-[#DCFCE7] text-[#15803D]'
                }`}
              >
                {countPendingIndividualDocs > 0 && <AlertCircle className="w-3 h-3" />}
                <span>
                  {countPendingIndividualDocs > 0
                    ? `${pendingDocsRatioPct.toFixed(0)}% pend.`
                    : 'Al día'}
                </span>
              </span>
            </div>
          </div>
        </motion.button>

        {/* Card 4: Solicitudes finalizadas */}
        <motion.button
          type="button"
          whileHover={shouldReduce ? undefined : { y: -2 }}
          transition={{ duration: 0.16 }}
          onClick={() => setActiveTab('reportes')}
          className="relative overflow-hidden text-left p-4 sm:p-5 rounded-xl bg-white border border-[#E2E8F0] shadow-xs hover:shadow-md transition-all cursor-pointer flex items-center gap-4 group"
        >
          <span className="absolute left-0 top-0 bottom-0 w-1 bg-[#16A34A]" aria-hidden="true" />
          <div className="w-12 h-12 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-semibold text-[#334155] block truncate">
              Solicitudes finalizadas
            </span>
            <div className="flex items-center gap-2.5 mt-1.5">
              <span className="text-2xl sm:text-[26px] font-extrabold text-[#072146] tracking-tight leading-none">
                <AnimatedNumber value={countFinalized} />
              </span>
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#DCFCE7] text-[#15803D] tabular-nums">
                <span>{finalizedSharePct.toFixed(0)}%</span>
              </span>
            </div>
          </div>
        </motion.button>
      </motion.section>

      {/* 3. CHARTS & STATISTICS (EVOLUCIÓN + SOLICITUDES POR ESTADO) */}
      <motion.section variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* A. Evolución de solicitudes y montos (S/) */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#E2E8F0] shadow-xs p-5 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#073578]" />
              <h2 className="text-[15px] font-bold text-[#072146]">
                Evolución de solicitudes y montos (S/)
              </h2>
            </div>

            {/* Period Filter Tabs */}
            <div
              role="group"
              aria-label="Filtro de periodo del gráfico"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] self-start sm:self-auto"
            >
              {[
                { key: '6m' as const, label: '6 meses' },
                { key: '1y' as const, label: '1 año' },
                { key: 'custom' as const, label: 'Personalizado' }
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setEvolutionRange(opt.key)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    evolutionRange === opt.key
                      ? 'bg-[#1666D8] text-white shadow-2xs'
                      : 'text-[#475569] hover:text-[#072146]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {evolutionRange === 'custom' && (
            <div className="mb-3 p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 text-[#475569] font-medium">
                <span>Desde:</span>
                <input
                  type="month"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="px-2 py-1 rounded border border-[#CBD5E1] bg-white text-[#072146] font-mono text-[11px]"
                />
              </label>
              <label className="flex items-center gap-1.5 text-[#475569] font-medium">
                <span>Hasta:</span>
                <input
                  type="month"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="px-2 py-1 rounded border border-[#CBD5E1] bg-white text-[#072146] font-mono text-[11px]"
                />
              </label>
            </div>
          )}

          {/* Legend */}
          <div className="flex items-center justify-center gap-6 text-xs font-semibold text-[#334155] pb-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0A4395]" />
              <span>Solicitudes</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6]" />
              <span>Montos (S/)</span>
            </div>
          </div>

          {/* Interactive Hover Readout */}
          <div className="min-h-[26px] flex items-center justify-center mb-1">
            {hoveredMonthIdx !== null && chartNodes[hoveredMonthIdx] ? (
              <div className="inline-flex items-center gap-3 px-3 py-1 rounded-full bg-[#072146] text-white text-[11px] font-mono tabular-nums">
                <span className="font-sans font-bold text-[#93C5FD]">
                  {chartNodes[hoveredMonthIdx].label} ({chartNodes[hoveredMonthIdx].ym})
                </span>
                <span>·</span>
                <span>Solicitudes: {chartNodes[hoveredMonthIdx].count}</span>
                <span>·</span>
                <span>
                  Monto: S/ {chartNodes[hoveredMonthIdx].amount.toLocaleString('es-PE')}
                </span>
              </div>
            ) : (
              <span className="text-[11px] text-[#64748B]">
                Pasa el cursor sobre un mes para ver el detalle exacto
              </span>
            )}
          </div>

          {/* Combined Bars + Line SVG */}
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-52 min-w-[460px] overflow-visible"
              role="img"
              aria-label="Gráfico combinado de barras y líneas de solicitudes y montos mensuales"
            >
              {/* Horizontal Gridlines & Left/Right Axis Ticks */}
              {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                const y = padTop + plotH * (1 - step);
                const leftVal = Math.round(maxMonthlyCount * step);
                const rightVal = Math.round(maxMonthlyAmount * step);
                return (
                  <g key={step}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={svgW - padRight}
                      y2={y}
                      stroke={step === 0 ? '#CBD5E1' : '#E2E8F0'}
                      strokeDasharray={step === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fill="#475569"
                      fontSize="10"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {leftVal}
                    </text>
                    <text
                      x={svgW - padRight + 8}
                      y={y + 3.5}
                      textAnchor="start"
                      fill="#1D63DC"
                      fontSize="9.5"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {rightVal >= 1000 ? `S/${Math.round(rightVal / 1000)}k` : `S/${rightVal}`}
                    </text>
                  </g>
                );
              })}

              {/* Vertical Bars (Solicitudes por mes) */}
              {chartNodes.map((node, idx) => (
                <g
                  key={`bar-${node.ym}`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredMonthIdx(idx)}
                  onMouseLeave={() => setHoveredMonthIdx(null)}
                >
                  {/* Invisible hit area */}
                  <rect
                    x={node.cx - node.barW}
                    y={padTop}
                    width={node.barW * 2}
                    height={plotH}
                    fill="transparent"
                  />
                  {node.barH > 0 && (
                    <motion.rect
                      x={node.cx - node.barW / 2}
                      y={node.barY}
                      width={node.barW}
                      height={node.barH}
                      rx="4"
                      fill={hoveredMonthIdx === idx ? '#1666D8' : '#0A4395'}
                      initial={shouldReduce ? false : { scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      style={{ originY: `${padTop + plotH}px`, transformBox: 'fill-box' }}
                      transition={{ duration: 0.45, delay: idx * 0.03, ease: [0.16, 1, 0.3, 1] }}
                    />
                  )}
                </g>
              ))}

              {/* Line (Montos en S/) */}
              {linePathD && (
                <motion.path
                  key={`line-${evolutionRange}-${monthlySeries.length}`}
                  d={linePathD}
                  fill="none"
                  stroke="#1D63DC"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={shouldReduce ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                />
              )}

              {/* Hollow Circle Nodes & X Labels */}
              {chartNodes.map((node, idx) => {
                const isHovered = hoveredMonthIdx === idx;
                return (
                  <g
                    key={`node-${node.ym}`}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredMonthIdx(idx)}
                    onMouseLeave={() => setHoveredMonthIdx(null)}
                  >
                    <circle
                      cx={node.cx}
                      cy={node.lineY}
                      r={isHovered ? 5.5 : 4}
                      fill="#FFFFFF"
                      stroke="#1D63DC"
                      strokeWidth="2.4"
                    />
                    <text
                      x={node.cx}
                      y={padTop + plotH + 18}
                      textAnchor="middle"
                      fill={isHovered ? '#072146' : '#475569'}
                      fontWeight={isHovered ? '700' : '500'}
                      fontSize="10"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* B. Solicitudes por estado */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-[#E2E8F0] shadow-xs p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
            <div className="flex items-center gap-2">
              <PieChart className="w-4 h-4 text-[#073578]" />
              <h2 className="text-[15px] font-bold text-[#072146]">Solicitudes por estado</h2>
            </div>
            <span className="text-[11px] font-medium text-[#64748B]">Cálculo automático</span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 my-auto py-4">
            {/* Circular Donut Chart */}
            <div className="relative w-44 h-44 shrink-0">
              <svg viewBox="0 0 132 132" className="w-full h-full -rotate-90">
                <circle
                  cx="66"
                  cy="66"
                  r={donutRadius}
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="18"
                />
                {donutSegments.map((seg, idx) => {
                  const dash = (seg.pct / 100) * donutCircumference;
                  const offset = (cumulativePct / 100) * donutCircumference;
                  cumulativePct += seg.pct;
                  if (seg.pct <= 0) return null;
                  const isActive = hoveredStatusKey === seg.key;
                  return (
                    <motion.circle
                      key={seg.key}
                      cx="66"
                      cy="66"
                      r={donutRadius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isActive ? 21 : 18}
                      strokeDashoffset={-offset}
                      className="cursor-pointer transition-all"
                      initial={shouldReduce ? false : { strokeDasharray: `0 ${donutCircumference}` }}
                      animate={{ strokeDasharray: `${dash} ${donutCircumference}` }}
                      transition={{ duration: 0.7, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                      onMouseEnter={() => setHoveredStatusKey(seg.key)}
                      onMouseLeave={() => setHoveredStatusKey(null)}
                      onClick={() => setActiveTab('solicitudes')}
                    />
                  );
                })}
              </svg>

              {/* Center Counter */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeDonutInfo ? activeDonutInfo.key : 'total'}
                    initial={shouldReduce ? false : { opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    transition={{ duration: 0.15 }}
                  >
                    <span className="text-2xl font-extrabold text-[#072146] tabular-nums block leading-none">
                      {activeDonutInfo ? activeDonutInfo.count : totalDossiers}
                    </span>
                    <span className="text-[11px] font-semibold text-[#64748B] block mt-1">
                      {activeDonutInfo ? activeDonutInfo.label : 'Total'}
                    </span>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Vertical Legend */}
            <div className="space-y-3 w-full max-w-[200px] text-xs">
              {donutSegments.map((seg) => (
                <button
                  key={seg.key}
                  type="button"
                  onMouseEnter={() => setHoveredStatusKey(seg.key)}
                  onMouseLeave={() => setHoveredStatusKey(null)}
                  onClick={() => setActiveTab('solicitudes')}
                  className={`w-full flex items-start gap-2.5 text-left px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                    hoveredStatusKey === seg.key ? 'bg-[#F8FAFC]' : ''
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 mt-1"
                    style={{ backgroundColor: seg.color }}
                  />
                  <div className="leading-snug min-w-0">
                    <span className="font-semibold text-[#0F172A] block truncate">{seg.label}</span>
                    <span className="text-[11px] font-mono text-[#475569] tabular-nums">
                      ({seg.count}) {seg.pct.toFixed(1)}%
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.section>

      {/* 4. EXPEDIENTES RECIENTES TABLE (LAST 5) */}
      <motion.section
        variants={itemVariants}
        className="bg-white rounded-xl border border-[#E2E8F0] shadow-xs overflow-hidden"
      >
        {/* Navy Table Header Bar */}
        <div className="bg-[#062C65] text-white px-5 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#93C5FD]" />
            <h2 className="text-sm font-bold tracking-tight">Expedientes recientes</h2>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('expedientes')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0B3C82] hover:bg-[#1666D8] border border-white/25 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <span>Ver todos</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#334155] font-bold">
                <th className="py-3 pl-5 pr-3">Código</th>
                <th className="py-3 px-3">Solicitante</th>
                <th className="py-3 px-3">Fecha</th>
                <th className="py-3 px-3">Estado</th>
                <th className="py-3 pl-3 pr-5 text-right">Monto solicitado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {recentFiveDossiers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#64748B]">
                    No existen expedientes registrados aún en el sistema.
                  </td>
                </tr>
              ) : (
                recentFiveDossiers.map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => setSelectedDossierId(d.id)}
                    className="hover:bg-[#F8FAFC] transition-colors cursor-pointer group"
                  >
                    <td className="py-3 pl-5 pr-3 font-mono font-bold text-[#072146] group-hover:text-[#1666D8] whitespace-nowrap">
                      {d.code}
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#0F172A]">
                      {d.personal.fullName}
                    </td>
                    <td className="py-3 px-3 font-mono text-[#475569] tabular-nums whitespace-nowrap">
                      {formatDatePE(d.createdAt)}
                    </td>
                    <td className="py-3 px-3">{getTableStatusBadge(d)}</td>
                    <td className="py-3 pl-3 pr-5 text-right font-mono font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                      S/ {d.terms.requestedAmount.toLocaleString('es-PE')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.section>

      {/* 5. INSTITUTIONAL ROLE NOTICE */}
      <motion.div
        variants={itemVariants}
        className="pt-1 flex items-center gap-2 text-[11px] text-[#64748B]"
      >
        <ShieldCheck className="w-4 h-4 text-[#1666D8] shrink-0" />
        <span>
          EVALÚA PERÚ organiza y consolida información económica y documentaria de soporte; no aprueba ni rechaza créditos automáticamente.
        </span>
      </motion.div>
    </motion.div>
  );
};
