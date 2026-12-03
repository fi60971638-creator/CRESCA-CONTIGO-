import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  User,
  CreditEvaluationDossier,
  ApplicationStatus,
  TimelineEvent,
  AuditLog,
  DocumentControlItem,
  FinancialObligation,
  InventoryItem,
  AccountReceivableItem,
  AccountPayableItem,
  PersonalReference,
  VisitVerificationData,
  QualitativeAnalysisData,
  InventoryMetadata,
  InventoryValuationSnapshot,
  BalanceSheetDetail,
  BalanceSheetSnapshot
} from '../types/evalua';
import {
  FinancialRecordFile,
  FinancialItem,
  ObligationRecord,
  SupportDocumentRecord
} from '../types/financialRecord';
import {
  INITIAL_USERS,
  INITIAL_DOSSIERS,
  INITIAL_AUDIT_LOGS
} from '../data/initialData';
import { INITIAL_FINANCIAL_RECORDS } from '../data/initialFinancialRecords';
import {
  calculateBalanceSheet,
  calculateInventoryTotalValue,
  hydrateBalanceSheetDetail,
  flattenDetailToBalanceSheetData,
  hydrateBalanceObligations,
  calculateTotalObligations,
  calculateIncomeStatement,
  calculateCashFlow,
  calculatePaymentCapacity,
  calculateFinancialRatios,
  computeHierarchicalBalanceSummary,
  getSuggestedInventoryCategories
} from '../utils/financialCalculations';

export const DRAFT_DOSSIER_ID = '__draft__';

