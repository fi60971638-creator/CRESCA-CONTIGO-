import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { useEvalua } from '../context/EvaluaContext';
import {
  Home,
  Folder,
  Send,
  User,
  Building2,
  CreditCard,
  BarChart3,
  FileSpreadsheet,
  FolderOpen,
  CheckCircle2,
  History,
  PieChart,
  Settings,
  LogOut,
  Search,
  Menu,
  X,
  ChevronDown,
  RotateCcw,
  Plus,
  Bell,
  Download,
  Upload,
  ShieldCheck,
  UserCog,
  MapPin
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

interface SidebarNavItem {
  key: string;
  label: string;
  tab: string;
  matchTabs?: string[];
  icon: React.ComponentType<{ className?: string }>;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const {
    currentUser,
    logout,
    activeTab,
    navigateTo,
    setActiveTab,
    globalSearchQuery,
    setGlobalSearchQuery,
    setIsNewDossierModalOpen,
    setSelectedDossierId,
    dossiers,
    financialRecords,
    auditLogs,
    resetAllData,
    exportBackupData,
    importBackupData
  } = useEvalua();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [backupImportStatus, setBackupImportStatus] = useState<string | null>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  const exportMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setShowExportMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const sidebarNavItems: SidebarNavItem[] = [
    {
      key: 'panel_principal',
      label: 'Panel principal',
      tab: 'panel_principal',
      matchTabs: ['panel_principal', 'inicio'],
      icon: Home
    },
    {
      key: 'expedientes',
      label: 'Expedientes',
      tab: 'expedientes',
      matchTabs: ['expedientes', 'registro_financiero', 'analisis_financiero'],
      icon: Folder
    },
    {
      key: 'solicitudes',
      label: 'Solicitudes',
      tab: 'solicitudes',
      icon: Send
    },
    {
      key: 'solicitante',
      label: 'Solicitante',
      tab: 'solicitante',
      matchTabs: ['solicitante', 'solicitantes'],
      icon: User
    },
    {
      key: 'negocio',
      label: 'Negocio y actividad económica',
      tab: 'negocio',
      icon: Building2
    },
    {
      key: 'credito',
      label: 'Solicitud de crédito',
      tab: 'credito',
      icon: CreditCard
    },
    {
      key: 'ingresos_gastos',
      label: 'Información económica',
      tab: 'ingresos_gastos',
      icon: BarChart3
    },
    {
      key: 'balance',
      label: 'Estados financieros',
      tab: 'balance',
      icon: FileSpreadsheet
    },
    {
      key: 'documentos',
      label: 'Documentos',
      tab: 'documentos',
      matchTabs: ['documentos', 'inventario_documentos'],
      icon: FolderOpen
    },
    {
      key: 'capacidad',
      label: 'Evaluación crediticia',
      tab: 'capacidad',
      matchTabs: ['capacidad', 'conclusion', 'referencias'],
      icon: CheckCircle2
    },
    {
      key: 'seguimiento',
      label: 'Seguimiento',
      tab: 'seguimiento',
      matchTabs: ['seguimiento', 'observaciones'],
      icon: History
    },
    {
      key: 'reportes',
      label: 'Reportes',
      tab: 'reportes',
      icon: PieChart
    },
    {
      key: 'configuracion',
      label: 'Configuración',
      tab: 'configuracion',
      matchTabs: ['configuracion', 'usuarios'],
      icon: Settings
    }
  ];

  const isNavItemActive = (item: SidebarNavItem) => {
    if (item.matchTabs) {
      return item.matchTabs.includes(activeTab);
    }
    return activeTab === item.tab;
  };

  const handleNavClick = (item: SidebarNavItem) => {
    navigateTo(item.tab, item.key, null);
    setIsMobileMenuOpen(false);
  };

  // Pending documents & active alerts for Notification Bell
  const pendingDocsAlerts = dossiers.flatMap((d) =>
    d.documents
      .filter((doc) => doc.status === 'Pendiente' || doc.status === 'Observado')
      .map((doc) => ({
        id: `${d.id}-${doc.id}`,
        dossierId: d.id,
        code: d.code,
        applicant: d.personal.fullName,
        docName: doc.name,
        status: doc.status
      }))
  );

  // Instant search results
  const searchResults = globalSearchQuery.trim()
    ? dossiers.filter((d) => {
        const q = globalSearchQuery.toLowerCase();
        return (
          d.code.toLowerCase().includes(q) ||
          d.personal.fullName.toLowerCase().includes(q) ||
          d.personal.documentNumber.toLowerCase().includes(q) ||
          d.business.businessName.toLowerCase().includes(q) ||
          d.personal.phone.includes(q)
        );
      })
    : [];

  const handleExportCSV = () => {
    const headers = [
      'Código',
      'Solicitante',
      'Documento',
      'Negocio',
      'Monto Solicitado (S/)',
      'Plazo (Meses)',
      'Cuota Estimada (S/)',
      'Excedente Post-Cuota (S/)',
      'Estado',
      'Fecha'
    ];
    const rows = dossiers.map((d) => [
      `"${d.code}"`,
      `"${d.personal.fullName}"`,
      `"${d.personal.documentType} ${d.personal.documentNumber}"`,
      `"${d.business.businessName}"`,
      d.terms.requestedAmount,
      d.terms.termMonths,
      d.terms.proposedInstallment,
      d.paymentCapacity.remainingSurplusAfterProposedInstallment,
      `"${d.status}"`,
      `"${d.createdAt}"`
    ]);
    const csv = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csv));
    link.setAttribute('download', `evalua_peru_expedientes_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShowExportMenu(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between bg-[#002855] text-white">
      {/* Brand Header */}
      <div className="px-5 pt-5 pb-4 flex items-center gap-3 shrink-0">
        <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center p-1 shrink-0">
          <img
            src="/assets/evalua-icono.png"
            alt="EVALÚA PERÚ"
            className="w-full h-full object-contain"
          />
        </div>
        <div className="leading-none">
          <span className="text-[19px] font-extrabold tracking-tight text-white block">
            EVALÚA
          </span>
          <span className="text-[10px] font-semibold tracking-[0.32em] text-slate-300 block mt-0.5">
            PERÚ
          </span>
        </div>
      </div>

      {/* Primary CTA Button (+ Nuevo expediente) */}
      <div className="px-4 pb-4 shrink-0">
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            setIsNewDossierModalOpen(true);
            setIsMobileMenuOpen(false);
          }}
          className="w-full py-2.5 px-4 rounded-lg bg-[#1666D8] hover:bg-[#1E75F0] text-white text-[13px] font-semibold shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Nuevo expediente</span>
        </motion.button>
      </div>

      {/* Scrollable 13-Item Left Navigation */}
      <nav aria-label="Navegación principal" className="overflow-y-auto flex-1 px-3 py-1 space-y-1">
        {sidebarNavItems.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(item);
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNavClick(item)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-[13px] transition-all duration-150 cursor-pointer text-left ${
                active
                  ? 'bg-[#1666D8] text-white font-semibold shadow-xs'
                  : 'text-slate-100 hover:text-white hover:bg-white/10 font-medium'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-200'}`} />
              <span className="truncate leading-snug">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Sidebar Bottom Location & Logout */}
      <div className="px-4 py-3.5 border-t border-white/10 shrink-0 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-slate-200 font-medium min-w-0">
          <MapPin className="w-3.5 h-3.5 text-slate-300 shrink-0" />
          <span className="truncate">Huánuco, Perú</span>
        </div>
        <button
          type="button"
          onClick={logout}
          title="Cerrar sesión"
          className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-[#0F172A] flex font-sans selection:bg-[#1666D8] selection:text-white">
      {/* Fixed Dark Navy Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-[#002855] flex-col shrink-0 sticky top-0 h-screen shadow-md z-40">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex">
          <div className="w-64 bg-[#002855] flex flex-col h-full shadow-2xl relative">
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              aria-label="Cerrar menú"
              className="absolute top-3.5 right-3 p-2 text-slate-200 hover:text-white rounded-lg hover:bg-white/10 z-10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {renderSidebarContent()}
          </div>
          <div className="flex-1" onClick={() => setIsMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean White Top Header */}
        <header className="h-16 bg-white border-b border-[#E2E6EC] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {/* Mobile menu trigger */}
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Abrir menú"
              className="lg:hidden p-2 rounded-md border border-[#CBD5E1] bg-white text-[#121212] hover:bg-[#F7F8FA] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Universal Search Input */}
            <div ref={searchRef} className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={globalSearchQuery}
                onFocus={() => setShowSearchDropdown(true)}
                onChange={(e) => {
                  setGlobalSearchQuery(e.target.value);
                  setShowSearchDropdown(true);
                }}
                placeholder="Buscar por DNI, RUC, cliente o código de expediente"
                className="w-full pl-10 pr-8 py-2 rounded-md bg-[#F7F8FA] border border-[#D1D5DB] text-xs font-medium text-[#121212] placeholder:text-[#6B7280] focus:outline-none focus:bg-white focus:border-[#004481] focus:ring-2 focus:ring-[#004481]/15 transition-colors"
              />
              {globalSearchQuery && (
                <button
                  onClick={() => {
                    setGlobalSearchQuery('');
                    setShowSearchDropdown(false);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#121212] text-xs font-bold cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Live Search Dropdown */}
              {showSearchDropdown && globalSearchQuery.trim() !== '' && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-lg border border-[#E2E6EC] shadow-sm overflow-hidden z-50">
                  <div className="px-3.5 py-2 bg-[#F7F8FA] border-b border-[#E2E6EC] text-[11px] font-semibold text-[#5B6573] flex items-center justify-between">
                    <span>Resultados ({searchResults.length})</span>
                    <button
                      onClick={() => {
                        setShowSearchDropdown(false);
                        setActiveTab('solicitudes');
                      }}
                      className="text-[#1464A5] hover:underline cursor-pointer"
                    >
                      Ver en solicitudes
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#E2E6EC]">
                    {searchResults.length === 0 ? (
                      <div className="p-4 text-center text-xs text-[#5B6573]">
                        No se encontraron expedientes para "{globalSearchQuery}".
                      </div>
                    ) : (
                      searchResults.map((d) => (
                        <button
                          key={d.id}
                          onClick={() => {
                            setSelectedDossierId(d.id);
                            setShowSearchDropdown(false);
                          }}
                          className="w-full px-4 py-2.5 text-left hover:bg-[#F7F8FA] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#121212] truncate">
                              {d.personal.fullName}
                            </div>
                            <div className="text-[11px] text-[#5B6573] font-mono truncate">
                              {d.code} · {d.personal.documentType} {d.personal.documentNumber} · {d.business.businessName}
                            </div>
                          </div>
                          <span className="text-xs font-bold text-[#004481] font-mono shrink-0 tabular-nums">
                            S/ {d.terms.requestedAmount.toLocaleString('es-PE')}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Respaldar / Exportar Dropdown */}
            <div ref={exportMenuRef} className="relative">
              <button
                onClick={() => setShowExportMenu((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white hover:bg-[#F7F8FA] text-[#121212] border border-[#CBD5E1] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#004481]" />
                <span className="hidden sm:inline">Respaldar / Exportar</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#6B7280]" />
              </button>

              {showExportMenu && (
                <div className="absolute right-0 mt-1.5 w-60 bg-white rounded-lg border border-[#E2E6EC] shadow-sm p-1.5 z-50 text-xs">
                  <button
                    onClick={() => {
                      setShowExportMenu(false);
                      setShowBackupModal(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md hover:bg-[#F7F8FA] text-[#121212] hover:text-[#004481] font-medium text-left cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#004481]" />
                    <span>Copia de seguridad (JSON)</span>
                  </button>
                  <button
                    onClick={handleExportCSV}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md hover:bg-[#F7F8FA] text-[#121212] hover:text-[#028448] font-medium text-left cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-[#028448]" />
                    <span>Exportar cartera (Excel/CSV)</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowExportMenu(false);
                      setActiveTab('reportes');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md hover:bg-[#F7F8FA] text-[#121212] font-medium text-left cursor-pointer"
                  >
                    <BarChart3 className="w-4 h-4 text-[#5B6573]" />
                    <span>Centro de reportes</span>
                  </button>
                  <div className="my-1 border-t border-[#E2E6EC]" />
                  <button
                    onClick={() => {
                      setShowExportMenu(false);
                      setShowResetConfirm(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md hover:bg-[#FFFBEB] text-[#5B6573] hover:text-[#B45309] font-medium text-left cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4 text-[#B45309]" />
                    <span>Restablecer datos demo</span>
                  </button>
                </div>
              )}
            </div>

            {/* Real Notifications Bell */}
            <div ref={notifRef} className="relative">
              <button
                onClick={() => setShowNotifications((v) => !v)}
                aria-label="Notificaciones y pendientes"
                className="relative p-2 rounded-md bg-white hover:bg-[#F7F8FA] border border-[#CBD5E1] text-[#374151] hover:text-[#121212] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {pendingDocsAlerts.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded bg-[#C81E1E] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {pendingDocsAlerts.length}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-1.5 w-80 bg-white rounded-lg border border-[#E2E6EC] shadow-sm overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-[#E2E6EC] flex items-center justify-between bg-[#F7F8FA]">
                    <span className="text-xs font-bold text-[#121212]">
                      Documentos pendientes ({pendingDocsAlerts.length})
                    </span>
                    <button
                      onClick={() => {
                        setShowNotifications(false);
                        setActiveTab('inventario_documentos');
                      }}
                      className="text-[11px] font-semibold text-[#1464A5] hover:underline cursor-pointer"
                    >
                      Gestionar
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#E2E6EC]">
                    {pendingDocsAlerts.length === 0 ? (
                      <div className="p-5 text-center text-xs text-[#5B6573]">
                        Todos los documentos de sustento se encuentran al día.
                      </div>
                    ) : (
                      pendingDocsAlerts.slice(0, 8).map((item) => (
                        <button
                          key={item.id}
                          onClick={() => {
                            setSelectedDossierId(item.dossierId);
                            setShowNotifications(false);
                          }}
                          className="w-full px-4 py-2.5 text-left hover:bg-[#F7F8FA] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-mono font-bold text-[#004481]">{item.code}</span>
                            <span className="text-[#B45309] font-semibold">{item.status}</span>
                          </div>
                          <p className="text-xs font-semibold text-[#121212] truncate mt-0.5">{item.docName}</p>
                          <p className="text-[11px] text-[#5B6573] truncate">{item.applicant}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div ref={userMenuRef} className="relative">
              <button
                onClick={() => setShowUserMenu((v) => !v)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-white hover:bg-[#F7F8FA] border border-[#CBD5E1] text-xs font-semibold text-[#121212] transition-colors cursor-pointer whitespace-nowrap"
              >
                <div className="w-6 h-6 rounded bg-[#F0F5FA] text-[#004481] flex items-center justify-center font-bold shrink-0">
                  <User className="w-3.5 h-3.5" />
                </div>
                <span className="hidden md:inline max-w-[120px] truncate">
                  {currentUser?.role === 'admin' ? 'Administrador' : currentUser?.name || 'Analista'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#6B7280]" />
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-1.5 w-64 bg-white rounded-lg border border-[#E2E6EC] shadow-sm p-2 z-50 text-xs">
                  <div className="px-3 py-2 border-b border-[#E2E6EC] mb-1">
                    <p className="font-bold text-[#121212] truncate">{currentUser?.name}</p>
                    <p className="text-[11px] text-[#5B6573] truncate">{currentUser?.roleTitle}</p>
                    <p className="text-[10px] text-[#6B7280] truncate mt-0.5">{currentUser?.agency}</p>
                  </div>
                  {currentUser?.role === 'admin' && (
                    <button
                      onClick={() => {
                        setShowUserMenu(false);
                        setActiveTab('usuarios');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md hover:bg-[#F7F8FA] text-[#121212] font-medium text-left cursor-pointer"
                    >
                      <UserCog className="w-4 h-4 text-[#004481]" />
                      <span>Administrar usuarios y roles</span>
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      setActiveTab('configuracion');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md hover:bg-[#F7F8FA] text-[#121212] font-medium text-left cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-[#5B6573]" />
                    <span>Parámetros y auditoría ({auditLogs.length})</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md hover:bg-[#FEF2F2] text-[#C81E1E] font-medium text-left mt-1 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Cerrar sesión</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 bg-[#F4F7FB]">
          {children}
        </main>
      </div>

      {/* MODAL: Copia de Seguridad y Respaldo (Exportar e Importar JSON) */}
      {showBackupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#072146]/40 p-4">
          <div className="w-full max-w-lg bg-white rounded-lg border border-[#E2E6EC] overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#E2E6EC] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-md bg-[#F0F5FA] text-[#004481] flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#121212]">Copias de Seguridad y Respaldo</h3>
                  <p className="text-[11px] text-[#5B6573]">Portabilidad y protección de expedientes en formato JSON</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowBackupModal(false);
                  setBackupImportStatus(null);
                }}
                className="text-[#5B6573] hover:text-[#121212] p-1.5 rounded-md hover:bg-[#F7F8FA] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-[#374151]">
              <div className="p-4 rounded-md border border-[#E2E6EC] bg-[#F7F8FA] flex items-center justify-between gap-4">
                <div>
                  <span className="font-bold text-sm text-[#121212] block">Exportar respaldo completo</span>
                  <span className="text-[11px] text-[#5B6573] block mt-0.5">
                    Incluye {dossiers.length} expedientes, {financialRecords.length} análisis financieros y {auditLogs.length} registros de auditoría.
                  </span>
                </div>
                <button
                  onClick={exportBackupData}
                  className="px-4 py-2 bg-[#004481] hover:bg-[#072146] text-white font-semibold rounded-md flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar JSON</span>
                </button>
              </div>

              <div className="p-4 rounded-md border border-[#E2E6EC] bg-[#F7F8FA] space-y-2.5">
                <span className="font-bold text-sm text-[#121212] flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-[#004481]" />
                  <span>Restaurar desde archivo de respaldo</span>
                </span>
                <span className="text-[11px] text-[#5B6573] block">
                  Seleccione un archivo <code className="font-mono bg-white px-1 py-0.5 rounded border border-[#E2E6EC]">.json</code> exportado previamente desde EVALÚA PERÚ:
                </span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        const content = event.target?.result as string;
                        const res = importBackupData(content);
                        if (res.success) {
                          setBackupImportStatus('Copia de seguridad restaurada correctamente.');
                        } else {
                          setBackupImportStatus(`Error: ${res.error}`);
                        }
                      };
                      reader.readAsText(file);
                    }
                  }}
                  className="w-full text-xs text-[#5B6573] file:mr-3 file:py-2 file:px-3.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#004481] file:text-white hover:file:bg-[#072146] cursor-pointer"
                />

                {backupImportStatus && (
                  <div
                    className={`p-3 rounded-md text-xs font-semibold ${
                      backupImportStatus.includes('Error')
                        ? 'bg-[#FEF2F2] text-[#C81E1E] border border-[#FECACA]'
                        : 'bg-[#ECFDF5] text-[#028448] border border-[#A7F3D0]'
                    }`}
                  >
                    {backupImportStatus}
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#F7F8FA] border-t border-[#E2E6EC] flex justify-end">
              <button
                onClick={() => {
                  setShowBackupModal(false);
                  setBackupImportStatus(null);
                }}
                className="px-4 py-2 bg-white border border-[#CBD5E1] hover:bg-[#F7F8FA] text-[#121212] rounded-md font-semibold text-xs cursor-pointer transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#072146]/40 p-4">
          <div className="w-full max-w-sm bg-white border border-[#E2E6EC] rounded-lg p-6 space-y-4">
            <h4 className="text-base font-bold text-[#121212]">¿Restablecer datos de demostración?</h4>
            <p className="text-xs text-[#5B6573] leading-relaxed">
              Esta acción recargará los expedientes ficticios de demostración en soles (S/) y limpiará las modificaciones locales actuales.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 rounded-md border border-[#CBD5E1] bg-white text-xs font-semibold text-[#121212] hover:bg-[#F7F8FA] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  resetAllData();
                  setShowResetConfirm(false);
                }}
                className="px-4 py-2 rounded-md bg-[#004481] hover:bg-[#072146] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Confirmar reinicio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