export function createBlankDraftDossier(currentUser?: User | null): CreditEvaluationDossier {
  const zeroIncome = {
    monthlySales: 0,
    otherBusinessIncome: 0,
    totalBusinessIncome: 0,
    salaryIncome: 0,
    feesIncome: 0,
    rentalIncome: 0,
    otherPersonalIncome: 0,
    totalPersonalIncome: 0,
    totalMonthlyIncome: 0
  };
  const zeroCostOfSales = {
    merchandisePurchases: 0,
    rawMaterials: 0,
    freightCost: 0,
    transportSalesCost: 0,
    otherSalesCosts: 0,
    totalCostOfSales: 0,
    grossProfit: 0
  };
  const zeroBizExpenses = {
    rent: 0,
    utilities: 0,
    internetPhone: 0,
    payroll: 0,
    transportBusiness: 0,
    maintenance: 0,
    advertising: 0,
    commissions: 0,
    otherBusinessExpenses: 0,
    totalBusinessExpenses: 0,
    operatingResult: 0
  };
  const zeroFamilyExpenses = {
    food: 0,
    housing: 0,
    education: 0,
    health: 0,
    transport: 0,
    utilitiesFamily: 0,
    communication: 0,
    otherFamilyExpenses: 0,
    totalFamilyExpenses: 0
  };
  const zeroIncomeStatement = {
    salesIncome: 0,
    costOfSales: 0,
    grossProfit: 0,
    operatingExpenses: 0,
    operatingResult: 0,
    otherIncome: 0,
    otherExpenses: 0,
    resultBeforeFinancialObligations: 0,
    financialInstallments: 0,
    availableResult: 0
  };
  const zeroBalance = calculateBalanceSheet(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
  const zeroCashFlow = {
    salesFlow: 0,
    salaryFlow: 0,
    otherIncomeFlow: 0,
    collectionsFlow: 0,
    totalCashInflow: 0,
    purchasesFlow: 0,
    businessExpensesFlow: 0,
    familyExpensesFlow: 0,
    creditInstallmentsFlow: 0,
    otherOutflow: 0,
    totalCashOutflow: 0,
    netCashFlow: 0,
    isPositive: true
  };
  const zeroCapacity = {
    monthlyIncome: 0,
    monthlyExpenses: 0,
    currentFinancialObligations: 0,
    availableFlow: 0,
    proposedInstallment: 0,
    remainingSurplusAfterProposedInstallment: 0
  };
  const zeroRatios = {
    indebtednessRatio: 0,
    financialBurdenRatio: 0,
    debtCoverageRatio: 0
  };

  return {
    id: DRAFT_DOSSIER_ID,
    code: 'NUEVO',
    status: 'registrada',
    createdAt: '',
    updatedAt: '',
    assignedAnalystId: currentUser?.id || 'usr-admin-hco',
    assignedAnalystName: currentUser?.name || '',
    assignedAnalystRole: currentUser?.roleTitle || '',
    agency: currentUser?.agency || 'Agencia Principal - Huánuco',
    personal: {
      firstNames: '',
      paternalSurname: '',
      maternalSurname: '',
      fullName: '',
      documentType: 'DNI',
      documentNumber: '',
      birthDate: '',
      age: 0,
      maritalStatus: 'Soltero(a)',
      dependentsCount: 0,
      homeAddress: '',
      district: '',
      province: '',
      department: '',
      phone: '',
      email: ''
    },
    business: {
      businessName: '',
      activityType: '',
      sector: 'Comercio',
      businessAddress: '',
      operatingTimeYears: 0,
      operatingTimeMonths: 0,
      businessType: 'Propio',
      employeesCount: 0,
      formality: 'Formal (RUC 10 / 20)',
      activityDescription: ''
    },
    terms: {
      creditProduct: '',
      requestedAmount: 0,
      termMonths: 0,
      paymentFrequency: 'Mensual',
      estimatedPaymentDate: '',
      destination: 'Capital de trabajo',
      destinationDescription: '',
      proposedInstallment: 0
    },
    income: zeroIncome,
    costOfSales: zeroCostOfSales,
    businessExpenses: zeroBizExpenses,
    familyExpenses: zeroFamilyExpenses,
    incomeStatement: zeroIncomeStatement,
    balanceSheet: zeroBalance,
    balanceSheetDetail: {
      balanceDate: '',
      evaluationPeriod: '',
      currency: 'S/',
      isDraft: true,
      currentAssets: [
        {
          id: 'ca-caja',
          category: 'Caja',
          name: 'Caja (Efectivo disponible)',
          description: '',
          amount: 0,
          recordedDate: '',
          supportDocument: '',
          verificationStatus: 'Pendiente de verificación'
        },
        {
          id: 'ca-bancos',
          category: 'Bancos',
          name: 'Bancos (Cuentas bancarias)',
          description: '',
          amount: 0,
          recordedDate: '',
          supportDocument: '',
          verificationStatus: 'Pendiente de verificación'
        },
        {
          id: 'ca-cxc',
          category: 'Cuentas por cobrar',
          name: 'Cuentas por cobrar comerciales',
          description: '',
          amount: 0,
          recordedDate: '',
          supportDocument: '',
          verificationStatus: 'Pendiente de verificación'
        },
        {
          id: 'ca-inventarios',
          category: 'Inventarios',
          name: 'Inventarios',
          description: '',
          amount: 0,
          recordedDate: '',
          supportDocument: '',
          verificationStatus: 'Pendiente de verificación',
          isInventoryLinked: true
        },
        {
          id: 'ca-anticipos',
          category: 'Anticipos a proveedores',
          name: 'Anticipos a proveedores',
          description: '',
          amount: 0,
          recordedDate: '',
          supportDocument: '',
          verificationStatus: 'Pendiente de verificación'
        },
        {
          id: 'ca-otros',
          category: 'Otros activos corrientes',
          name: 'Otros activos corrientes',
          description: '',
          amount: 0,
          recordedDate: '',
          supportDocument: '',
          verificationStatus: 'Pendiente de verificación'
        }
      ],
      nonCurrentAssets: [],
      equityBreakdown: {
        contributedCapital: 0,
        retainedEarnings: 0,
        periodResult: 0,
        otherEquityAccounts: []
      },
      observations: []
    },
    balanceSnapshots: [],
    obligations: [],
    cashFlow: zeroCashFlow,
    paymentCapacity: zeroCapacity,
    ratios: zeroRatios,
    inventory: [],
    inventoryMeta: {
      inventoryDate: '',
      responsibleName: '',
      location: '',
      generalObservations: '',
      verificationStatus: 'Pendiente de verificación',
      declaredTotalValue: undefined,
      customCategories: getSuggestedInventoryCategories('Comercio', ''),
      observationsLog: []
    },
    inventorySnapshots: [],
    accountsReceivable: [],
    accountsPayable: [],
    references: [],
    visitVerification: {
      visitDate: '',
      addressVisited: '',
      personContacted: '',
      informationVerified: '',
      observations: '',
      verifiedBy: ''
    },
    documents: [],
    qualitative: {
      activityExperience: '',
      businessStability: '',
      businessOrganization: '',
      referencesSummary: '',
      visitSummary: '',
      analystComments: '',
      analystConclusion: '',
      finalObservations: ''
    },
    timeline: []
  };
}

export interface SavedSessionSummary {
  userId: string;
  email: string;
  name: string;
  roleTitle: string;
  savedAt: string;
}

interface EvaluaContextType {
  // Auth & Roles
  currentUser: User | null;
  users: User[];
  savedSession: SavedSessionSummary | null;
  setCurrentUser: (user: User | null) => void;
  login: (email: string, pass: string, asAdmin?: boolean, rememberMe?: boolean) => { success: boolean; error?: string };
  loginWithSavedSession: () => { success: boolean; error?: string };
  loginQuickAccess: (rememberMe?: boolean) => { success: boolean; error?: string };
  clearSavedSession: () => void;
  logout: () => void;
  switchUserRole: (userId: string) => void;

  // Navigation & UI
  activeTab: string;
  setActiveTab: (tab: string) => void;
  activeNavKey: string;
  activeSubSection: string | null;
  navigateTo: (tab: string, navKey?: string, subSection?: string | null) => void;
  selectedDossierId: string | null;
  setSelectedDossierId: (id: string | null) => void;
  modalInitialTab: string;
  setModalInitialTab: (tab: string) => void;
  openDossierWithTab: (id: string, tab: string) => void;
  isNewDossierModalOpen: boolean;
  setIsNewDossierModalOpen: (open: boolean) => void;
  isPrintModalOpen: boolean;
  setIsPrintModalOpen: (open: boolean) => void;

  // Search & Filters
  globalSearchQuery: string;
  setGlobalSearchQuery: (query: string) => void;

  // Dossiers & Blank Draft Workspace
  dossiers: CreditEvaluationDossier[];
  draftDossier: CreditEvaluationDossier;
  resetDraftDossier: () => void;
  commitDraftToDossier: (overrides?: Partial<CreditEvaluationDossier>) => CreditEvaluationDossier;
  createDossier: (dossier: Omit<CreditEvaluationDossier, 'id' | 'code' | 'createdAt' | 'updatedAt' | 'timeline'>) => CreditEvaluationDossier;
  updateDossier: (id: string, updates: Partial<CreditEvaluationDossier>) => void;
  deleteDossier: (id: string) => void;
  updateDossierStatus: (id: string, status: ApplicationStatus, observation: string, nextAction?: string) => void;

  // Sub-modules updates
  updateDossierDocuments: (dossierId: string, documents: DocumentControlItem[]) => void;
  toggleDocStatus: (dossierId: string, docId: string, newStatus: DocumentControlItem['status']) => void;
  updateDossierObligations: (dossierId: string, obligations: FinancialObligation[]) => void;
  updateDossierInventory: (dossierId: string, inventory: InventoryItem[], inventoryMeta?: InventoryMetadata) => void;
  saveInventoryValuation: (
    dossierId: string,
    inventory: InventoryItem[],
    inventoryMeta: InventoryMetadata,
    saveToHistory?: boolean
  ) => void;
  saveHierarchicalBalance: (
    dossierId: string,
    detail: BalanceSheetDetail,
    obligations: FinancialObligation[],
    saveSnapshot?: boolean
  ) => void;
  updateDossierReceivables: (dossierId: string, receivables: AccountReceivableItem[]) => void;
  updateDossierPayables: (dossierId: string, payables: AccountPayableItem[]) => void;
  updateDossierReferences: (dossierId: string, references: PersonalReference[]) => void;
  updateDossierVisit: (dossierId: string, visit: VisitVerificationData) => void;
  updateDossierQualitative: (dossierId: string, qualitative: QualitativeAnalysisData) => void;
  addTimelineEvent: (dossierId: string, event: Omit<TimelineEvent, 'id'>) => void;

  // Financial Client Records Module (Registro y Análisis de Información Financiera)
  financialRecords: FinancialRecordFile[];
  selectedFinancialRecordId: string | null;
  setSelectedFinancialRecordId: (id: string | null) => void;
  createFinancialRecord: (record: Omit<FinancialRecordFile, 'id' | 'code' | 'createdAt' | 'updatedAt' | 'auditTrail'>) => FinancialRecordFile;
  updateFinancialRecord: (id: string, updates: Partial<FinancialRecordFile>, changeTabName?: string, changeDetails?: string) => void;
  deleteFinancialRecord: (id: string) => void;
  addFinancialItem: (recordId: string, item: Omit<FinancialItem, 'id'>) => void;
  updateFinancialItem: (recordId: string, itemId: string, updates: Partial<FinancialItem>) => void;
  deleteFinancialItem: (recordId: string, itemId: string) => void;
  addObligation: (recordId: string, obligation: Omit<ObligationRecord, 'id'>) => void;
  updateObligation: (recordId: string, obligationId: string, updates: Partial<ObligationRecord>) => void;
  deleteObligation: (recordId: string, obligationId: string) => void;
  addSupportDocument: (recordId: string, doc: Omit<SupportDocumentRecord, 'id' | 'uploadedAt'>) => void;
  updateSupportDocument: (recordId: string, docId: string, updates: Partial<SupportDocumentRecord>) => void;
  deleteSupportDocument: (recordId: string, docId: string) => void;
  addAuditHistoryEntry: (recordId: string, action: string, changedTab: string, details: string) => void;

  // Admin users management
  addUser: (user: Omit<User, 'id' | 'createdAt'>) => void;
  updateUser: (id: string, updates: Partial<User>) => void;
  toggleUserActive: (id: string) => void;

  // Audit & Backup Data Management
  auditLogs: AuditLog[];
  logAuditEvent: (action: string, details: string, targetCode?: string) => void;
  resetAllData: () => void;
  exportBackupData: () => void;
  importBackupData: (jsonString: string) => { success: boolean; error?: string };
}

const STORAGE_KEYS = {
  CURRENT_USER: 'evalua_v2_user',
  USERS: 'evalua_v2_users',
  DOSSIERS: 'evalua_v2_dossiers',
  AUDIT: 'evalua_v2_audit',
  FINANCIAL_RECORDS: 'evalua_v2_financial_records',
  SAVED_SESSION: 'evalua_v2_saved_session',
  REMEMBER_PREF: 'evalua_v2_remember_pref'
};

const LEGACY_USER_EMAILS = new Set([
  'carlos.mendez@evalua.pe',
  'elena.ramos@evalua.pe',
  'patricia.valdivia@evalua.pe',
  'jorge.morales@evalua.pe'
]);

const LEGACY_USER_IDS = new Set([
  'usr-1',
  'usr-2',
  'usr-3',
  'usr-4',
  'usr-zonyu'
]);

const LEGACY_USER_NAMES = new Set([
  'Carlos Méndez Salazar',
  'Elena Ramos Quispe',
  'Dra. Patricia Valdivia',
  'Jorge Luis Morales',
  'Zonyu Kim'
]);

const isLegacyUser = (u?: Partial<User> | null): boolean => {
  if (!u) return false;
  if (u.id && LEGACY_USER_IDS.has(u.id)) return true;
  if (u.email && LEGACY_USER_EMAILS.has(u.email.toLowerCase())) return true;
  if (u.name && LEGACY_USER_NAMES.has(u.name)) return true;
  return false;
};

const EvaluaContext = createContext<EvaluaContextType | undefined>(undefined);

export const EvaluaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<User[]>(() => {
    const primaryAdmin = INITIAL_USERS[0];
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.USERS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter((u: User) => !isLegacyUser(u));
          const updated = filtered.map((u: User) =>
            u.id === primaryAdmin.id ||
            u.email.toLowerCase() === 'admin@evalua.pe' ||
            u.email.toLowerCase() === primaryAdmin.email.toLowerCase()
              ? { ...u, email: primaryAdmin.email, password: primaryAdmin.password, active: true }
              : u
          );
          if (updated.length === 0) {
            return INITIAL_USERS;
          }
          const hasPrimary = updated.some(
            (u: User) => u.id === primaryAdmin.id || u.email.toLowerCase() === primaryAdmin.email.toLowerCase()
          );
          if (!hasPrimary) {
            return [primaryAdmin, ...updated];
          }
          return updated;
        }
      }
      return INITIAL_USERS;
    } catch {
      return INITIAL_USERS;
    }
  });

  const [rememberPref, setRememberPref] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.REMEMBER_PREF);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [savedSession, setSavedSession] = useState<SavedSessionSummary | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SAVED_SESSION);
      if (!saved) return null;
      const parsed = JSON.parse(saved) as SavedSessionSummary;
      if (LEGACY_USER_IDS.has(parsed.userId) || LEGACY_USER_EMAILS.has(parsed.email?.toLowerCase())) {
        return null;
      }
      if (parsed.userId === INITIAL_USERS[0].id) {
        return {
          ...parsed,
          email: INITIAL_USERS[0].email,
          name: INITIAL_USERS[0].name,
          roleTitle: INITIAL_USERS[0].roleTitle
        };
      }
      return parsed;
    } catch {
      return null;
    }
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const localSaved = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      const sessionSaved = sessionStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      const raw = localSaved || sessionSaved;
      if (!raw) return null;
      const parsed = JSON.parse(raw) as User;
      if (isLegacyUser(parsed)) return null;
      if (parsed.id === INITIAL_USERS[0].id) {
        return { ...parsed, email: INITIAL_USERS[0].email, password: INITIAL_USERS[0].password };
      }
      return parsed;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTabState] = useState<string>('panel_principal');
  const [activeNavKey, setActiveNavKey] = useState<string>('panel_principal');
  const [activeSubSection, setActiveSubSection] = useState<string | null>(null);

  const setActiveTab = (tab: string) => {
    setActiveTabState(tab);
    setActiveNavKey(tab);
    setActiveSubSection(null);
  };

  const navigateTo = (tab: string, navKey?: string, subSection?: string | null) => {
    setActiveTabState(tab);
    setActiveNavKey(navKey || tab);
    setActiveSubSection(subSection ?? null);
  };

  const [selectedDossierId, setSelectedDossierId] = useState<string | null>(null);
  const [draftDossier, setDraftDossier] = useState<CreditEvaluationDossier>(() => createBlankDraftDossier(null));
  const [modalInitialTab, setModalInitialTab] = useState<string>('solicitante');
  const [isNewDossierModalOpen, setIsNewDossierModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  const resetDraftDossier = () => {
    setDraftDossier(createBlankDraftDossier(currentUser));
  };

  const openDossierWithTab = (id: string, tab: string) => {
    setModalInitialTab(tab);
    setSelectedDossierId(id);
  };

  const [dossiers, setDossiers] = useState<CreditEvaluationDossier[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DOSSIERS);
      if (!saved) return INITIAL_DOSSIERS;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return INITIAL_DOSSIERS;
      return parsed.map((d: CreditEvaluationDossier) => {
        const useAdminFallback = d.assignedAnalystId === 'usr-1' || d.assignedAnalystName === 'Carlos Méndez Salazar';
        const hasLegacyAnalyst =
          LEGACY_USER_IDS.has(d.assignedAnalystId) || LEGACY_USER_NAMES.has(d.assignedAnalystName);
        return {
          ...d,
          assignedAnalystId: hasLegacyAnalyst
            ? useAdminFallback
              ? 'usr-admin-hco'
              : 'usr-analista-hco'
            : d.assignedAnalystId,
          assignedAnalystName: hasLegacyAnalyst
            ? useAdminFallback
              ? 'Asesor Principal - Huánuco'
              : 'Analista de Riesgos Huánuco'
            : d.assignedAnalystName,
          assignedAnalystRole: hasLegacyAnalyst
            ? useAdminFallback
              ? 'Asesor de Negocios & Administrador'
              : 'Analista de Crédito y Riesgos'
            : d.assignedAnalystRole,
          visitVerification:
            d.visitVerification && LEGACY_USER_NAMES.has(d.visitVerification.verifiedBy)
              ? {
                  ...d.visitVerification,
                  verifiedBy:
                    d.visitVerification.verifiedBy === 'Carlos Méndez Salazar'
                      ? 'Asesor Principal - Huánuco'
                      : 'Analista de Riesgos Huánuco'
                }
              : d.visitVerification,
          timeline: Array.isArray(d.timeline)
            ? d.timeline.map(ev =>
                LEGACY_USER_NAMES.has(ev.responsibleName)
                  ? {
                      ...ev,
                      responsibleName:
                        ev.responsibleName === 'Carlos Méndez Salazar'
                          ? 'Asesor Principal - Huánuco'
                          : 'Analista de Riesgos Huánuco',
                      responsibleRole:
                        ev.responsibleName === 'Carlos Méndez Salazar'
                          ? 'Asesor de Negocios & Administrador'
                          : 'Analista de Crédito y Riesgos'
                    }
                  : ev
              )
            : d.timeline
        };
      });
    } catch {
      return INITIAL_DOSSIERS;
    }
  });

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.AUDIT);
      if (!saved) return INITIAL_AUDIT_LOGS;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return INITIAL_AUDIT_LOGS;
      return parsed.map((log: AuditLog) => {
        if (!LEGACY_USER_IDS.has(log.userId) && !LEGACY_USER_NAMES.has(log.userName)) {
          return log;
        }
        const isPrimary = log.userId === 'usr-1' || log.userName === 'Carlos Méndez Salazar' || log.userName === 'Zonyu Kim';
        return {
          ...log,
          userId: isPrimary ? 'usr-admin-hco' : 'usr-analista-hco',
          userName: isPrimary ? 'Asesor Principal - Huánuco' : 'Analista de Riesgos Huánuco'
        };
      });
    } catch {
      return INITIAL_AUDIT_LOGS;
    }
  });

  const [financialRecords, setFinancialRecords] = useState<FinancialRecordFile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.FINANCIAL_RECORDS);
      if (!saved) return INITIAL_FINANCIAL_RECORDS;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return INITIAL_FINANCIAL_RECORDS;
      return parsed.map((r: FinancialRecordFile) => {
        const hasLegacy = LEGACY_USER_IDS.has(r.advisorId) || LEGACY_USER_NAMES.has(r.advisorName);
        const isPrimary = r.advisorId === 'usr-1' || r.advisorId === 'usr-zonyu' || r.advisorName === 'Carlos Méndez Salazar' || r.advisorName === 'Zonyu Kim';
        return {
          ...r,
          advisorId: hasLegacy ? (isPrimary ? 'usr-admin-hco' : 'usr-analista-hco') : r.advisorId,
          advisorName: hasLegacy ? (isPrimary ? 'Asesor Principal - Huánuco' : 'Analista de Riesgos Huánuco') : r.advisorName,
          auditTrail: Array.isArray(r.auditTrail)
            ? r.auditTrail.map(a =>
                LEGACY_USER_NAMES.has(a.advisorName)
                  ? {
                      ...a,
                      advisorName:
                        a.advisorName === 'Elena Ramos Quispe'
                          ? 'Analista de Riesgos Huánuco'
                          : 'Asesor Principal - Huánuco'
                    }
                  : a
              )
            : r.auditTrail
        };
      });
    } catch {
      return INITIAL_FINANCIAL_RECORDS;
    }
  });

  const [selectedFinancialRecordId, setSelectedFinancialRecordId] = useState<string | null>(
    INITIAL_FINANCIAL_RECORDS[0]?.id || null
  );

  // Storage Sync
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.REMEMBER_PREF, String(rememberPref));
      if (!currentUser) {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
        sessionStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      } else if (rememberPref) {
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUser));
        sessionStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      } else {
        sessionStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUser));
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      }
    } catch {
      // ignore storage quota errors
    }
  }, [currentUser, rememberPref]);

  useEffect(() => {
    try {
      if (savedSession) {
        localStorage.setItem(STORAGE_KEYS.SAVED_SESSION, JSON.stringify(savedSession));
      } else {
        localStorage.removeItem(STORAGE_KEYS.SAVED_SESSION);
      }
    } catch {
      // ignore storage errors
    }
  }, [savedSession]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DOSSIERS, JSON.stringify(dossiers));
  }, [dossiers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.AUDIT, JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.FINANCIAL_RECORDS, JSON.stringify(financialRecords));
  }, [financialRecords]);

  const logAuditEvent = (action: string, details: string, targetCode?: string) => {
    const newLog: AuditLog = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toLocaleString('sv-SE').replace('T', ' '),
      userId: currentUser?.id || 'sistema',
      userName: currentUser?.name || 'Sistema EVALÚA',
      action,
      details,
      targetCode
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  const login = (emailOrUser: string, pass: string, asAdmin?: boolean, rememberMe = true) => {
    const rawIdentifier = emailOrUser.trim();
    const trimmed = rawIdentifier.toLowerCase();
    const cleanPass = pass.trim();

    if (!trimmed) {
      return { success: false, error: 'Por favor, ingrese su correo electrónico o usuario.' };
    }

    if (!cleanPass) {
      return { success: false, error: 'Por favor, ingrese su contraseña de acceso.' };
    }

    let target = users.find(
      u => u.email.toLowerCase() === trimmed || u.name.toLowerCase() === trimmed || u.id.toLowerCase() === trimmed
    );

    if (target) {
      if (cleanPass !== target.password) {
        return { success: false, error: 'Contraseña incorrecta. Verifique sus datos de acceso.' };
      }
      if (!target.active) {
        const reactivated = { ...target, active: true };
        setUsers(prev => prev.map(u => (u.id === target!.id ? reactivated : u)));
        target = reactivated;
      }
    } else if (asAdmin && !rawIdentifier) {
      target = users.find(u => u.role === 'admin');
    }

    if (!target) {
      const baseHandle = rawIdentifier.includes('@') ? rawIdentifier.split('@')[0] : rawIdentifier;
      const formattedName =
        baseHandle
          .replace(/[._-]+/g, ' ')
          .trim()
          .replace(/\b\w/g, c => c.toUpperCase()) || 'Usuario EVALÚA';

      const newUser: User = {
        id: `usr-${Date.now()}`,
        name: formattedName,
        email: rawIdentifier.includes('@') ? trimmed : `${trimmed}@evalua.pe`,
        password: cleanPass,
        role: 'advisor',
        roleTitle: 'Usuario de EVALÚA',
        agency: 'Acceso General',
        phone: '',
        active: true,
        createdAt: new Date().toISOString().split('T')[0]
      };

      setUsers(prev => [...prev, newUser]);
      target = newUser;
    }

    setRememberPref(rememberMe);
    if (rememberMe) {
      setSavedSession({
        userId: target.id,
        email: target.email,
        name: target.name,
        roleTitle: target.roleTitle,
        savedAt: new Date().toISOString()
      });
    } else {
      setSavedSession(null);
    }

    setCurrentUser(target);
    logAuditEvent('INICIO_SESION', `Usuario ${target.name} (${target.roleTitle}) accedió al sistema.`);
    return { success: true };
  };

  const loginWithSavedSession = () => {
    if (!savedSession) {
      return { success: false, error: 'No hay una sesión guardada en este equipo.' };
    }
    const found = users.find(
      u => u.id === savedSession.userId || u.email.toLowerCase() === savedSession.email.toLowerCase()
    );
    if (!found) {
      setSavedSession(null);
      return { success: false, error: 'La sesión guardada expiró.' };
    }
    const target = found.active ? found : { ...found, active: true };
    if (!found.active) {
      setUsers(prev => prev.map(u => (u.id === found.id ? target : u)));
    }
    setRememberPref(true);
    setCurrentUser(target);
    logAuditEvent('INICIO_SESION', `Usuario ${target.name} ingresó con sesión guardada.`);
    return { success: true };
  };

  const loginQuickAccess = (rememberMe = true) => {
    const found =
      (savedSession &&
        users.find(
          u => u.id === savedSession.userId || u.email.toLowerCase() === savedSession.email.toLowerCase()
        )) ||
      users.find(u => u.id === INITIAL_USERS[0].id || u.role === 'admin') ||
      INITIAL_USERS[0];

    const target = found.active ? found : { ...found, active: true };
    if (!found.active) {
      setUsers(prev => prev.map(u => (u.id === found.id ? target : u)));
    }

    setRememberPref(rememberMe);
    if (rememberMe) {
      setSavedSession({
        userId: target.id,
        email: target.email,
        name: target.name,
        roleTitle: target.roleTitle,
        savedAt: new Date().toISOString()
      });
    } else {
      setSavedSession(null);
    }

    setCurrentUser(target);
    logAuditEvent('INICIO_SESION', `Acceso directo de ${target.name} (${target.email}).`);
    return { success: true };
  };

  const clearSavedSession = () => {
    setSavedSession(null);
  };

  const logout = () => {
    if (currentUser) {
      logAuditEvent('CIERRE_SESION', `Usuario ${currentUser.name} cerró sesión.`);
    }
    setCurrentUser(null);
  };

  const switchUserRole = (userId: string) => {
    // Restricción: solo un administrador autenticado puede alternar perfil
    if (currentUser?.role !== 'admin') {
      logAuditEvent('SEGURIDAD', 'Intento no autorizado de alternar perfil de usuario.');
      return;
    }
    const target = users.find(u => u.id === userId);
    if (target) {
      setCurrentUser(target);
      logAuditEvent('CAMBIO_USUARIO', `Administrador alternó al perfil ${target.name} (${target.roleTitle})`);
    }
  };

  const exportBackupData = () => {
    const backup = {
      app: 'EVALÚA',
      version: '2.5.0',
      exportedAt: new Date().toISOString(),
      disclaimer: 'Copia de seguridad local para prototipo de evaluación crediticia.',
      users,
      dossiers,
      financialRecords,
      auditLogs
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `evalua_respaldo_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    logAuditEvent('EXPORTACION_RESPALDO', 'Descarga de copia de seguridad integral en formato JSON.');
  };

  const importBackupData = (jsonString: string): { success: boolean; error?: string } => {
    try {
      const data = JSON.parse(jsonString);
      if (!data.dossiers && !data.financialRecords) {
        return { success: false, error: 'El archivo seleccionado no corresponde a un formato de respaldo válido de EVALÚA.' };
      }
      if (Array.isArray(data.dossiers)) setDossiers(data.dossiers);
      if (Array.isArray(data.financialRecords)) setFinancialRecords(data.financialRecords);
      if (Array.isArray(data.users)) setUsers(data.users);
      if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
      logAuditEvent('IMPORTACION_RESPALDO', 'Restauración exitosa de expedientes desde archivo de copia de seguridad.');
      return { success: true };
    } catch (e: any) {
      return { success: false, error: 'Error al interpretar el archivo JSON de respaldo.' };
    }
  };

  const createDossier = (dossierData: Omit<CreditEvaluationDossier, 'id' | 'code' | 'createdAt' | 'updatedAt' | 'timeline'>): CreditEvaluationDossier => {
    const nextNum = 100 + dossiers.length + 1;
    const code = `EXP-2026-0${nextNum}`;
    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });

    const newDossier: CreditEvaluationDossier = {
      ...dossierData,
      id: `dos-${Date.now()}`,
      code,
      status: 'registrada',
      createdAt: today,
      updatedAt: today,
      assignedAnalystId: currentUser?.id || 'usr-admin-hco',
      assignedAnalystName: currentUser?.name || 'Asesor Principal - Huánuco',
      assignedAnalystRole: currentUser?.roleTitle || 'Asesor de Negocios & Administrador',
      agency: currentUser?.agency || 'Agencia Principal - Huánuco',
      timeline: [
        {
          id: `tl-${Date.now()}`,
          date: today,
          time: nowTime,
          status: 'registrada',
          responsibleName: currentUser?.name || 'Asesor Principal - Huánuco',
          responsibleRole: currentUser?.roleTitle || 'Asesor de Negocios & Administrador',
          observation: 'Ingreso y estructuración inicial del expediente crediticio en la plataforma EVALÚA.',
          nextAction: 'Coordinar visita de verificación presencial'
        }
      ]
    };

    setDossiers(prev => [newDossier, ...prev]);
    logAuditEvent('CREACION_EXPEDIENTE', `Creó expediente ${code} para ${dossierData.personal.fullName} por S/ ${dossierData.terms.requestedAmount.toLocaleString()}`, code);
    return newDossier;
  };

  const commitDraftToDossier = (overrides: Partial<CreditEvaluationDossier> = {}): CreditEvaluationDossier => {
    const merged: CreditEvaluationDossier = {
      ...draftDossier,
      ...overrides
    };
    const { id: _id, code: _code, createdAt: _ca, updatedAt: _ua, timeline: _tl, ...rest } = merged;
    const created = createDossier(rest);
    setDraftDossier(createBlankDraftDossier(currentUser));
    return created;
  };

  const updateDossier = (id: string, updates: Partial<CreditEvaluationDossier>) => {
    if (id === DRAFT_DOSSIER_ID) {
      setDraftDossier(prev => ({ ...prev, ...updates }));
      return;
    }
    setDossiers(prev =>
      prev.map(d => (d.id === id ? { ...d, ...updates, updatedAt: new Date().toISOString().split('T')[0] } : d))
    );
    const target = dossiers.find(d => d.id === id);
    logAuditEvent('ACTUALIZACION_EXPEDIENTE', `Actualizó información del expediente ${target?.code || id}`, target?.code);
  };

  const deleteDossier = (id: string) => {
    const target = dossiers.find(d => d.id === id);
    setDossiers(prev => prev.filter(d => d.id !== id));
    logAuditEvent('ELIMINACION_EXPEDIENTE', `Eliminó expediente ${target?.code || id}`, target?.code);
  };

  const updateDossierStatus = (id: string, status: ApplicationStatus, observation: string, nextAction?: string) => {
    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });

    if (id === DRAFT_DOSSIER_ID) {
      setDraftDossier(prev => ({
        ...prev,
        status
      }));
      return;
    }

    setDossiers(prev =>
      prev.map(d => {
        if (d.id === id) {
          const newEvent: TimelineEvent = {
            id: `tl-${Date.now()}`,
            date: today,
            time: nowTime,
            status,
            responsibleName: currentUser?.name || 'Analista de Crédito',
            responsibleRole: currentUser?.roleTitle || 'Analista',
            observation,
            nextAction
          };
          return {
            ...d,
            status,
            updatedAt: today,
            timeline: [newEvent, ...d.timeline]
          };
        }
        return d;
      })
    );

    const target = dossiers.find(d => d.id === id);
    logAuditEvent('CAMBIO_ESTADO', `Actualizó estado de ${target?.code || id} a [${status.toUpperCase()}]`, target?.code);
  };

  const updateDossierDocuments = (dossierId: string, documents: DocumentControlItem[]) => {
    if (dossierId === DRAFT_DOSSIER_ID) {
      setDraftDossier(prev => ({ ...prev, documents }));
      return;
    }
    setDossiers(prev => prev.map(d => (d.id === dossierId ? { ...d, documents, updatedAt: new Date().toISOString().split('T')[0] } : d)));
  };

  const toggleDocStatus = (dossierId: string, docId: string, newStatus: DocumentControlItem['status']) => {
    if (dossierId === DRAFT_DOSSIER_ID) {
      setDraftDossier(prev => ({
        ...prev,
        documents: prev.documents.map(doc => (doc.id === docId ? { ...doc, status: newStatus } : doc))
      }));
      return;
    }
    setDossiers(prev =>
      prev.map(d => {
        if (d.id === dossierId) {
          const updatedDocs = d.documents.map(doc => (doc.id === docId ? { ...doc, status: newStatus } : doc));
          return { ...d, documents: updatedDocs, updatedAt: new Date().toISOString().split('T')[0] };
        }
        return d;
      })
    );
  };

  const updateDossierObligations = (dossierId: string, obligations: FinancialObligation[]) => {
    if (dossierId === DRAFT_DOSSIER_ID) {
      setDraftDossier(prev => ({ ...prev, obligations }));
      return;
    }
    setDossiers(prev => prev.map(d => (d.id === dossierId ? { ...d, obligations, updatedAt: new Date().toISOString().split('T')[0] } : d)));
  };

  const updateDossierInventory = (
    dossierId: string,
    inventory: InventoryItem[],
    inventoryMeta?: InventoryMetadata
  ) => {
    const today = new Date().toISOString().split('T')[0];
    const applyInventoryUpdate = (d: CreditEvaluationDossier): CreditEvaluationDossier => {
      const normalizedInventory = inventory.map(item => {
        const qty = Math.max(0, Number(item.quantity) || 0);
        const cost = Math.max(0, Number(item.unitCost) || 0);
        return {
          ...item,
          quantity: qty,
          unitCost: cost,
          totalCostValue: Number((qty * cost).toFixed(2))
        };
      });
      const newInventoryTotal = calculateInventoryTotalValue(normalizedInventory);
      const nextMeta = inventoryMeta || d.inventoryMeta;
      const baseDetail = hydrateBalanceSheetDetail({
        ...d,
        inventory: normalizedInventory,
        inventoryMeta: nextMeta
      });
      const syncedCurrentAssets = baseDetail.currentAssets.map(ca =>
        ca.isInventoryLinked || ca.category === 'Inventarios'
          ? {
              ...ca,
              amount: newInventoryTotal,
              recordedDate: nextMeta?.inventoryDate || ca.recordedDate,
              verificationStatus: nextMeta?.verificationStatus || ca.verificationStatus
            }
          : ca
      );
      const nextDetail: BalanceSheetDetail = {
        ...baseDetail,
        currentAssets: syncedCurrentAssets
      };
      const syncedObligations = hydrateBalanceObligations(d);
      const syncedFlatBalance = flattenDetailToBalanceSheetData(
        nextDetail.currentAssets,
        nextDetail.nonCurrentAssets,
        syncedObligations
      );
      const ratios = calculateFinancialRatios(
        syncedFlatBalance.totalAssets,
        syncedFlatBalance.totalLiabilities,
        d.income.totalMonthlyIncome,
        d.paymentCapacity.currentFinancialObligations,
        d.paymentCapacity.availableFlow
      );
      return {
        ...d,
        inventory: normalizedInventory,
        inventoryMeta: nextMeta,
        balanceSheetDetail: nextDetail,
        balanceSheet: syncedFlatBalance,
        ratios,
        updatedAt: d.id === DRAFT_DOSSIER_ID ? d.updatedAt : today
      };
    };

    if (dossierId === DRAFT_DOSSIER_ID) {
      setDraftDossier(prev => applyInventoryUpdate(prev));
      return;
    }

    setDossiers(prev =>
      prev.map(d => (d.id === dossierId ? applyInventoryUpdate(d) : d))
    );
  };

  const saveInventoryValuation = (
    dossierId: string,
    inventory: InventoryItem[],
    inventoryMeta: InventoryMetadata,
    saveToHistory = false
  ) => {
    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleString('sv-SE').replace('T', ' ');
    const target = dossiers.find(d => d.id === dossierId);

    updateDossierInventory(dossierId, inventory, inventoryMeta);

    const totalValue = calculateInventoryTotalValue(inventory);
    const totalUnits = inventory.reduce((s, i) => s + Math.max(0, Number(i.quantity) || 0), 0);

    if (saveToHistory) {
      const snapshot: InventoryValuationSnapshot = {
        id: `inv-snap-${Date.now()}`,
        inventoryDate: inventoryMeta.inventoryDate || today,
        savedAt: nowTime,
        savedBy: currentUser?.name || 'Analista',
        responsibleName: inventoryMeta.responsibleName,
        location: inventoryMeta.location,
        verificationStatus: inventoryMeta.verificationStatus,
        declaredTotalValue: inventoryMeta.declaredTotalValue,
        totalItems: inventory.length,
        totalUnits,
        totalValue,
        items: inventory,
        generalObservations: inventoryMeta.generalObservations
      };

      if (dossierId === DRAFT_DOSSIER_ID) {
        setDraftDossier(prev => ({
          ...prev,
          inventorySnapshots: [snapshot, ...(prev.inventorySnapshots || [])]
        }));
        return;
      }

      setDossiers(prev =>
        prev.map(d =>
          d.id === dossierId
            ? {
                ...d,
                inventorySnapshots: [snapshot, ...(d.inventorySnapshots || [])],
                updatedAt: today
              }
            : d
        )
      );
      logAuditEvent(
        'VALORIZACION_INVENTARIO',
        `Guardó valoración histórica de inventario (${inventory.length} ítems · S/ ${totalValue.toLocaleString('es-PE', { minimumFractionDigits: 2 })})`,
        target?.code
      );
    } else if (dossierId !== DRAFT_DOSSIER_ID) {
      logAuditEvent(
        'ACTUALIZACION_INVENTARIO',
        `Actualizó inventario valorizado en S/ ${totalValue.toLocaleString('es-PE', { minimumFractionDigits: 2 })} (sincronizado con Balance General)`,
        target?.code
      );
    }
  };

  const saveHierarchicalBalance = (
    dossierId: string,
    detail: BalanceSheetDetail,
    obligations: FinancialObligation[],
    saveSnapshot = false
  ) => {
    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleString('sv-SE').replace('T', ' ');
    const target = dossiers.find(d => d.id === dossierId);

    const applyBalanceSave = (d: CreditEvaluationDossier): CreditEvaluationDossier => {
      const inventoryTotal = calculateInventoryTotalValue(d.inventory);
      const syncedCurrentAssets = detail.currentAssets.map(ca =>
        ca.isInventoryLinked || ca.category === 'Inventarios'
          ? { ...ca, amount: inventoryTotal }
          : ca
      );
      const nextDetail: BalanceSheetDetail = {
        ...detail,
        lastSavedAt: nowTime,
        currentAssets: syncedCurrentAssets
      };

      const flatBalance = flattenDetailToBalanceSheetData(
        nextDetail.currentAssets,
        nextDetail.nonCurrentAssets,
        obligations
      );
      const totalMonthlyInstallments = calculateTotalObligations(obligations);
      const totalOperatingAndFamily =
        d.costOfSales.totalCostOfSales +
        d.businessExpenses.totalBusinessExpenses +
        d.familyExpenses.totalFamilyExpenses;

      const incomeStatement = calculateIncomeStatement(
        d.income.monthlySales,
        d.costOfSales.totalCostOfSales,
        d.businessExpenses.totalBusinessExpenses,
        d.income.otherBusinessIncome + d.income.totalPersonalIncome,
        0,
        d.familyExpenses.totalFamilyExpenses,
        totalMonthlyInstallments
      );

      const cashFlow = calculateCashFlow(
        d.income.monthlySales,
        d.income.salaryIncome,
        d.income.otherBusinessIncome + d.income.feesIncome + d.income.rentalIncome + d.income.otherPersonalIncome,
        0,
        d.costOfSales.totalCostOfSales,
        d.businessExpenses.totalBusinessExpenses,
        d.familyExpenses.totalFamilyExpenses,
        totalMonthlyInstallments,
        0
      );

      const paymentCapacity = calculatePaymentCapacity(
        d.income.totalMonthlyIncome,
        totalOperatingAndFamily,
        totalMonthlyInstallments,
        d.terms.proposedInstallment
      );

      const ratios = calculateFinancialRatios(
        flatBalance.totalAssets,
        flatBalance.totalLiabilities,
        d.income.totalMonthlyIncome,
        totalMonthlyInstallments,
        paymentCapacity.availableFlow
      );

      const summary = computeHierarchicalBalanceSummary(
        nextDetail.currentAssets,
        nextDetail.nonCurrentAssets,
        obligations,
        nextDetail.equityBreakdown
      );

      let nextSnapshots = d.balanceSnapshots || [];
      if (saveSnapshot) {
        const snapshot: BalanceSheetSnapshot = {
          id: `bs-snap-${Date.now()}`,
          balanceDate: nextDetail.balanceDate || today,
          evaluationPeriod: nextDetail.evaluationPeriod || today.slice(0, 7),
          currency: 'S/',
          savedAt: nowTime,
          savedBy: currentUser?.name || 'Analista',
          isDraft: Boolean(nextDetail.isDraft),
          inventoryValueAtSnapshot: inventoryTotal,
          totalCurrentAssets: summary.totalCurrentAssets,
          totalNonCurrentAssets: summary.totalNonCurrentAssets,
          totalAssets: summary.totalAssets,
          totalCurrentLiabilities: summary.totalCurrentLiabilities,
          totalNonCurrentLiabilities: summary.totalNonCurrentLiabilities,
          totalLiabilities: summary.totalLiabilities,
          totalDeclaredEquity: summary.declaredEquity,
          computedEquity: summary.computedEquity,
          difference: summary.difference,
          currentAssets: nextDetail.currentAssets,
          nonCurrentAssets: nextDetail.nonCurrentAssets,
          obligations,
          equityBreakdown: nextDetail.equityBreakdown,
          observations: nextDetail.observations
        };
        nextSnapshots = [snapshot, ...nextSnapshots];
      }

      return {
        ...d,
        balanceSheetDetail: nextDetail,
        balanceSnapshots: nextSnapshots,
        balanceSheet: flatBalance,
        obligations,
        incomeStatement,
        cashFlow,
        paymentCapacity,
        ratios,
        updatedAt: d.id === DRAFT_DOSSIER_ID ? d.updatedAt : today
      };
    };

    if (dossierId === DRAFT_DOSSIER_ID) {
      setDraftDossier(prev => applyBalanceSave(prev));
      return;
    }

    setDossiers(prev => prev.map(d => (d.id === dossierId ? applyBalanceSave(d) : d)));

    logAuditEvent(
      saveSnapshot ? 'CIERRE_PERIODO_BALANCE' : 'ACTUALIZACION_BALANCE',
      `${saveSnapshot ? 'Guardó período de Balance General' : 'Actualizó Balance General'} (${detail.evaluationPeriod || today.slice(0, 7)})`,
      target?.code
    );
  };

  const updateDossierReceivables = (dossierId: string, accountsReceivable: AccountReceivableItem[]) => {
    if (dossierId === DRAFT_DOSSIER_ID) {
      setDraftDossier(prev => ({ ...prev, accountsReceivable }));
      return;
    }
    setDossiers(prev => prev.map(d => (d.id === dossierId ? { ...d, accountsReceivable, updatedAt: new Date().toISOString().split('T')[0] } : d)));
  };

  const updateDossierPayables = (dossierId: string, accountsPayable: AccountPayableItem[]) => {
    if (dossierId === DRAFT_DOSSIER_ID) {
      setDraftDossier(prev => ({ ...prev, accountsPayable }));
      return;
    }
    setDossiers(prev => prev.map(d => (d.id === dossierId ? { ...d, accountsPayable, updatedAt: new Date().toISOString().split('T')[0] } : d)));
  };

  const updateDossierReferences = (dossierId: string, references: PersonalReference[]) => {
    if (dossierId === DRAFT_DOSSIER_ID) {
      setDraftDossier(prev => ({ ...prev, references }));
      return;
    }
    setDossiers(prev => prev.map(d => (d.id === dossierId ? { ...d, references, updatedAt: new Date().toISOString().split('T')[0] } : d)));
  };

  const updateDossierVisit = (dossierId: string, visitVerification: VisitVerificationData) => {
    if (dossierId === DRAFT_DOSSIER_ID) {
      setDraftDossier(prev => ({ ...prev, visitVerification }));
      return;
    }
    setDossiers(prev => prev.map(d => (d.id === dossierId ? { ...d, visitVerification, updatedAt: new Date().toISOString().split('T')[0] } : d)));
  };

  const updateDossierQualitative = (dossierId: string, qualitative: QualitativeAnalysisData) => {
    if (dossierId === DRAFT_DOSSIER_ID) {
      setDraftDossier(prev => ({ ...prev, qualitative }));
      return;
    }
    setDossiers(prev => prev.map(d => (d.id === dossierId ? { ...d, qualitative, updatedAt: new Date().toISOString().split('T')[0] } : d)));
  };

  const addTimelineEvent = (dossierId: string, event: Omit<TimelineEvent, 'id'>) => {
    const newEvent: TimelineEvent = {
      ...event,
      id: `tl-${Date.now()}`
    };
    setDossiers(prev =>
      prev.map(d => (d.id === dossierId ? { ...d, timeline: [newEvent, ...d.timeline], updatedAt: new Date().toISOString().split('T')[0] } : d))
    );
  };

  // User Administration
  const addUser = (userData: Omit<User, 'id' | 'createdAt'>) => {
    const newUser: User = {
      ...userData,
      id: `usr-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setUsers(prev => [...prev, newUser]);
    logAuditEvent('CREACION_USUARIO', `Creó usuario ${newUser.name} (${newUser.roleTitle})`);
  };

  const updateUser = (id: string, updates: Partial<User>) => {
    setUsers(prev => prev.map(u => (u.id === id ? { ...u, ...updates } : u)));
    logAuditEvent('ACTUALIZACION_USUARIO', `Actualizó usuario ID: ${id}`);
  };

  const toggleUserActive = (id: string) => {
    if (id === INITIAL_USERS[0].id) return;
    setUsers(prev =>
      prev.map(u => {
        if (u.id === id) {
          const next = !u.active;
          logAuditEvent('ESTADO_USUARIO', `${next ? 'Activó' : 'Desactivó'} cuenta de ${u.name}`);
          return { ...u, active: next };
        }
        return u;
      })
    );
  };

  // Financial Records Methods
  const addAuditHistoryEntry = (recordId: string, action: string, changedTab: string, details: string) => {
    const newEntry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      timestamp: new Date().toLocaleString('sv-SE').replace('T', ' '),
      advisorName: currentUser?.name || 'Asesor Financiero',
      action,
      changedTab,
      details
    };
    setFinancialRecords(prev =>
      prev.map(r => (r.id === recordId ? { ...r, auditTrail: [newEntry, ...r.auditTrail], updatedAt: new Date().toISOString() } : r))
    );
  };

  const createFinancialRecord = (
    recordData: Omit<FinancialRecordFile, 'id' | 'code' | 'createdAt' | 'updatedAt' | 'auditTrail'>
  ): FinancialRecordFile => {
    const id = `rec-fin-${Date.now()}`;
    const code = `EXP-FIN-${new Date().getFullYear()}-${String(financialRecords.length + 1).padStart(3, '0')}`;
    const now = new Date().toISOString();
    const initialAudit = {
      id: `aud-${Date.now()}`,
      timestamp: new Date().toLocaleString('sv-SE').replace('T', ' '),
      advisorName: currentUser?.name || 'Asesor Financiero',
      action: 'Apertura de Expediente Financiero',
      changedTab: 'Datos generales',
      details: `Registro del cliente ${recordData.general.nameOrBusinessName} (${recordData.general.clientType.toUpperCase()})`
    };

    const newRecord: FinancialRecordFile = {
      ...recordData,
      id,
      code,
      createdAt: now,
      updatedAt: now,
      auditTrail: [initialAudit]
    };

    setFinancialRecords(prev => [newRecord, ...prev]);
    setSelectedFinancialRecordId(id);
    logAuditEvent('CREACION_EXPEDIENTE_FIN', `Aperturó expediente financiero ${code}`, code);
    return newRecord;
  };

  const updateFinancialRecord = (
    id: string,
    updates: Partial<FinancialRecordFile>,
    changeTabName?: string,
    changeDetails?: string
  ) => {
    setFinancialRecords(prev =>
      prev.map(r => {
        if (r.id !== id) return r;
        const updatedRecord = { ...r, ...updates, updatedAt: new Date().toISOString() };
        if (changeTabName && changeDetails) {
          const newEntry = {
            id: `aud-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
            timestamp: new Date().toLocaleString('sv-SE').replace('T', ' '),
            advisorName: currentUser?.name || 'Asesor Financiero',
            action: 'Actualización de Datos',
            changedTab: changeTabName,
            details: changeDetails
          };
          updatedRecord.auditTrail = [newEntry, ...updatedRecord.auditTrail];
        }
        return updatedRecord;
      })
    );
  };

  const deleteFinancialRecord = (id: string) => {
    const target = financialRecords.find(r => r.id === id);
    setFinancialRecords(prev => prev.filter(r => r.id !== id));
    if (selectedFinancialRecordId === id) {
      const remaining = financialRecords.filter(r => r.id !== id);
      setSelectedFinancialRecordId(remaining[0]?.id || null);
    }
    logAuditEvent('ELIMINACION_EXPEDIENTE_FIN', `Eliminó expediente financiero ${target?.code || id}`);
  };

  const addFinancialItem = (recordId: string, itemData: Omit<FinancialItem, 'id'>) => {
    const newItem: FinancialItem = {
      ...itemData,
      id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`
    };
    setFinancialRecords(prev =>
      prev.map(r => {
        if (r.id !== recordId) return r;
        return {
          ...r,
          incomeExpenseItems: [...r.incomeExpenseItems, newItem],
          updatedAt: new Date().toISOString()
        };
      })
    );
    addAuditHistoryEntry(recordId, 'Partida Agregada', 'Ingresos y Gastos', `Registró "${newItem.concept}" (S/ ${newItem.declaredAmount.toLocaleString()})`);
  };

  const updateFinancialItem = (recordId: string, itemId: string, updates: Partial<FinancialItem>) => {
    setFinancialRecords(prev =>
      prev.map(r => {
        if (r.id !== recordId) return r;
        return {
          ...r,
          incomeExpenseItems: r.incomeExpenseItems.map(item => (item.id === itemId ? { ...item, ...updates } : item)),
          updatedAt: new Date().toISOString()
        };
      })
    );
  };

  const deleteFinancialItem = (recordId: string, itemId: string) => {
    setFinancialRecords(prev =>
      prev.map(r => {
        if (r.id !== recordId) return r;
        return {
          ...r,
          incomeExpenseItems: r.incomeExpenseItems.filter(item => item.id !== itemId),
          updatedAt: new Date().toISOString()
        };
      })
    );
  };

  const addObligation = (recordId: string, obligationData: Omit<ObligationRecord, 'id'>) => {
    const newOb: ObligationRecord = {
      ...obligationData,
      id: `ob-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`
    };
    setFinancialRecords(prev =>
      prev.map(r => {
        if (r.id !== recordId) return r;
        return {
          ...r,
          obligations: [...r.obligations, newOb],
          updatedAt: new Date().toISOString()
        };
      })
    );
    addAuditHistoryEntry(recordId, 'Obligación Registrada', 'Créditos y Deudas', `Nueva obligación con ${newOb.entityName} por S/ ${newOb.currentBalance.toLocaleString()}`);
  };

  const updateObligation = (recordId: string, obligationId: string, updates: Partial<ObligationRecord>) => {
    setFinancialRecords(prev =>
      prev.map(r => {
        if (r.id !== recordId) return r;
        return {
          ...r,
          obligations: r.obligations.map(ob => (ob.id === obligationId ? { ...ob, ...updates } : ob)),
          updatedAt: new Date().toISOString()
        };
      })
    );
  };

  const deleteObligation = (recordId: string, obligationId: string) => {
    setFinancialRecords(prev =>
      prev.map(r => {
        if (r.id !== recordId) return r;
        return {
          ...r,
          obligations: r.obligations.filter(ob => ob.id !== obligationId),
          updatedAt: new Date().toISOString()
        };
      })
    );
  };

  const addSupportDocument = (recordId: string, docData: Omit<SupportDocumentRecord, 'id' | 'uploadedAt'>) => {
    const newDoc: SupportDocumentRecord = {
      ...docData,
      id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      uploadedAt: new Date().toISOString().split('T')[0]
    };
    setFinancialRecords(prev =>
      prev.map(r => {
        if (r.id !== recordId) return r;
        return {
          ...r,
          supportDocuments: [newDoc, ...r.supportDocuments],
          updatedAt: new Date().toISOString()
        };
      })
    );
    addAuditHistoryEntry(recordId, 'Documento Adjuntado', 'Documentos de Sustento', `Adjuntó documento "${newDoc.title}" (${newDoc.status})`);
  };

  const updateSupportDocument = (recordId: string, docId: string, updates: Partial<SupportDocumentRecord>) => {
    setFinancialRecords(prev =>
      prev.map(r => {
        if (r.id !== recordId) return r;
        return {
          ...r,
          supportDocuments: r.supportDocuments.map(doc => (doc.id === docId ? { ...doc, ...updates } : doc)),
          updatedAt: new Date().toISOString()
        };
      })
    );
  };

  const deleteSupportDocument = (recordId: string, docId: string) => {
    setFinancialRecords(prev =>
      prev.map(r => {
        if (r.id !== recordId) return r;
        return {
          ...r,
          supportDocuments: r.supportDocuments.filter(doc => doc.id !== docId),
          updatedAt: new Date().toISOString()
        };
      })
    );
  };

  const resetAllData = () => {
    setUsers(INITIAL_USERS);
    setCurrentUser(INITIAL_USERS[0]);
    setDossiers(INITIAL_DOSSIERS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setFinancialRecords(INITIAL_FINANCIAL_RECORDS);
    setSelectedFinancialRecordId(INITIAL_FINANCIAL_RECORDS[0]?.id || null);
    localStorage.removeItem(STORAGE_KEYS.USERS);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    localStorage.removeItem(STORAGE_KEYS.DOSSIERS);
    localStorage.removeItem(STORAGE_KEYS.AUDIT);
    localStorage.removeItem(STORAGE_KEYS.FINANCIAL_RECORDS);
    logAuditEvent('REINICIO_SISTEMA', 'Se restauraron los datos iniciales de demostración de EVALÚA.');
  };

  const value = useMemo(
    () => ({
      currentUser,
      users,
      savedSession,
      setCurrentUser,
      login,
      loginWithSavedSession,
      loginQuickAccess,
      clearSavedSession,
      logout,
      switchUserRole,
      activeTab,
      setActiveTab,
      activeNavKey,
      activeSubSection,
      navigateTo,
      selectedDossierId,
      setSelectedDossierId,
      modalInitialTab,
      setModalInitialTab,
      openDossierWithTab,
      isNewDossierModalOpen,
      setIsNewDossierModalOpen,
      isPrintModalOpen,
      setIsPrintModalOpen,
      globalSearchQuery,
      setGlobalSearchQuery,
      dossiers,
      draftDossier,
      resetDraftDossier,
      commitDraftToDossier,
      createDossier,
      updateDossier,
      deleteDossier,
      updateDossierStatus,
      updateDossierDocuments,
      toggleDocStatus,
      updateDossierObligations,
      updateDossierInventory,
      saveInventoryValuation,
      saveHierarchicalBalance,
      updateDossierReceivables,
      updateDossierPayables,
      updateDossierReferences,
      updateDossierVisit,
      updateDossierQualitative,
      addTimelineEvent,
      financialRecords,
      selectedFinancialRecordId,
      setSelectedFinancialRecordId,
      createFinancialRecord,
      updateFinancialRecord,
      deleteFinancialRecord,
      addFinancialItem,
      updateFinancialItem,
      deleteFinancialItem,
      addObligation,
      updateObligation,
      deleteObligation,
      addSupportDocument,
      updateSupportDocument,
      deleteSupportDocument,
      addAuditHistoryEntry,
      addUser,
      updateUser,
      toggleUserActive,
      auditLogs,
      logAuditEvent,
      resetAllData,
      exportBackupData,
      importBackupData
    }),
    [
      currentUser,
      users,
      savedSession,
      activeTab,
      activeNavKey,
      activeSubSection,
      selectedDossierId,
      modalInitialTab,
      isNewDossierModalOpen,
      isPrintModalOpen,
      globalSearchQuery,
      dossiers,
      draftDossier,
      auditLogs,
      financialRecords,
      selectedFinancialRecordId
    ]
  );

  return <EvaluaContext.Provider value={value}>{children}</EvaluaContext.Provider>;
};

export const useEvalua = (): EvaluaContextType => {
  const context = useContext(EvaluaContext);
  if (!context) {
    throw new Error('useEvalua must be used within an EvaluaProvider');
  }
  return context;
};
