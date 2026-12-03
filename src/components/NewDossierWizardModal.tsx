import React, { useMemo, useRef, useState } from 'react';
import { useEvalua } from '../context/EvaluaContext';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  Cake,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  Database,
  DollarSign,
  Download,
  Edit3,
  Eye,
  FileCheck2,
  FilePlus2,
  FileText,
  FolderCheck,
  Heart,
  Home,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  RefreshCw,
  Scale,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Upload,
  User,
  Users,
  X
} from 'lucide-react';
import {
  AccountPayableItem,
  AccountReceivableItem,
  BusinessSector,
  CreditDestination,
  DocumentControlItem,
  DocumentType,
  DocumentVerificationStatus,
  FinancialObligation,
  FormalityType,
  InventoryItem,
  MaritalStatus,
  PaymentFrequency,
  PersonalReference,
  QualitativeAnalysisData,
  VisitVerificationData
} from '../types/evalua';
import {
  calculateAge,
  calculateBalanceSheet,
  calculateBusinessExpenses,
  calculateCashFlow,
  calculateCostOfSales,
  calculateFamilyExpenses,
  calculateFinancialRatios,
  calculateIncomeStatement,
  calculateIncomeTotals,
  calculatePaymentCapacity,
  calculateTotalObligations
} from '../utils/financialCalculations';
import { STANDARD_DOCUMENTS_TEMPLATE } from '../data/initialData';

interface NewDossierWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const WIZARD_STEPS = [
  {
    n: 1,
    label: 'Solicitante',
    subtitle: 'Datos Generales del Solicitante',
    cardTitle: 'Datos del Solicitante',
    icon: User
  },
  {
    n: 2,
    label: 'Negocio',
    subtitle: 'Información del Negocio y Actividad Económica',
    cardTitle: 'Información del Negocio y Actividad Económica',
    icon: Briefcase
  },
  {
    n: 3,
    label: 'Crédito',
    subtitle: 'Información de la Solicitud de Crédito',
    cardTitle: 'Información de la Solicitud de Crédito',
    icon: CreditCard
  },
  {
    n: 4,
    label: 'Ingresos y Gastos',
    subtitle: 'Información Económica Mensual',
    cardTitle: 'Información Económica Mensual',
    icon: TrendingUp
  },
  {
    n: 5,
    label: 'Estados Financieros',
    subtitle: 'Información Financiera del Solicitante o Negocio',
    cardTitle: 'Estados Financieros (Balance y Resultados)',
    icon: BarChart3
  },
  {
    n: 6,
    label: 'Capacidad de Pago',
    subtitle: 'Análisis de Capacidad de Pago',
    cardTitle: 'Análisis de Capacidad de Pago y Obligaciones',
    icon: Scale
  },
  {
    n: 7,
    label: 'Documentos',
    subtitle: 'Documentación del Expediente',
    cardTitle: 'Documentación del Expediente',
    icon: FolderCheck
  },
  {
    n: 8,
    label: 'Conclusión',
    subtitle: 'Resumen Final del Expediente',
    cardTitle: 'Resumen Final del Expediente y Conclusión',
    icon: ClipboardCheck
  }
] as const;

const PERU_DEPARTMENTS = [
  'Huánuco',
  'Lima',
  'Junín',
  'Ancash',
  'Pasco',
  'Ucayali',
  'Arequipa',
  'Cusco',
  'La Libertad',
  'Piura',
  'Lambayeque',
  'Cajamarca',
  'Puno',
  'Ica',
  'San Martín',
  'Ayacucho',
  'Loreto',
  'Tacna'
];

const INITIAL_PENDING_DOCS: DocumentControlItem[] = STANDARD_DOCUMENTS_TEMPLATE.map((doc) => ({
  id: doc.id,
  name: doc.name,
  documentType: doc.documentType,
  status: 'Pendiente'
}));

const DOC_STATUS_STYLES: Record<
  DocumentVerificationStatus,
  { badge: string; label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  Verificado: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    label: 'Cargado y verificado',
    icon: CheckCircle2
  },
  Recibido: {
    badge: 'bg-blue-50 text-[#1D63ED] border-blue-200',
    label: 'Cargado',
    icon: FileCheck2
  },
  Pendiente: {
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    label: 'Pendiente',
    icon: Clock
  },
  Observado: {
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    label: 'Observado',
    icon: AlertTriangle
  }
};

export const NewDossierWizardModal: React.FC<NewDossierWizardModalProps> = ({
  isOpen,
  onClose
}) => {
  const { createDossier, setSelectedDossierId, currentUser, dossiers } = useEvalua();

  const [step, setStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [stepToast, setStepToast] = useState<string | null>(null);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [allowDuplicateDoc, setAllowDuplicateDoc] = useState(false);

  // PASO 1: Datos generales del solicitante
  const [firstNames, setFirstNames] = useState('');
  const [paternalSurname, setPaternalSurname] = useState('');
  const [maternalSurname, setMaternalSurname] = useState('');
  const [documentType, setDocumentType] = useState<DocumentType>('DNI');
  const [documentNumber, setDocumentNumber] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus | ''>('');
  const [dependentsCount, setDependentsCount] = useState<number>(0);
  const [homeAddress, setHomeAddress] = useState('');
  const [district, setDistrict] = useState('');
  const [province, setProvince] = useState('');
  const [department, setDepartment] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // PASO 2: Actividad económica o negocio
  const [businessName, setBusinessName] = useState('');
  const [activityType, setActivityType] = useState('');
  const [sector, setSector] = useState<BusinessSector>('Comercio');
  const [businessAddress, setBusinessAddress] = useState('');
  const [operatingTimeYears, setOperatingTimeYears] = useState<number>(0);
  const [operatingTimeMonths, setOperatingTimeMonths] = useState<number>(0);
  const [businessType, setBusinessType] = useState<
    'Propio' | 'Alquilado' | 'Familiar' | 'Puesto de Mercado' | 'Ambulatorio' | 'Otro'
  >('Propio');
  const [employeesCount, setEmployeesCount] = useState<number>(0);
  const [formality, setFormality] = useState<FormalityType>('Formal (RUC 10 / 20)');
  const [activityDescription, setActivityDescription] = useState('');

  // PASO 3: Solicitud de crédito
  const [creditProduct, setCreditProduct] = useState('Microcrédito Capital de Trabajo');
  const [requestedAmount, setRequestedAmount] = useState<number>(0);
  const [termMonths, setTermMonths] = useState<number>(12);
  const [paymentFrequency, setPaymentFrequency] = useState<PaymentFrequency>('Mensual');
  const [estimatedPaymentDate, setEstimatedPaymentDate] = useState('');
  const [destination, setDestination] = useState<CreditDestination>('Capital de trabajo');
  const [destinationDescription, setDestinationDescription] = useState('');
  const [proposedInstallment, setProposedInstallment] = useState<number>(0);

  // PASO 4: Ingresos, Costo de Ventas, Gastos Negocio y Familiares
  const [monthlySales, setMonthlySales] = useState<number>(0);
  const [otherBusinessIncome, setOtherBusinessIncome] = useState<number>(0);
  const [salaryIncome, setSalaryIncome] = useState<number>(0);
  const [feesIncome, setFeesIncome] = useState<number>(0);
  const [rentalIncome, setRentalIncome] = useState<number>(0);
  const [otherPersonalIncome, setOtherPersonalIncome] = useState<number>(0);

  const [merchandisePurchases, setMerchandisePurchases] = useState<number>(0);
  const [rawMaterials, setRawMaterials] = useState<number>(0);
  const [freightCost, setFreightCost] = useState<number>(0);
  const [transportSalesCost, setTransportSalesCost] = useState<number>(0);
  const [otherSalesCosts, setOtherSalesCosts] = useState<number>(0);

  const [rent, setRent] = useState<number>(0);
  const [utilities, setUtilities] = useState<number>(0);
  const [internetPhone, setInternetPhone] = useState<number>(0);
  const [payroll, setPayroll] = useState<number>(0);
  const [transportBusiness, setTransportBusiness] = useState<number>(0);
  const [maintenance, setMaintenance] = useState<number>(0);
  const [advertising, setAdvertising] = useState<number>(0);
  const [commissions, setCommissions] = useState<number>(0);
  const [otherBusinessExpenses, setOtherBusinessExpenses] = useState<number>(0);

  const [food, setFood] = useState<number>(0);
  const [housing, setHousing] = useState<number>(0);
  const [education, setEducation] = useState<number>(0);
  const [health, setHealth] = useState<number>(0);
  const [transportFamily, setTransportFamily] = useState<number>(0);
  const [utilitiesFamily, setUtilitiesFamily] = useState<number>(0);
  const [communication, setCommunication] = useState<number>(0);
  const [otherFamilyExpenses, setOtherFamilyExpenses] = useState<number>(0);

  // PASO 5: Balance General
  const [cash, setCash] = useState<number>(0);
  const [bankDeposits, setBankDeposits] = useState<number>(0);
  const [inventoryValue, setInventoryValue] = useState<number>(0);
  const [accountsReceivableValue, setAccountsReceivableValue] = useState<number>(0);
  const [otherCurrentAssets, setOtherCurrentAssets] = useState<number>(0);
  const [landValue, setLandValue] = useState<number>(0);
  const [housingValue, setHousingValue] = useState<number>(0);
  const [commercialPremisesValue, setCommercialPremisesValue] = useState<number>(0);
  const [vehiclesValue, setVehiclesValue] = useState<number>(0);
  const [machineryValue, setMachineryValue] = useState<number>(0);
  const [equipmentValue, setEquipmentValue] = useState<number>(0);
  const [otherNonCurrentAssets, setOtherNonCurrentAssets] = useState<number>(0);
  const [shortTermCredits, setShortTermCredits] = useState<number>(0);
  const [suppliersPayable, setSuppliersPayable] = useState<number>(0);
  const [otherCurrentLiabilities, setOtherCurrentLiabilities] = useState<number>(0);
  const [longTermCredits, setLongTermCredits] = useState<number>(0);
  const [otherNonCurrentLiabilities, setOtherNonCurrentLiabilities] = useState<number>(0);

  // PASO 6: Obligaciones Financieras
  const [obligations, setObligations] = useState<FinancialObligation[]>([]);

  // PASO 7: Documentación, Inventario y Visita de Campo
  const [step7Section, setStep7Section] = useState<'documentos' | 'inventario' | 'visita'>('documentos');
  const [inventoryList, setInventoryList] = useState<InventoryItem[]>([]);
  const [receivablesList] = useState<AccountReceivableItem[]>([]);
  const [payablesList] = useState<AccountPayableItem[]>([]);
  const [referencesList] = useState<PersonalReference[]>([]);
  const [visitVerification, setVisitVerification] = useState<VisitVerificationData>({
    visitDate: new Date().toISOString().split('T')[0],
    addressVisited: '',
    personContacted: '',
    informationVerified: '',
    observations: '',
    verifiedBy: currentUser?.name || 'Analista de Crédito'
  });

  const [documentsList, setDocumentsList] = useState<DocumentControlItem[]>(INITIAL_PENDING_DOCS);
  const [docPreviewUrls, setDocPreviewUrls] = useState<Record<string, { url: string; mime: string }>>({});
  const [previewDoc, setPreviewDoc] = useState<DocumentControlItem | null>(null);
  const [newDocName, setNewDocName] = useState('');
  const [newDocType, setNewDocType] = useState<DocumentControlItem['documentType']>('Documentación del negocio');
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const dropInputRef = useRef<HTMLInputElement>(null);
  const replaceDocInputRef = useRef<HTMLInputElement>(null);
  const [replacingDocId, setReplacingDocId] = useState<string | null>(null);

  // PASO 8: Análisis Cualitativo & Conclusión
  const [qualitative, setQualitative] = useState<QualitativeAnalysisData>({
    activityExperience: '',
    businessStability: '',
    businessOrganization: '',
    referencesSummary: '',
    visitSummary: '',
    analystComments: '',
    analystConclusion: '',
    finalObservations: ''
  });

  const canModifyDocs =
    currentUser?.role === 'admin' ||
    currentUser?.role === 'analyst' ||
    currentUser?.role === 'manager' ||
    currentUser?.role === 'advisor';
  const canDeleteBaseDocs = currentUser?.role === 'admin' || currentUser?.role === 'analyst';

  const duplicateApplicant = useMemo(() => {
    const clean = documentNumber.trim();
    if (!clean || clean.length < 6) return null;
    return dossiers.find((d) => d.personal.documentNumber.trim() === clean) || null;
  }, [documentNumber, dossiers]);

  const isDirty = Boolean(
    firstNames.trim() ||
      paternalSurname.trim() ||
      maternalSurname.trim() ||
      documentNumber.trim() ||
      birthDate ||
      phone.trim() ||
      homeAddress.trim() ||
      businessName.trim() ||
      activityType.trim() ||
      requestedAmount > 0 ||
      monthlySales > 0 ||
      obligations.length > 0 ||
      inventoryList.length > 0 ||
      qualitative.analystConclusion.trim() ||
      documentsList.some((d) => Boolean(d.fileName))
  );

  const resetAllFields = () => {
    setStep(1);
    setCompletedSteps([]);
    setError(null);
    setFieldErrors({});
    setStepToast(null);
    setConfirmExitOpen(false);
    setAllowDuplicateDoc(false);

    setFirstNames('');
    setPaternalSurname('');
    setMaternalSurname('');
    setDocumentType('DNI');
    setDocumentNumber('');
    setBirthDate('');
    setMaritalStatus('');
    setDependentsCount(0);
    setHomeAddress('');
    setDistrict('');
    setProvince('');
    setDepartment('');
    setPhone('');
    setEmail('');

    setBusinessName('');
    setActivityType('');
    setSector('Comercio');
    setBusinessAddress('');
    setOperatingTimeYears(0);
    setOperatingTimeMonths(0);
    setBusinessType('Propio');
    setEmployeesCount(0);
    setFormality('Formal (RUC 10 / 20)');
    setActivityDescription('');

    setCreditProduct('Microcrédito Capital de Trabajo');
    setRequestedAmount(0);
    setTermMonths(12);
    setPaymentFrequency('Mensual');
    setEstimatedPaymentDate('');
    setDestination('Capital de trabajo');
    setDestinationDescription('');
    setProposedInstallment(0);

    setMonthlySales(0);
    setOtherBusinessIncome(0);
    setSalaryIncome(0);
    setFeesIncome(0);
    setRentalIncome(0);
    setOtherPersonalIncome(0);
    setMerchandisePurchases(0);
    setRawMaterials(0);
    setFreightCost(0);
    setTransportSalesCost(0);
    setOtherSalesCosts(0);
    setRent(0);
    setUtilities(0);
    setInternetPhone(0);
    setPayroll(0);
    setTransportBusiness(0);
    setMaintenance(0);
    setAdvertising(0);
    setCommissions(0);
    setOtherBusinessExpenses(0);
    setFood(0);
    setHousing(0);
    setEducation(0);
    setHealth(0);
    setTransportFamily(0);
    setUtilitiesFamily(0);
    setCommunication(0);
    setOtherFamilyExpenses(0);

    setCash(0);
    setBankDeposits(0);
    setInventoryValue(0);
    setAccountsReceivableValue(0);
    setOtherCurrentAssets(0);
    setLandValue(0);
    setHousingValue(0);
    setCommercialPremisesValue(0);
    setVehiclesValue(0);
    setMachineryValue(0);
    setEquipmentValue(0);
    setOtherNonCurrentAssets(0);
    setShortTermCredits(0);
    setSuppliersPayable(0);
    setOtherCurrentLiabilities(0);
    setLongTermCredits(0);
    setOtherNonCurrentLiabilities(0);

    setObligations([]);
    setInventoryList([]);
    setDocumentsList(INITIAL_PENDING_DOCS);
    setDocPreviewUrls({});
    setPreviewDoc(null);
    setStep7Section('documentos');

    setQualitative({
      activityExperience: '',
      businessStability: '',
      businessOrganization: '',
      referencesSummary: '',
      visitSummary: '',
      analystComments: '',
      analystConclusion: '',
      finalObservations: ''
    });
  };

  const attemptClose = () => {
    if (isDirty) {
      setConfirmExitOpen(true);
    } else {
      resetAllFields();
      onClose();
    }
  };

  const handleConfirmExit = () => {
    resetAllFields();
    onClose();
  };

  const showToast = (msg: string) => {
    setStepToast(msg);
    setTimeout(() => setStepToast(null), 2600);
  };

  const handleLoadDemoData = () => {
    setFirstNames('Alberto');
    setPaternalSurname('Gómez');
    setMaternalSurname('Ríos');
    setDocumentType('DNI');
    setDocumentNumber('45892134');
    setBirthDate('1987-05-18');
    setMaritalStatus('Casado(a)');
    setDependentsCount(2);
    setHomeAddress('Av. Próceres de la Independencia 1420');
    setDistrict('San Juan de Lurigancho');
    setProvince('Lima');
    setDepartment('Lima');
    setPhone('987-654-321');
    setEmail('alberto.gomez@ejemplo.pe');

    setBusinessName('Bazar y Librería "San Alberto"');
    setActivityType('Comercio de Artículos de Librería y Papelería');
    setSector('Comercio');
    setBusinessAddress('Av. Próceres de la Independencia 1420 (Local propio)');
    setOperatingTimeYears(5);
    setOperatingTimeMonths(2);
    setBusinessType('Propio');
    setEmployeesCount(1);
    setFormality('RUS (Régimen Único Simplificado)');
    setActivityDescription('Venta de útiles escolares, oficina, impresiones y servicios conexos.');

    setCreditProduct('Microcrédito Capital de Trabajo');
    setRequestedAmount(8000);
    setTermMonths(12);
    setPaymentFrequency('Mensual');
    setEstimatedPaymentDate('2026-12-15');
    setDestination('Compra de mercadería');
    setDestinationDescription('Abastecimiento de útiles y papelería para campaña escolar.');
    setProposedInstallment(750);

    setMonthlySales(6500);
    setOtherBusinessIncome(0);
    setSalaryIncome(0);
    setMerchandisePurchases(2200);
    setFreightCost(150);
    setRent(0);
    setUtilities(180);
    setInternetPhone(90);
    setOtherBusinessExpenses(80);
    setFood(1100);
    setEducation(300);
    setHealth(120);
    setTransportFamily(150);
    setUtilitiesFamily(140);
    setCommunication(80);

    setCash(1500);
    setBankDeposits(900);
    setInventoryValue(14000);
    setAccountsReceivableValue(800);
    setHousingValue(55000);
    setMachineryValue(4500);
    setEquipmentValue(2500);
    setShortTermCredits(450);
    setSuppliersPayable(1200);

    setObligations([
      {
        id: 'obl-demo-1',
        entityName: 'Caja Piura',
        creditType: 'Microempresa',
        originalAmount: 5000,
        currentBalance: 1800,
        monthlyInstallment: 450,
        totalInstallments: 12,
        paidInstallments: 8,
        pendingInstallments: 4,
        dueDate: '2026-12-20',
        status: 'Al día',
        observations: 'Puntual'
      }
    ]);

    setInventoryList([
      {
        id: 'inv-d1',
        productName: 'Cuadernos A4 cuadriculados (caja x 50)',
        quantity: 10,
        unitCost: 120,
        totalCostValue: 1200,
        sellingPrice: 175,
        observations: 'Stanford'
      },
      {
        id: 'inv-d2',
        productName: 'Papel bond 75g millares',
        quantity: 30,
        unitCost: 18,
        totalCostValue: 540,
        sellingPrice: 26,
        observations: 'Atlas'
      }
    ]);

    setDocumentsList(STANDARD_DOCUMENTS_TEMPLATE);

    setQualitative({
      activityExperience: 'Más de 7 años en el rubro comercial de librerías.',
      businessStability: 'Local comercial en vivienda familiar con 5 años continuos.',
      businessOrganization: 'Maneja cuaderno de ventas e inventario al día.',
      referencesSummary: 'Referencias comerciales y de vecinos favorables.',
      visitSummary: 'Visita de verificación técnica realizada conforme.',
      analystComments: 'Flujo comercial adecuado y capacidad de pago demostrada.',
      analystConclusion:
        'Expediente estructurado con información completa para sustento en comité de créditos.',
      finalObservations: 'Se adjuntan boletas de compras e inventario valorizado.'
    });

    setError(null);
    setFieldErrors({});
    setAllowDuplicateDoc(true);
    showToast('Datos referenciales de ejemplo cargados.');
  };

  if (!isOpen) return null;

  // Live financial calculations (strictly using existing formulas)
  const age = birthDate ? calculateAge(birthDate) : 0;
  const incomeTotals = calculateIncomeTotals(
    monthlySales,
    otherBusinessIncome,
    salaryIncome,
    feesIncome,
    rentalIncome,
    otherPersonalIncome
  );
  const costOfSalesTotals = calculateCostOfSales(
    monthlySales,
    merchandisePurchases,
    rawMaterials,
    freightCost,
    transportSalesCost,
    otherSalesCosts
  );
  const businessExpensesTotals = calculateBusinessExpenses(
    costOfSalesTotals.grossProfit,
    rent,
    utilities,
    internetPhone,
    payroll,
    transportBusiness,
    maintenance,
    advertising,
    commissions,
    otherBusinessExpenses
  );
  const familyExpensesTotals = calculateFamilyExpenses(
    food,
    housing,
    education,
    health,
    transportFamily,
    utilitiesFamily,
    communication,
    otherFamilyExpenses
  );
  const totalFinancialObligations = calculateTotalObligations(obligations);
  const totalExistingDebtBalance = obligations.reduce(
    (sum, o) => sum + (Number(o.currentBalance) || 0),
    0
  );

  const incomeStatement = calculateIncomeStatement(
    monthlySales,
    costOfSalesTotals.totalCostOfSales,
    businessExpensesTotals.totalBusinessExpenses,
    incomeTotals.otherBusinessIncome + incomeTotals.totalPersonalIncome,
    0,
    familyExpensesTotals.totalFamilyExpenses,
    totalFinancialObligations
  );

  const balanceSheet = calculateBalanceSheet(
    cash,
    bankDeposits,
    inventoryValue,
    accountsReceivableValue,
    otherCurrentAssets,
    landValue,
    housingValue,
    commercialPremisesValue,
    vehiclesValue,
    machineryValue,
    equipmentValue,
    otherNonCurrentAssets,
    shortTermCredits,
    suppliersPayable,
    otherCurrentLiabilities,
    longTermCredits,
    otherNonCurrentLiabilities
  );

  const cashFlow = calculateCashFlow(
    monthlySales,
    salaryIncome,
    otherBusinessIncome + rentalIncome + otherPersonalIncome,
    accountsReceivableValue,
    costOfSalesTotals.totalCostOfSales,
    businessExpensesTotals.totalBusinessExpenses,
    familyExpensesTotals.totalFamilyExpenses,
    totalFinancialObligations,
    0
  );

  const totalMonthlyOutflows =
    costOfSalesTotals.totalCostOfSales +
    businessExpensesTotals.totalBusinessExpenses +
    familyExpensesTotals.totalFamilyExpenses;

  const paymentCapacity = calculatePaymentCapacity(
    incomeTotals.totalMonthlyIncome,
    totalMonthlyOutflows,
    totalFinancialObligations,
    proposedInstallment
  );

  const financialRatios = calculateFinancialRatios(
    balanceSheet.totalAssets,
    balanceSheet.totalLiabilities,
    incomeTotals.totalMonthlyIncome,
    totalFinancialObligations,
    paymentCapacity.availableFlow
  );

  const totalInventoryCalculated = inventoryList.reduce((acc, i) => acc + i.totalCostValue, 0);

  const docsVerifiedOrLoaded = documentsList.filter(
    (d) => d.status === 'Verificado' || d.status === 'Recibido'
  ).length;
  const docsPending = documentsList.filter((d) => d.status === 'Pendiente').length;
  const docsObserved = documentsList.filter((d) => d.status === 'Observado').length;

  const validateStep = (s: number): boolean => {
    const nextFieldErrors: Record<string, string> = {};
    let bannerMsg: string | null = null;

    if (s === 1) {
      if (!firstNames.trim()) {
        nextFieldErrors.firstNames = 'Ingrese los nombres del solicitante.';
      }
      if (!paternalSurname.trim()) {
        nextFieldErrors.paternalSurname = 'Ingrese el apellido paterno.';
      }
      if (!documentNumber.trim()) {
        nextFieldErrors.documentNumber = 'Ingrese el número de documento de identidad.';
      } else if (documentType === 'DNI' && !/^\d{8}$/.test(documentNumber.trim())) {
        nextFieldErrors.documentNumber = 'El DNI debe contener exactamente 8 dígitos numéricos.';
      } else if (documentType === 'RUC' && !/^\d{11}$/.test(documentNumber.trim())) {
        nextFieldErrors.documentNumber = 'El RUC debe contener exactamente 11 dígitos numéricos.';
      }
      if (duplicateApplicant && !allowDuplicateDoc) {
        nextFieldErrors.documentNumber = `Documento ya registrado en ${duplicateApplicant.code}. Confirma abajo si deseas crear otra solicitud.`;
      }
      if (!birthDate) {
        nextFieldErrors.birthDate = 'Seleccione la fecha de nacimiento.';
      } else if (age < 18) {
        nextFieldErrors.birthDate = 'El solicitante debe ser mayor de edad (mínimo 18 años).';
      }
      const cleanPhone = phone.replace(/[\s-]/g, '');
      if (!phone.trim()) {
        nextFieldErrors.phone = 'Ingrese un teléfono móvil de contacto.';
      } else if (cleanPhone.length < 9) {
        nextFieldErrors.phone = 'El número móvil debe tener al menos 9 dígitos.';
      }
      if (!homeAddress.trim()) {
        nextFieldErrors.homeAddress = 'Ingrese la dirección domiciliaria.';
      }
      if (Object.keys(nextFieldErrors).length > 0) {
        bannerMsg = 'Completa los campos obligatorios (*) del solicitante antes de continuar.';
      }
    } else if (s === 2) {
      if (!businessName.trim()) {
        nextFieldErrors.businessName = 'Ingrese el nombre comercial o razón social.';
      }
      if (!activityType.trim()) {
        nextFieldErrors.activityType = 'Indique la actividad económica o giro.';
      }
      if (!businessAddress.trim()) {
        nextFieldErrors.businessAddress = 'Ingrese la dirección del negocio.';
      }
      if (Object.keys(nextFieldErrors).length > 0) {
        bannerMsg = 'Completa la información obligatoria del negocio para continuar.';
      }
    } else if (s === 3) {
      if (Number(requestedAmount) <= 0) {
        nextFieldErrors.requestedAmount = 'El monto solicitado debe ser mayor a S/ 0.00.';
      }
      if (Number(termMonths) < 1) {
        nextFieldErrors.termMonths = 'El plazo debe ser al menos de 1 mes.';
      }
      if (Number(proposedInstallment) <= 0) {
        nextFieldErrors.proposedInstallment = 'La cuota estimada debe ser mayor a S/ 0.00.';
      }
      if (!destinationDescription.trim()) {
        nextFieldErrors.destinationDescription = 'Detalle el destino específico del crédito.';
      }
      if (Object.keys(nextFieldErrors).length > 0) {
        bannerMsg = 'Verifica los montos, plazo y destino de la solicitud crediticia.';
      }
    } else if (s === 4) {
      if (incomeTotals.totalMonthlyIncome <= 0) {
        nextFieldErrors.monthlySales = 'Registre al menos una fuente de ingresos mensual mayor a S/ 0.';
        bannerMsg = 'Debe registrar al menos una fuente de ingresos mensuales para calcular el flujo.';
      }
    } else if (s === 8) {
      if (!qualitative.analystConclusion.trim()) {
        nextFieldErrors.analystConclusion =
          'Registre la conclusión técnica del asesor para finalizar el expediente.';
        bannerMsg = 'La conclusión técnica del asesor es obligatoria para finalizar el expediente.';
      }
    }

    setFieldErrors(nextFieldErrors);
    setError(bannerMsg);
    return Object.keys(nextFieldErrors).length === 0;
  };

  const handleSaveAndNext = () => {
    if (!validateStep(step)) return;
    setCompletedSteps((prev) => Array.from(new Set([...prev, step])));
    showToast(`Paso ${step} guardado correctamente.`);
    setStep((prev) => Math.min(8, prev + 1));
  };

  const handleJumpToStep = (targetStep: number) => {
    setError(null);
    setFieldErrors({});
    if (targetStep <= step || completedSteps.includes(targetStep)) {
      setStep(targetStep);
      return;
    }
    if (targetStep === step + 1) {
      handleSaveAndNext();
      return;
    }
    // Validate intermediate steps before jumping multiple steps ahead
    for (let s = step; s < targetStep; s++) {
      if (!validateStep(s)) {
        setStep(s);
        return;
      }
      setCompletedSteps((prev) => Array.from(new Set([...prev, s])));
    }
    setStep(targetStep);
  };

  const handleAddObligation = () => {
    const newObl: FinancialObligation = {
      id: `obl-${Date.now()}`,
      entityName: '',
      creditType: 'Microempresa',
      originalAmount: 0,
      currentBalance: 0,
      monthlyInstallment: 0,
      totalInstallments: 12,
      paidInstallments: 0,
      pendingInstallments: 12,
      dueDate: new Date().toISOString().split('T')[0],
      status: 'Al día'
    };
    setObligations((prev) => [...prev, newObl]);
  };

  const handleRemoveObligation = (id: string) => {
    setObligations((prev) => prev.filter((o) => o.id !== id));
  };

  const handleObligationField = (id: string, field: keyof FinancialObligation, val: any) => {
    setObligations((prev) => prev.map((o) => (o.id === id ? { ...o, [field]: val } : o)));
  };

  const handleAddInventory = () => {
    const newInv: InventoryItem = {
      id: `inv-${Date.now()}`,
      productName: '',
      quantity: 1,
      unitCost: 0,
      totalCostValue: 0,
      sellingPrice: 0
    };
    setInventoryList((prev) => [...prev, newInv]);
  };

  const handleRemoveInventory = (id: string) => {
    setInventoryList((prev) => prev.filter((item) => item.id !== id));
  };

  const handleInventoryField = (id: string, field: keyof InventoryItem, val: any) => {
    setInventoryList((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const updated = { ...item, [field]: val };
        if (field === 'quantity' || field === 'unitCost') {
          updated.totalCostValue = Number(updated.quantity || 0) * Number(updated.unitCost || 0);
        }
        return updated;
      })
    );
  };

  const readFileAndAttach = (docId: string, file: File) => {
    const sizeStr =
      file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    const today = new Date().toISOString().split('T')[0];

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDocPreviewUrls((prev) => ({
          ...prev,
          [docId]: { url: reader.result as string, mime: file.type || 'application/octet-stream' }
        }));
      }
    };
    reader.readAsDataURL(file);

    setDocumentsList((prev) =>
      prev.map((d) =>
        d.id === docId
          ? {
              ...d,
              fileName: file.name,
              fileSize: sizeStr,
              uploadedAt: today,
              status: 'Recibido'
            }
          : d
      )
    );
    showToast(`Archivo "${file.name}" cargado correctamente.`);
  };

  const handleDropNewFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const today = new Date().toISOString().split('T')[0];
    Array.from(files).forEach((file, idx) => {
      const sizeStr =
        file.size >= 1024 * 1024
          ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
          : `${Math.max(1, Math.round(file.size / 1024))} KB`;
      const newId = `doc-up-${Date.now()}-${idx}`;
      const docTitle =
        newDocName.trim() && idx === 0
          ? newDocName.trim()
          : file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');

      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setDocPreviewUrls((prev) => ({
            ...prev,
            [newId]: { url: reader.result as string, mime: file.type || 'application/octet-stream' }
          }));
        }
      };
      reader.readAsDataURL(file);

      const createdItem: DocumentControlItem = {
        id: newId,
        name: docTitle,
        documentType: newDocType,
        status: 'Recibido',
        fileName: file.name,
        fileSize: sizeStr,
        uploadedAt: today
      };
      setDocumentsList((prev) => [...prev, createdItem]);
    });
    setNewDocName('');
    showToast(`${files.length} documento(s) agregado(s) al expediente.`);
  };

  const handleAddDocumentRequirement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocName.trim()) return;
    const item: DocumentControlItem = {
      id: `doc-req-${Date.now()}`,
      name: newDocName.trim(),
      documentType: newDocType,
      status: 'Pendiente'
    };
    setDocumentsList((prev) => [...prev, item]);
    setNewDocName('');
    showToast(`Requisito "${item.name}" agregado.`);
  };

  const handleDownloadDocument = (doc: DocumentControlItem) => {
    const fileObj = docPreviewUrls[doc.id];
    if (fileObj) {
      const a = document.createElement('a');
      a.href = fileObj.url;
      a.download = doc.fileName || `${doc.name}.pdf`;
      a.click();
      return;
    }
    // Fallback structured receipt text download when sample/placeholder metadata exists without local binary
    const summaryText = [
      `EVALÚA PERÚ - CONSTANCIA DE DOCUMENTO DE EXPEDIENTE`,
      `Documento: ${doc.name}`,
      `Tipo: ${doc.documentType}`,
      `Estado: ${doc.status}`,
      `Archivo registrado: ${doc.fileName || 'Sin archivo adjunto'}`,
      `Fecha de carga: ${doc.uploadedAt || 'Pendiente'}`
    ].join('\n');
    const blob = new Blob([summaryText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(doc.fileName || doc.name).replace(/[^a-zA-Z0-9._-]/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRemoveDocumentOrFile = (doc: DocumentControlItem) => {
    if (doc.fileName && !doc.id.startsWith('doc-up-') && !canDeleteBaseDocs) {
      // Clear file attachment back to Pendiente
      setDocumentsList((prev) =>
        prev.map((d) =>
          d.id === doc.id
            ? { ...d, fileName: undefined, fileSize: undefined, uploadedAt: undefined, status: 'Pendiente' }
            : d
        )
      );
      return;
    }
    if (doc.id.startsWith('doc-up-') || doc.id.startsWith('doc-req-') || canDeleteBaseDocs) {
      setDocumentsList((prev) => prev.filter((d) => d.id !== doc.id));
    } else {
      setDocumentsList((prev) =>
        prev.map((d) =>
          d.id === doc.id
            ? { ...d, fileName: undefined, fileSize: undefined, uploadedAt: undefined, status: 'Pendiente' }
            : d
        )
      );
    }
  };

  const handleSaveAndFinish = () => {
    for (const stepNum of [1, 2, 3, 4, 8]) {
      if (!validateStep(stepNum)) {
        setStep(stepNum);
        return;
      }
    }

    setIsSubmitting(true);
    const fullName = `${firstNames} ${paternalSurname} ${maternalSurname}`.trim();

    const created = createDossier({
      status: 'registrada',
      assignedAnalystId: currentUser?.id || 'usr-admin-hco',
      assignedAnalystName: currentUser?.name || 'Asesor Financiero',
      assignedAnalystRole: currentUser?.roleTitle || 'Analista de Crédito',
      agency: currentUser?.agency || 'Agencia Principal - Huánuco',

      personal: {
        firstNames,
        paternalSurname,
        maternalSurname,
        fullName,
        documentType,
        documentNumber,
        birthDate,
        age,
        maritalStatus: (maritalStatus || 'Soltero(a)') as MaritalStatus,
        dependentsCount: Number(dependentsCount),
        homeAddress,
        district,
        province,
        department,
        phone,
        email
      },

      business: {
        businessName: businessName || `${fullName} (Negocio)`,
        activityType,
        sector,
        businessAddress: businessAddress || homeAddress,
        operatingTimeYears: Number(operatingTimeYears),
        operatingTimeMonths: Number(operatingTimeMonths),
        businessType,
        employeesCount: Number(employeesCount),
        formality,
        activityDescription
      },

      terms: {
        creditProduct,
        requestedAmount: Number(requestedAmount),
        termMonths: Number(termMonths),
        paymentFrequency,
        estimatedPaymentDate,
        destination,
        destinationDescription,
        proposedInstallment: Number(proposedInstallment)
      },

      income: incomeTotals,
      costOfSales: costOfSalesTotals,
      businessExpenses: businessExpensesTotals,
      familyExpenses: familyExpensesTotals,
      incomeStatement,
      balanceSheet,
      obligations,
      cashFlow,
      paymentCapacity,
      ratios: financialRatios,

      inventory: inventoryList,
      accountsReceivable: receivablesList,
      accountsPayable: payablesList,

      references: referencesList,
      visitVerification,
      documents: documentsList,
      qualitative
    });

    setIsSubmitting(false);
    resetAllFields();
    onClose();
    setSelectedDossierId(created.id);
  };

  const currentStepMeta = WIZARD_STEPS[step - 1] || WIZARD_STEPS[0];
  const CurrentCardIcon = currentStepMeta.icon;

  const baseInputClass =
    'w-full py-2.5 pr-3 rounded-lg bg-[#F8FAFC] border text-xs font-medium text-[#0F172A] placeholder:text-[#94A3B8] outline-none transition-colors focus:bg-white focus:ring-2';
  const getFieldClass = (errKey?: string, withLeftIcon = true, isNumeric = false) =>
    `${baseInputClass} ${withLeftIcon ? 'pl-9' : 'pl-3'} ${isNumeric ? 'text-right font-mono tabular-nums font-semibold' : ''} ${
      errKey && fieldErrors[errKey]
        ? 'border-[#DC2626] bg-rose-50/30 focus:border-[#DC2626] focus:ring-rose-500/15'
        : 'border-[#D8E1EB] focus:border-[#1D63ED] focus:ring-[#1D63ED]/15'
    }`;
  const labelClass = 'block text-xs font-semibold text-[#1E293B] mb-1.5';

  const formatMoney = (val: number) =>
    val.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const renderFieldError = (errKey: string) =>
    fieldErrors[errKey] ? (
      <p className="mt-1 text-[11px] font-medium text-[#DC2626] flex items-center gap-1">
        <AlertCircle className="w-3 h-3 shrink-0" />
        <span>{fieldErrors[errKey]}</span>
      </p>
    ) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#072146]/55 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-6xl bg-[#F4F7FA] border border-[#DCE5F0] rounded-2xl shadow-2xl overflow-hidden my-2 max-h-[94vh] flex flex-col">
        {/* ENCABEZADO DEL REGISTRO */}
        <div className="relative px-5 py-4 bg-gradient-to-r from-[#EEF5FF] via-[#F6F9FE] to-[#E6EFFC] border-b border-[#DCE5F0] flex items-center justify-between gap-4 overflow-hidden shrink-0">
          {/* Decorative fintech vector card right accent */}
          <svg
            aria-hidden="true"
            viewBox="0 0 260 110"
            className="hidden lg:block absolute right-14 top-0 h-full w-64 pointer-events-none select-none opacity-80"
          >
            <path d="M50 0 C110 25, 160 85, 260 40 L260 110 L0 110 Z" fill="#DCE9FA" fillOpacity="0.55" />
            <rect x="115" y="16" width="110" height="72" rx="10" fill="#FFFFFF" stroke="#C7D9F2" strokeWidth="1.5" />
            <circle cx="140" cy="44" r="10" fill="#DBEAFE" />
            <path d="M135 44 C135 41, 145 41, 145 44" stroke="#1D63ED" strokeWidth="1.5" fill="none" />
            <circle cx="140" cy="39" r="3.5" fill="#1D63ED" />
            <rect x="158" y="34" width="48" height="5" rx="2.5" fill="#93C5FD" />
            <rect x="158" y="45" width="36" height="4" rx="2" fill="#CBD5E1" />
            <rect x="128" y="64" width="82" height="4" rx="2" fill="#E2E8F0" />
            <rect x="128" y="73" width="58" height="4" rx="2" fill="#E2E8F0" />
            <circle cx="216" cy="70" r="14" fill="#16A34A" />
            <path d="M210 70 L214.5 74.5 L223 65" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>

          <div className="flex items-center gap-3.5 relative z-10 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white border border-[#BFDBFE] text-[#1D63ED] flex items-center justify-center shadow-2xs shrink-0">
              <FilePlus2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-bold text-[#072146] tracking-tight truncate">
                Registro de Nuevo Expediente Crediticio
              </h2>
              <p className="text-xs sm:text-sm text-[#475569] font-medium truncate">
                Paso {step} de 8: <span className="text-[#0B2545] font-semibold">{currentStepMeta.subtitle}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 relative z-10 shrink-0">
            <button
              type="button"
              onClick={handleLoadDemoData}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-[#1D63ED] text-xs font-semibold border border-[#BFDBFE] shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
              title="Llenar con datos referenciales de prueba"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Cargar datos de ejemplo</span>
            </button>
            <button
              type="button"
              onClick={attemptClose}
              aria-label="Cerrar registro"
              className="w-9 h-9 rounded-lg bg-white/90 hover:bg-white border border-[#DCE5F0] text-[#475569] hover:text-[#072146] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* BARRA DE PROGRESO DE LOS OCHO PASOS */}
        <div className="bg-white border-b border-[#E2E8F0] px-4 sm:px-6 py-3 shrink-0 overflow-x-auto">
          <div className="min-w-[820px] relative">
            {/* Progress connecting line */}
            <div className="absolute top-[15px] left-[6%] right-[6%] h-[3px] bg-[#E5E7EB] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#16A34A] to-[#1D63ED] transition-all duration-300"
                style={{ width: `${((step - 1) / 7) * 100}%` }}
              />
            </div>

            <div className="grid grid-cols-8 gap-2 relative z-10">
              {WIZARD_STEPS.map((s) => {
                const StepIcon = s.icon;
                const isActive = step === s.n;
                const isDone = !isActive && (completedSteps.includes(s.n) || step > s.n);

                return (
                  <button
                    key={s.n}
                    type="button"
                    onClick={() => handleJumpToStep(s.n)}
                    className="flex flex-col items-center group cursor-pointer focus:outline-none"
                  >
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                        isActive
                          ? 'bg-[#1D63ED] text-white ring-4 ring-[#DBEAFE] shadow-xs'
                          : isDone
                          ? 'bg-[#16A34A] text-white shadow-2xs'
                          : 'bg-[#F1F5F9] text-[#64748B] border border-[#CBD5E1] group-hover:border-[#94A3B8]'
                      }`}
                    >
                      {isDone ? <Check className="w-4 h-4" /> : `0${s.n}`}
                    </span>

                    <span
                      className={`mt-1.5 w-full px-2 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-[#1D63ED] text-white shadow-xs'
                          : isDone
                          ? 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] group-hover:bg-[#D1FAE5]'
                          : 'bg-[#F4F7FA] text-[#475569] border border-[#E2E8F0] group-hover:bg-[#E2E8F0]/70'
                      }`}
                    >
                      <StepIcon className="w-3 h-3 shrink-0" />
                      <span>{s.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* BODY SCROLLABLE */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {stepToast && (
            <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{stepToast}</span>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-[#DC2626] text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {confirmExitOpen && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-start gap-2.5 text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block">¿Deseas salir del registro actual?</strong>
                  <span className="text-amber-800">
                    Tienes información ingresada en el formulario. Si sales ahora, el borrador actual no se guardará como expediente.
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmExitOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 font-semibold hover:bg-amber-100/60 cursor-pointer"
                >
                  Seguir editando
                </button>
                <button
                  type="button"
                  onClick={handleConfirmExit}
                  className="px-3.5 py-1.5 rounded-lg bg-[#DC2626] hover:bg-rose-700 text-white font-semibold cursor-pointer"
                >
                  Salir y descartar
                </button>
              </div>
            </div>
          )}

          {/* MAIN STEP CARD WITH DARK NAVY HEADER TAB */}
          <div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-t-xl bg-[#072146] text-white text-xs sm:text-sm font-semibold shadow-2xs">
              <CurrentCardIcon className="w-4 h-4 text-[#93C5FD]" />
              <span>{currentStepMeta.cardTitle}</span>
            </div>

            <div className="bg-white rounded-b-2xl rounded-tr-2xl border border-[#DCE5F0] p-5 sm:p-6 shadow-xs space-y-5">
              {/* PASO 1: SOLICITANTE */}
              {step === 1 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className={labelClass}>
                        <span className="text-[#DC2626]">*</span> Nombres
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={firstNames}
                          onChange={(e) => {
                            setFirstNames(e.target.value);
                            if (fieldErrors.firstNames) setFieldErrors((p) => ({ ...p, firstNames: '' }));
                          }}
                          placeholder="Ingrese nombres"
                          className={getFieldClass('firstNames')}
                        />
                      </div>
                      {renderFieldError('firstNames')}
                    </div>

                    <div>
                      <label className={labelClass}>
                        <span className="text-[#DC2626]">*</span> Apellido Paterno
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={paternalSurname}
                          onChange={(e) => {
                            setPaternalSurname(e.target.value);
                            if (fieldErrors.paternalSurname)
                              setFieldErrors((p) => ({ ...p, paternalSurname: '' }));
                          }}
                          placeholder="Ingrese apellido paterno"
                          className={getFieldClass('paternalSurname')}
                        />
                      </div>
                      {renderFieldError('paternalSurname')}
                    </div>

                    <div>
                      <label className={labelClass}>Apellido Materno</label>
                      <div className="relative">
                        <User className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={maternalSurname}
                          onChange={(e) => setMaternalSurname(e.target.value)}
                          placeholder="Ingrese apellido materno"
                          className={getFieldClass()}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className={labelClass}>
                        <span className="text-[#DC2626]">*</span> Tipo de Documento
                      </label>
                      <div className="relative">
                        <CreditCard className="w-4 h-4 text-[#1D63ED] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <select
                          value={documentType}
                          onChange={(e) => setDocumentType(e.target.value as DocumentType)}
                          className={getFieldClass()}
                        >
                          <option value="DNI">DNI (Documento Nacional)</option>
                          <option value="CE">Carné de Extranjería (CE)</option>
                          <option value="RUC">RUC 10 / 20</option>
                          <option value="PASAPORTE">Pasaporte</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>
                        <span className="text-[#DC2626]">*</span> Número de DNI / Doc.
                      </label>
                      <div className="relative">
                        <FileText className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={documentNumber}
                          onChange={(e) => {
                            setDocumentNumber(e.target.value);
                            setAllowDuplicateDoc(false);
                            if (fieldErrors.documentNumber)
                              setFieldErrors((p) => ({ ...p, documentNumber: '' }));
                          }}
                          placeholder="Ej. 45892134"
                          className={`${getFieldClass('documentNumber')} font-mono`}
                        />
                      </div>
                      {renderFieldError('documentNumber')}
                    </div>

                    <div>
                      <label className={labelClass}>
                        <span className="text-[#DC2626]">*</span> Fecha de Nacimiento
                      </label>
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="date"
                          value={birthDate}
                          onChange={(e) => {
                            setBirthDate(e.target.value);
                            if (fieldErrors.birthDate) setFieldErrors((p) => ({ ...p, birthDate: '' }));
                          }}
                          className={getFieldClass('birthDate')}
                        />
                      </div>
                      {renderFieldError('birthDate')}
                    </div>

                    <div>
                      <label className={labelClass}>Edad Calculada</label>
                      <div className="relative">
                        <Cake className="w-4 h-4 text-[#1D63ED] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          readOnly
                          value={birthDate ? `${age} años` : '-- años'}
                          className="w-full py-2.5 pl-9 pr-3 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-bold text-[#1D63ED] outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {duplicateApplicant && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>
                          Prevención de duplicados: el documento{' '}
                          <strong className="font-mono">{duplicateApplicant.personal.documentNumber}</strong> ya figura en el expediente{' '}
                          <strong>{duplicateApplicant.code}</strong> ({duplicateApplicant.personal.fullName}).
                        </span>
                      </div>
                      <label className="inline-flex items-center gap-1.5 font-semibold text-amber-950 cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={allowDuplicateDoc}
                          onChange={(e) => {
                            setAllowDuplicateDoc(e.target.checked);
                            if (e.target.checked) setFieldErrors((p) => ({ ...p, documentNumber: '' }));
                          }}
                          className="rounded border-amber-400 text-[#1D63ED]"
                        />
                        <span>Registrar nueva solicitud de todas formas</span>
                      </label>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className={labelClass}>Estado Civil</label>
                      <div className="relative">
                        <Heart className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <select
                          value={maritalStatus}
                          onChange={(e) => setMaritalStatus(e.target.value as MaritalStatus | '')}
                          className={getFieldClass()}
                        >
                          <option value="">Seleccione estado civil</option>
                          <option value="Soltero(a)">Soltero(a)</option>
                          <option value="Casado(a)">Casado(a)</option>
                          <option value="Conviviente">Conviviente</option>
                          <option value="Divorciado(a)">Divorciado(a)</option>
                          <option value="Viudo(a)">Viudo(a)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>Número de Dependientes</label>
                      <div className="relative">
                        <Users className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="number"
                          min={0}
                          value={dependentsCount}
                          onChange={(e) => setDependentsCount(Math.max(0, Number(e.target.value)))}
                          placeholder="0"
                          className={getFieldClass()}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>
                        <span className="text-[#DC2626]">*</span> Teléfono Móvil
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: '' }));
                          }}
                          placeholder="Ingrese número móvil"
                          className={getFieldClass('phone')}
                        />
                      </div>
                      {renderFieldError('phone')}
                    </div>

                    <div>
                      <label className={labelClass}>Correo Electrónico</label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="correo@ejemplo.pe"
                          className={getFieldClass()}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="lg:col-span-2">
                      <label className={labelClass}>
                        <span className="text-[#DC2626]">*</span> Dirección Domiciliaria
                      </label>
                      <div className="relative">
                        <Home className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={homeAddress}
                          onChange={(e) => {
                            setHomeAddress(e.target.value);
                            if (fieldErrors.homeAddress) setFieldErrors((p) => ({ ...p, homeAddress: '' }));
                          }}
                          placeholder="Ingrese dirección completa (Av., Jr., Mz., Lt.)"
                          className={getFieldClass('homeAddress')}
                        />
                      </div>
                      {renderFieldError('homeAddress')}
                    </div>

                    <div>
                      <label className={labelClass}>Distrito</label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={district}
                          onChange={(e) => setDistrict(e.target.value)}
                          placeholder="Ingrese distrito"
                          className={getFieldClass()}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>Departamento</label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          list="peru-departments-list"
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          placeholder="Seleccione o escriba"
                          className={getFieldClass()}
                        />
                        <datalist id="peru-departments-list">
                          {PERU_DEPARTMENTS.map((dep) => (
                            <option key={dep} value={dep} />
                          ))}
                        </datalist>
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>Provincia</label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={province}
                          onChange={(e) => setProvince(e.target.value)}
                          placeholder="Ingrese provincia"
                          className={getFieldClass()}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* PASO 2: NEGOCIO */}
              {step === 2 && (
                <div className="space-y-6">
                  <div>
                    <h4 className="text-xs font-bold text-[#072146] uppercase tracking-wide border-b border-[#E2E8F0] pb-2 mb-4">
                      A. Identificación y Giro Comercial
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="lg:col-span-2">
                        <label className={labelClass}>
                          <span className="text-[#DC2626]">*</span> Nombre o Razón Social del Negocio
                        </label>
                        <div className="relative">
                          <Building2 className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={businessName}
                            onChange={(e) => {
                              setBusinessName(e.target.value);
                              if (fieldErrors.businessName)
                                setFieldErrors((p) => ({ ...p, businessName: '' }));
                            }}
                            placeholder="Ej. Bodega y Minimarket San Martín"
                            className={getFieldClass('businessName')}
                          />
                        </div>
                        {renderFieldError('businessName')}
                      </div>

                      <div>
                        <label className={labelClass}>
                          <span className="text-[#DC2626]">*</span> Actividad Económica
                        </label>
                        <div className="relative">
                          <Briefcase className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={activityType}
                            onChange={(e) => {
                              setActivityType(e.target.value);
                              if (fieldErrors.activityType)
                                setFieldErrors((p) => ({ ...p, activityType: '' }));
                            }}
                            placeholder="Ej. Venta de abarrotes, taller"
                            className={getFieldClass('activityType')}
                          />
                        </div>
                        {renderFieldError('activityType')}
                      </div>

                      <div>
                        <label className={labelClass}>Sector Económico</label>
                        <div className="relative">
                          <TrendingUp className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <select
                            value={sector}
                            onChange={(e) => setSector(e.target.value as BusinessSector)}
                            className={getFieldClass()}
                          >
                            <option value="Comercio">Comercio</option>
                            <option value="Producción / Manufactura">Producción / Manufactura</option>
                            <option value="Servicios">Servicios</option>
                            <option value="Agropecuario">Agropecuario</option>
                            <option value="Transporte">Transporte</option>
                            <option value="Construcción">Construcción</option>
                            <option value="Otro">Otro</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-[#072146] uppercase tracking-wide border-b border-[#E2E8F0] pb-2 mb-4">
                      B. Ubicación, Antigüedad y Formalidad
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="lg:col-span-2">
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-semibold text-[#1E293B]">
                            <span className="text-[#DC2626]">*</span> Dirección del Negocio
                          </label>
                          {homeAddress.trim() && (
                            <button
                              type="button"
                              onClick={() => {
                                setBusinessAddress(homeAddress);
                                setFieldErrors((p) => ({ ...p, businessAddress: '' }));
                              }}
                              className="text-[11px] font-semibold text-[#1D63ED] hover:underline cursor-pointer"
                            >
                              Usar domicilio del solicitante
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <MapPin className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={businessAddress}
                            onChange={(e) => {
                              setBusinessAddress(e.target.value);
                              if (fieldErrors.businessAddress)
                                setFieldErrors((p) => ({ ...p, businessAddress: '' }));
                            }}
                            placeholder="Dirección donde opera el establecimiento"
                            className={getFieldClass('businessAddress')}
                          />
                        </div>
                        {renderFieldError('businessAddress')}
                      </div>

                      <div>
                        <label className={labelClass}>Antigüedad (Años)</label>
                        <div className="relative">
                          <Clock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="number"
                            min={0}
                            value={operatingTimeYears === 0 ? '' : operatingTimeYears}
                            onChange={(e) => setOperatingTimeYears(Math.max(0, Number(e.target.value)))}
                            placeholder="0"
                            className={getFieldClass(undefined, true, true)}
                          />
                        </div>
                      </div>

                      <div>
                        <label className={labelClass}>Meses Adicionales</label>
                        <div className="relative">
                          <Clock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="number"
                            min={0}
                            max={11}
                            value={operatingTimeMonths === 0 ? '' : operatingTimeMonths}
                            onChange={(e) =>
                              setOperatingTimeMonths(Math.min(11, Math.max(0, Number(e.target.value))))
                            }
                            placeholder="0"
                            className={getFieldClass(undefined, true, true)}
                          />
                        </div>
                      </div>

                      <div>
                        <label className={labelClass}>Tipo de Local / Ubicación</label>
                        <div className="relative">
                          <Home className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <select
                            value={businessType}
                            onChange={(e) => setBusinessType(e.target.value as any)}
                            className={getFieldClass()}
                          >
                            <option value="Propio">Propio</option>
                            <option value="Alquilado">Alquilado</option>
                            <option value="Familiar">Familiar</option>
                            <option value="Puesto de Mercado">Puesto de Mercado</option>
                            <option value="Ambulatorio">Ambulatorio</option>
                            <option value="Otro">Otro</option>
                          </select>
                        </div>
                      </div>

                      <div className="lg:col-span-2">
                        <label className={labelClass}>Formalidad Tributaria</label>
                        <div className="relative">
                          <ShieldCheck className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <select
                            value={formality}
                            onChange={(e) => setFormality(e.target.value as FormalityType)}
                            className={getFieldClass()}
                          >
                            <option value="Formal (RUC 10 / 20)">Formal (RUC 10 / 20)</option>
                            <option value="RUS (Régimen Único Simplificado)">
                              RUS (Régimen Único Simplificado)
                            </option>
                            <option value="Régimen Especial">Régimen Especial</option>
                            <option value="Régimen Mype Tributario">Régimen Mype Tributario</option>
                            <option value="Informal / En proceso">Informal / En proceso</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className={labelClass}>Número de Trabajadores</label>
                        <div className="relative">
                          <Users className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="number"
                            min={0}
                            value={employeesCount === 0 ? '' : employeesCount}
                            onChange={(e) => setEmployeesCount(Math.max(0, Number(e.target.value)))}
                            placeholder="0"
                            className={getFieldClass(undefined, true, true)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-[#072146] uppercase tracking-wide border-b border-[#E2E8F0] pb-2 mb-3">
                      C. Información Comercial Complementaria
                    </h4>
                    <label className={labelClass}>Descripción Operativa de la Actividad</label>
                    <textarea
                      rows={2}
                      value={activityDescription}
                      onChange={(e) => setActivityDescription(e.target.value)}
                      placeholder="Describe productos principales, horario de atención, proveedores o dinámica comercial..."
                      className={getFieldClass(undefined, false)}
                    />
                  </div>
                </div>
              )}

              {/* PASO 3: CRÉDITO */}
              {step === 3 && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className={labelClass}>Tipo / Producto de Crédito</label>
                      <div className="relative">
                        <CreditCard className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          list="credit-products-list"
                          value={creditProduct}
                          onChange={(e) => setCreditProduct(e.target.value)}
                          placeholder="Ej. Microcrédito Capital de Trabajo"
                          className={getFieldClass()}
                        />
                        <datalist id="credit-products-list">
                          <option value="Microcrédito Capital de Trabajo" />
                          <option value="Crédito PyME Activo Fijo" />
                          <option value="Crédito Comercial" />
                          <option value="Crédito Consumo Personal" />
                        </datalist>
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>
                        <span className="text-[#DC2626]">*</span> Monto Solicitado (S/)
                      </label>
                      <div className="relative">
                        <DollarSign className="w-4 h-4 text-[#1D63ED] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={requestedAmount === 0 ? '' : requestedAmount}
                          onChange={(e) => {
                            setRequestedAmount(Math.max(0, Number(e.target.value)));
                            if (fieldErrors.requestedAmount)
                              setFieldErrors((p) => ({ ...p, requestedAmount: '' }));
                          }}
                          placeholder="0.00"
                          className={getFieldClass('requestedAmount', true, true)}
                        />
                      </div>
                      {renderFieldError('requestedAmount')}
                    </div>

                    <div>
                      <label className={labelClass}>
                        <span className="text-[#DC2626]">*</span> Plazo Solicitado (Meses)
                      </label>
                      <div className="relative">
                        <Clock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="number"
                          min={1}
                          value={termMonths === 0 ? '' : termMonths}
                          onChange={(e) => {
                            setTermMonths(Math.max(0, Number(e.target.value)));
                            if (fieldErrors.termMonths) setFieldErrors((p) => ({ ...p, termMonths: '' }));
                          }}
                          placeholder="12"
                          className={getFieldClass('termMonths', true, true)}
                        />
                      </div>
                      {renderFieldError('termMonths')}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className={labelClass}>Frecuencia de Pago</label>
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <select
                          value={paymentFrequency}
                          onChange={(e) => setPaymentFrequency(e.target.value as PaymentFrequency)}
                          className={getFieldClass()}
                        >
                          <option value="Mensual">Mensual</option>
                          <option value="Quincenal">Quincenal</option>
                          <option value="Semanal">Semanal</option>
                          <option value="Al vencimiento">Al vencimiento</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>
                        <span className="text-[#DC2626]">*</span> Cuota Mensual Estimada (S/)
                      </label>
                      <div className="relative">
                        <DollarSign className="w-4 h-4 text-[#16A34A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={proposedInstallment === 0 ? '' : proposedInstallment}
                          onChange={(e) => {
                            setProposedInstallment(Math.max(0, Number(e.target.value)));
                            if (fieldErrors.proposedInstallment)
                              setFieldErrors((p) => ({ ...p, proposedInstallment: '' }));
                          }}
                          placeholder="0.00"
                          className={getFieldClass('proposedInstallment', true, true)}
                        />
                      </div>
                      {renderFieldError('proposedInstallment')}
                    </div>

                    <div>
                      <label className={labelClass}>Fecha Estimada de Primer Pago</label>
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="date"
                          value={estimatedPaymentDate}
                          onChange={(e) => setEstimatedPaymentDate(e.target.value)}
                          className={getFieldClass()}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className={labelClass}>Destino del Crédito</label>
                      <div className="relative">
                        <Briefcase className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <select
                          value={destination}
                          onChange={(e) => setDestination(e.target.value as CreditDestination)}
                          className={getFieldClass()}
                        >
                          <option value="Capital de trabajo">Capital de trabajo</option>
                          <option value="Compra de mercadería">Compra de mercadería</option>
                          <option value="Compra de activos">Compra de activos</option>
                          <option value="Ampliación del negocio">Ampliación del negocio</option>
                          <option value="Consolidación de deudas">Consolidación de deudas</option>
                          <option value="Consumo">Consumo</option>
                          <option value="Otro">Otro</option>
                        </select>
                      </div>
                    </div>

                    <div className="md:col-span-2">
                      <label className={labelClass}>
                        <span className="text-[#DC2626]">*</span> Descripción Detallada del Destino
                      </label>
                      <div className="relative">
                        <FileText className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={destinationDescription}
                          onChange={(e) => {
                            setDestinationDescription(e.target.value);
                            if (fieldErrors.destinationDescription)
                              setFieldErrors((p) => ({ ...p, destinationDescription: '' }));
                          }}
                          placeholder="Especifique en qué se invertirán los fondos solicitados..."
                          className={getFieldClass('destinationDescription')}
                        />
                      </div>
                      {renderFieldError('destinationDescription')}
                    </div>
                  </div>

                  {/* Referencial Summary Strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#E2E8F0] text-xs">
                    <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                      <span className="text-[11px] text-[#64748B] block">Monto solicitado</span>
                      <strong className="text-sm font-bold text-[#072146] font-mono tabular-nums">
                        S/ {formatMoney(requestedAmount)}
                      </strong>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                      <span className="text-[11px] text-[#64748B] block">Plazo / Frecuencia</span>
                      <strong className="text-sm font-bold text-[#072146]">
                        {termMonths} meses · {paymentFrequency}
                      </strong>
                    </div>
                    <div className="p-3 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]">
                      <span className="text-[11px] text-[#1D63ED] block">Suma referencial de cuotas</span>
                      <strong className="text-sm font-bold text-[#1D63ED] font-mono tabular-nums">
                        S/ {formatMoney(proposedInstallment * termMonths)}
                      </strong>
                    </div>
                  </div>
                </div>
              )}

              {/* PASO 4: INGRESOS Y GASTOS */}
              {step === 4 && (
                <div className="space-y-5">
                  {/* Live Economic Totals */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                      <span className="text-[11px] font-semibold text-emerald-700 block">
                        Total Ingresos Mensuales
                      </span>
                      <strong className="text-lg font-bold text-emerald-700 font-mono tabular-nums mt-0.5 block">
                        S/ {formatMoney(incomeTotals.totalMonthlyIncome)}
                      </strong>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]">
                      <span className="text-[11px] font-semibold text-[#1D63ED] block">
                        Utilidad Bruta Comercial
                      </span>
                      <strong className="text-lg font-bold text-[#1D63ED] font-mono tabular-nums mt-0.5 block">
                        S/ {formatMoney(costOfSalesTotals.grossProfit)}
                      </strong>
                    </div>
                    <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200">
                      <span className="text-[11px] font-semibold text-amber-800 block">
                        Gastos Negocio + Familia
                      </span>
                      <strong className="text-lg font-bold text-amber-800 font-mono tabular-nums mt-0.5 block">
                        S/ {formatMoney(businessExpensesTotals.totalBusinessExpenses + familyExpensesTotals.totalFamilyExpenses)}
                      </strong>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#D8E1EB]">
                      <span className="text-[11px] font-semibold text-[#475569] block">
                        Disponible antes de Cuotas
                      </span>
                      <strong
                        className={`text-lg font-bold font-mono tabular-nums mt-0.5 block ${
                          incomeStatement.resultBeforeFinancialObligations >= 0
                            ? 'text-[#072146]'
                            : 'text-[#DC2626]'
                        }`}
                      >
                        S/ {formatMoney(incomeStatement.resultBeforeFinancialObligations)}
                      </strong>
                    </div>
                  </div>

                  {/* 1. Ingresos & 2. Costo de Ventas */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] space-y-3">
                      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                        <h4 className="text-xs font-bold text-[#072146]">1. Ingresos Mensuales (S/)</h4>
                        <span className="text-xs font-bold text-emerald-700 font-mono tabular-nums">
                          Subtotal: S/ {formatMoney(incomeTotals.totalMonthlyIncome)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div>
                          <label className={labelClass}>
                            <span className="text-[#DC2626]">*</span> Ventas Negocio
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={monthlySales === 0 ? '' : monthlySales}
                            onChange={(e) => {
                              setMonthlySales(Math.max(0, Number(e.target.value)));
                              if (fieldErrors.monthlySales) setFieldErrors((p) => ({ ...p, monthlySales: '' }));
                            }}
                            placeholder="0.00"
                            className={getFieldClass('monthlySales', false, true)}
                          />
                          {renderFieldError('monthlySales')}
                        </div>
                        <div>
                          <label className={labelClass}>Otros Negocio</label>
                          <input
                            type="number"
                            min={0}
                            value={otherBusinessIncome === 0 ? '' : otherBusinessIncome}
                            onChange={(e) => setOtherBusinessIncome(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Sueldo / Planilla</label>
                          <input
                            type="number"
                            min={0}
                            value={salaryIncome === 0 ? '' : salaryIncome}
                            onChange={(e) => setSalaryIncome(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Honorarios</label>
                          <input
                            type="number"
                            min={0}
                            value={feesIncome === 0 ? '' : feesIncome}
                            onChange={(e) => setFeesIncome(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Alquileres</label>
                          <input
                            type="number"
                            min={0}
                            value={rentalIncome === 0 ? '' : rentalIncome}
                            onChange={(e) => setRentalIncome(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Otros Personales</label>
                          <input
                            type="number"
                            min={0}
                            value={otherPersonalIncome === 0 ? '' : otherPersonalIncome}
                            onChange={(e) => setOtherPersonalIncome(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] space-y-3">
                      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                        <h4 className="text-xs font-bold text-[#072146]">2. Costo de Ventas Mensual (S/)</h4>
                        <span className="text-xs font-bold text-[#1D63ED] font-mono tabular-nums">
                          Total Costo: S/ {formatMoney(costOfSalesTotals.totalCostOfSales)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div>
                          <label className={labelClass}>Mercadería</label>
                          <input
                            type="number"
                            min={0}
                            value={merchandisePurchases === 0 ? '' : merchandisePurchases}
                            onChange={(e) => setMerchandisePurchases(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Materia Prima</label>
                          <input
                            type="number"
                            min={0}
                            value={rawMaterials === 0 ? '' : rawMaterials}
                            onChange={(e) => setRawMaterials(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Fletes Compra</label>
                          <input
                            type="number"
                            min={0}
                            value={freightCost === 0 ? '' : freightCost}
                            onChange={(e) => setFreightCost(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Transp. Ventas</label>
                          <input
                            type="number"
                            min={0}
                            value={transportSalesCost === 0 ? '' : transportSalesCost}
                            onChange={(e) => setTransportSalesCost(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Otros Costos</label>
                          <input
                            type="number"
                            min={0}
                            value={otherSalesCosts === 0 ? '' : otherSalesCosts}
                            onChange={(e) => setOtherSalesCosts(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div className="p-2 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] flex flex-col justify-center text-right">
                          <span className="text-[10px] font-semibold text-[#1D63ED]">Utilidad Bruta</span>
                          <strong className="text-xs font-bold text-[#072146] font-mono tabular-nums">
                            S/ {formatMoney(costOfSalesTotals.grossProfit)}
                          </strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 3. Gastos del Negocio & 4. Gastos Familiares */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] space-y-3">
                      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                        <h4 className="text-xs font-bold text-[#072146]">3. Gastos Operativos del Negocio (S/)</h4>
                        <span className="text-xs font-bold text-amber-700 font-mono tabular-nums">
                          Total: S/ {formatMoney(businessExpensesTotals.totalBusinessExpenses)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div>
                          <label className={labelClass}>Alquiler Local</label>
                          <input
                            type="number"
                            min={0}
                            value={rent === 0 ? '' : rent}
                            onChange={(e) => setRent(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Luz / Agua</label>
                          <input
                            type="number"
                            min={0}
                            value={utilities === 0 ? '' : utilities}
                            onChange={(e) => setUtilities(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Internet / Tel.</label>
                          <input
                            type="number"
                            min={0}
                            value={internetPhone === 0 ? '' : internetPhone}
                            onChange={(e) => setInternetPhone(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Personal / Sueldos</label>
                          <input
                            type="number"
                            min={0}
                            value={payroll === 0 ? '' : payroll}
                            onChange={(e) => setPayroll(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Transporte</label>
                          <input
                            type="number"
                            min={0}
                            value={transportBusiness === 0 ? '' : transportBusiness}
                            onChange={(e) => setTransportBusiness(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Mantenimiento</label>
                          <input
                            type="number"
                            min={0}
                            value={maintenance === 0 ? '' : maintenance}
                            onChange={(e) => setMaintenance(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Publicidad</label>
                          <input
                            type="number"
                            min={0}
                            value={advertising === 0 ? '' : advertising}
                            onChange={(e) => setAdvertising(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Comisiones</label>
                          <input
                            type="number"
                            min={0}
                            value={commissions === 0 ? '' : commissions}
                            onChange={(e) => setCommissions(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Otros Gastos</label>
                          <input
                            type="number"
                            min={0}
                            value={otherBusinessExpenses === 0 ? '' : otherBusinessExpenses}
                            onChange={(e) => setOtherBusinessExpenses(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] space-y-3">
                      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                        <h4 className="text-xs font-bold text-[#072146]">4. Gastos Familiares Mensuales (S/)</h4>
                        <span className="text-xs font-bold text-[#DC2626] font-mono tabular-nums">
                          Total: S/ {formatMoney(familyExpensesTotals.totalFamilyExpenses)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div>
                          <label className={labelClass}>Alimentación</label>
                          <input
                            type="number"
                            min={0}
                            value={food === 0 ? '' : food}
                            onChange={(e) => setFood(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Vivienda</label>
                          <input
                            type="number"
                            min={0}
                            value={housing === 0 ? '' : housing}
                            onChange={(e) => setHousing(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Educación</label>
                          <input
                            type="number"
                            min={0}
                            value={education === 0 ? '' : education}
                            onChange={(e) => setEducation(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Salud</label>
                          <input
                            type="number"
                            min={0}
                            value={health === 0 ? '' : health}
                            onChange={(e) => setHealth(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Transporte</label>
                          <input
                            type="number"
                            min={0}
                            value={transportFamily === 0 ? '' : transportFamily}
                            onChange={(e) => setTransportFamily(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Servicios Hogar</label>
                          <input
                            type="number"
                            min={0}
                            value={utilitiesFamily === 0 ? '' : utilitiesFamily}
                            onChange={(e) => setUtilitiesFamily(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Comunicación</label>
                          <input
                            type="number"
                            min={0}
                            value={communication === 0 ? '' : communication}
                            onChange={(e) => setCommunication(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Otros Familiares</label>
                          <input
                            type="number"
                            min={0}
                            value={otherFamilyExpenses === 0 ? '' : otherFamilyExpenses}
                            onChange={(e) => setOtherFamilyExpenses(Math.max(0, Number(e.target.value)))}
                            placeholder="0.00"
                            className={getFieldClass(undefined, false, true)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* PASO 5: ESTADOS FINANCIEROS (BALANCE GENERAL + ESTADO DE RESULTADOS) */}
              {step === 5 && (
                <div className="space-y-5">
                  {/* Balance Summary Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-semibold text-emerald-700 block">Total Activos</span>
                        <strong className="text-lg font-bold text-emerald-800 font-mono tabular-nums">
                          S/ {formatMoney(balanceSheet.totalAssets)}
                        </strong>
                      </div>
                      <span className="text-[11px] text-emerald-700 font-mono text-right">
                        Corr: {formatMoney(balanceSheet.totalCurrentAssets)}
                        <br />
                        No Corr: {formatMoney(balanceSheet.totalNonCurrentAssets)}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-semibold text-amber-800 block">Total Pasivos</span>
                        <strong className="text-lg font-bold text-amber-900 font-mono tabular-nums">
                          S/ {formatMoney(balanceSheet.totalLiabilities)}
                        </strong>
                      </div>
                      <span className="text-[11px] text-amber-800 font-mono text-right">
                        CP: {formatMoney(balanceSheet.totalCurrentLiabilities)}
                        <br />
                        LP: {formatMoney(balanceSheet.totalNonCurrentLiabilities)}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-semibold text-[#1D63ED] block">
                          Patrimonio Neto (A - P)
                        </span>
                        <strong className="text-lg font-bold text-[#072146] font-mono tabular-nums">
                          S/ {formatMoney(balanceSheet.equity)}
                        </strong>
                      </div>
                      <span className="text-[11px] text-[#1D63ED] font-semibold">Soles (S/)</span>
                    </div>
                  </div>

                  {/* A. Balance General Editable Table Columns */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {/* ACTIVOS */}
                    <div className="border border-[#E2E8F0] rounded-xl overflow-hidden">
                      <div className="bg-[#072146] text-white px-4 py-2.5 flex items-center justify-between text-xs font-semibold">
                        <span>Balance General · Activos</span>
                        <span className="font-mono tabular-nums">S/ {formatMoney(balanceSheet.totalAssets)}</span>
                      </div>
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] text-[11px]">
                            <th className="py-2 px-3 text-left font-semibold">Concepto / Cuenta</th>
                            <th className="py-2 px-3 text-right font-semibold w-40">Importe (S/)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          <tr className="bg-[#EFF6FF]/60 font-semibold text-[#1D63ED]">
                            <td className="py-1.5 px-3">Activo Corriente</td>
                            <td className="py-1.5 px-3 text-right font-mono tabular-nums">
                              S/ {formatMoney(balanceSheet.totalCurrentAssets)}
                            </td>
                          </tr>
                          {[
                            { label: 'Caja (Efectivo disponible)', val: cash, set: setCash },
                            { label: 'Bancos / Cuentas de ahorro', val: bankDeposits, set: setBankDeposits },
                            { label: 'Inventarios de mercadería', val: inventoryValue, set: setInventoryValue },
                            { label: 'Cuentas por cobrar', val: accountsReceivableValue, set: setAccountsReceivableValue },
                            { label: 'Otros activos corrientes', val: otherCurrentAssets, set: setOtherCurrentAssets }
                          ].map((row) => (
                            <tr key={row.label}>
                              <td className="py-1.5 px-3 text-[#334155]">{row.label}</td>
                              <td className="py-1.5 px-3">
                                <input
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  value={row.val === 0 ? '' : row.val}
                                  onChange={(e) => row.set(Math.max(0, Number(e.target.value)))}
                                  placeholder="0.00"
                                  className="w-full py-1 px-2 rounded border border-[#D8E1EB] bg-[#F8FAFC] focus:bg-white focus:border-[#1D63ED] text-right font-mono tabular-nums text-xs outline-none"
                                />
                              </td>
                            </tr>
                          ))}

                          <tr className="bg-[#EFF6FF]/60 font-semibold text-[#1D63ED]">
                            <td className="py-1.5 px-3">Activo No Corriente</td>
                            <td className="py-1.5 px-3 text-right font-mono tabular-nums">
                              S/ {formatMoney(balanceSheet.totalNonCurrentAssets)}
                            </td>
                          </tr>
                          {[
                            { label: 'Terrenos', val: landValue, set: setLandValue },
                            { label: 'Inmueble / Vivienda', val: housingValue, set: setHousingValue },
                            { label: 'Local comercial', val: commercialPremisesValue, set: setCommercialPremisesValue },
                            { label: 'Vehículos', val: vehiclesValue, set: setVehiclesValue },
                            { label: 'Maquinaria', val: machineryValue, set: setMachineryValue },
                            { label: 'Equipos y muebles', val: equipmentValue, set: setEquipmentValue },
                            { label: 'Otros activos fijos', val: otherNonCurrentAssets, set: setOtherNonCurrentAssets }
                          ].map((row) => (
                            <tr key={row.label}>
                              <td className="py-1.5 px-3 text-[#334155]">{row.label}</td>
                              <td className="py-1.5 px-3">
                                <input
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  value={row.val === 0 ? '' : row.val}
                                  onChange={(e) => row.set(Math.max(0, Number(e.target.value)))}
                                  placeholder="0.00"
                                  className="w-full py-1 px-2 rounded border border-[#D8E1EB] bg-[#F8FAFC] focus:bg-white focus:border-[#1D63ED] text-right font-mono tabular-nums text-xs outline-none"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="bg-emerald-50 border-t border-emerald-200 font-bold text-emerald-800">
                            <td className="py-2 px-3">TOTAL ACTIVOS</td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums">
                              S/ {formatMoney(balanceSheet.totalAssets)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>

                    {/* PASIVOS + ESTADO DE RESULTADOS */}
                    <div className="space-y-5">
                      <div className="border border-[#E2E8F0] rounded-xl overflow-hidden">
                        <div className="bg-[#072146] text-white px-4 py-2.5 flex items-center justify-between text-xs font-semibold">
                          <span>Balance General · Pasivos y Patrimonio</span>
                          <span className="font-mono tabular-nums">
                            S/ {formatMoney(balanceSheet.totalLiabilities + balanceSheet.equity)}
                          </span>
                        </div>
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] text-[11px]">
                              <th className="py-2 px-3 text-left font-semibold">Concepto / Cuenta</th>
                              <th className="py-2 px-3 text-right font-semibold w-40">Importe (S/)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F1F5F9]">
                            <tr className="bg-amber-50/70 font-semibold text-amber-800">
                              <td className="py-1.5 px-3">Pasivo Corriente</td>
                              <td className="py-1.5 px-3 text-right font-mono tabular-nums">
                                S/ {formatMoney(balanceSheet.totalCurrentLiabilities)}
                              </td>
                            </tr>
                            {[
                              { label: 'Deudas financieras corto plazo', val: shortTermCredits, set: setShortTermCredits },
                              { label: 'Proveedores por pagar', val: suppliersPayable, set: setSuppliersPayable },
                              { label: 'Otros pasivos corrientes', val: otherCurrentLiabilities, set: setOtherCurrentLiabilities }
                            ].map((row) => (
                              <tr key={row.label}>
                                <td className="py-1.5 px-3 text-[#334155]">{row.label}</td>
                                <td className="py-1.5 px-3">
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    value={row.val === 0 ? '' : row.val}
                                    onChange={(e) => row.set(Math.max(0, Number(e.target.value)))}
                                    placeholder="0.00"
                                    className="w-full py-1 px-2 rounded border border-[#D8E1EB] bg-[#F8FAFC] focus:bg-white focus:border-[#1D63ED] text-right font-mono tabular-nums text-xs outline-none"
                                  />
                                </td>
                              </tr>
                            ))}

                            <tr className="bg-amber-50/70 font-semibold text-amber-800">
                              <td className="py-1.5 px-3">Pasivo No Corriente</td>
                              <td className="py-1.5 px-3 text-right font-mono tabular-nums">
                                S/ {formatMoney(balanceSheet.totalNonCurrentLiabilities)}
                              </td>
                            </tr>
                            {[
                              { label: 'Deudas largo plazo (> 12 meses)', val: longTermCredits, set: setLongTermCredits },
                              { label: 'Otros pasivos largo plazo', val: otherNonCurrentLiabilities, set: setOtherNonCurrentLiabilities }
                            ].map((row) => (
                              <tr key={row.label}>
                                <td className="py-1.5 px-3 text-[#334155]">{row.label}</td>
                                <td className="py-1.5 px-3">
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    value={row.val === 0 ? '' : row.val}
                                    onChange={(e) => row.set(Math.max(0, Number(e.target.value)))}
                                    placeholder="0.00"
                                    className="w-full py-1 px-2 rounded border border-[#D8E1EB] bg-[#F8FAFC] focus:bg-white focus:border-[#1D63ED] text-right font-mono tabular-nums text-xs outline-none"
                                  />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr className="bg-amber-50 border-t border-amber-200 font-bold text-amber-900">
                              <td className="py-2 px-3">TOTAL PASIVOS</td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums">
                                S/ {formatMoney(balanceSheet.totalLiabilities)}
                              </td>
                            </tr>
                            <tr className="bg-[#EFF6FF] border-t border-[#BFDBFE] font-bold text-[#1D63ED]">
                              <td className="py-2 px-3">PATRIMONIO NETO</td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums">
                                S/ {formatMoney(balanceSheet.equity)}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>

                      {/* B. Estado de Ganancias y Pérdidas */}
                      <div className="border border-[#E2E8F0] rounded-xl overflow-hidden">
                        <div className="bg-[#1D63ED] text-white px-4 py-2.5 flex items-center justify-between text-xs font-semibold">
                          <span>Estado de Ganancias y Pérdidas (Mensual)</span>
                          <span className="font-mono tabular-nums">
                            Disponible: S/ {formatMoney(incomeStatement.availableResult)}
                          </span>
                        </div>
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] text-[11px]">
                              <th className="py-2 px-3 text-left font-semibold">Concepto</th>
                              <th className="py-2 px-3 text-right font-semibold">Importe (S/)</th>
                              <th className="py-2 px-3 text-right font-semibold">% Ventas</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F1F5F9]">
                            {[
                              { label: '(+) Ventas mensuales', amount: incomeStatement.salesIncome, tone: 'text-[#0F172A]' },
                              { label: '(-) Costo de ventas', amount: -incomeStatement.costOfSales, tone: 'text-[#DC2626]' },
                              { label: '(=) Utilidad bruta', amount: incomeStatement.grossProfit, tone: 'font-bold text-[#1D63ED] bg-[#F8FAFC]' },
                              { label: '(-) Gastos operativos del negocio', amount: -incomeStatement.operatingExpenses, tone: 'text-[#DC2626]' },
                              { label: '(=) Resultado operativo', amount: incomeStatement.operatingResult, tone: 'font-semibold text-[#072146] bg-[#F8FAFC]' },
                              { label: '(+) Otros ingresos personales/negocio', amount: incomeStatement.otherIncome, tone: 'text-emerald-700' },
                              { label: '(-) Gastos familiares', amount: -familyExpensesTotals.totalFamilyExpenses, tone: 'text-[#DC2626]' },
                              { label: '(-) Cuotas financieras vigentes', amount: -incomeStatement.financialInstallments, tone: 'text-amber-700' },
                              {
                                label: '(=) Excedente disponible mensual',
                                amount: incomeStatement.availableResult,
                                tone: `font-bold ${
                                  incomeStatement.availableResult >= 0
                                    ? 'bg-emerald-50 text-emerald-800'
                                    : 'bg-rose-50 text-[#DC2626]'
                                }`
                              }
                            ].map((r) => {
                              const pct =
                                incomeStatement.salesIncome > 0
                                  ? `${((Math.abs(r.amount) / incomeStatement.salesIncome) * 100).toFixed(1)}%`
                                  : '0.0%';
                              return (
                                <tr key={r.label} className={r.tone}>
                                  <td className="py-1.5 px-3">{r.label}</td>
                                  <td className="py-1.5 px-3 text-right font-mono tabular-nums">
                                    S/ {formatMoney(r.amount)}
                                  </td>
                                  <td className="py-1.5 px-3 text-right font-mono tabular-nums text-[#64748B]">
                                    {pct}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* PASO 6: CAPACIDAD DE PAGO */}
              {step === 6 && (
                <div className="space-y-5">
                  {/* Capacity KPI Strip */}
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                      <span className="text-[11px] text-[#64748B] block">Total de Ingresos</span>
                      <strong className="text-base font-bold text-emerald-700 font-mono tabular-nums">
                        S/ {formatMoney(paymentCapacity.monthlyIncome)}
                      </strong>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                      <span className="text-[11px] text-[#64748B] block">Total de Gastos</span>
                      <strong className="text-base font-bold text-[#DC2626] font-mono tabular-nums">
                        S/ {formatMoney(paymentCapacity.monthlyExpenses)}
                      </strong>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                      <span className="text-[11px] text-[#64748B] block">Deudas Vigentes (Saldo)</span>
                      <strong className="text-base font-bold text-[#072146] font-mono tabular-nums">
                        S/ {formatMoney(totalExistingDebtBalance)}
                      </strong>
                    </div>
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                      <span className="text-[11px] text-amber-800 block">Cuotas Mensuales</span>
                      <strong className="text-base font-bold text-amber-900 font-mono tabular-nums">
                        S/ {formatMoney(paymentCapacity.currentFinancialObligations)}
                      </strong>
                    </div>
                    <div className="p-3 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE]">
                      <span className="text-[11px] text-[#1D63ED] block">Disponible Mensual</span>
                      <strong className="text-base font-bold text-[#1D63ED] font-mono tabular-nums">
                        S/ {formatMoney(paymentCapacity.availableFlow)}
                      </strong>
                    </div>
                    <div
                      className={`p-3 rounded-xl border ${
                        paymentCapacity.remainingSurplusAfterProposedInstallment >= 0
                          ? 'bg-emerald-50 border-emerald-200'
                          : 'bg-rose-50 border-rose-200'
                      }`}
                    >
                      <span
                        className={`text-[11px] block font-semibold ${
                          paymentCapacity.remainingSurplusAfterProposedInstallment >= 0
                            ? 'text-emerald-700'
                            : 'text-[#DC2626]'
                        }`}
                      >
                        Capacidad Post-Cuota
                      </span>
                      <strong
                        className={`text-base font-bold font-mono tabular-nums ${
                          paymentCapacity.remainingSurplusAfterProposedInstallment >= 0
                            ? 'text-emerald-800'
                            : 'text-[#DC2626]'
                        }`}
                      >
                        S/ {formatMoney(paymentCapacity.remainingSurplusAfterProposedInstallment)}
                      </strong>
                    </div>
                  </div>

                  {/* Visual Capacity Indicators */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#334155]">Endeudamiento s/ Activos</span>
                        <strong className="font-mono text-[#072146] tabular-nums">
                          {financialRatios.indebtednessRatio.toFixed(1)}%
                        </strong>
                      </div>
                      <div className="h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            financialRatios.indebtednessRatio <= 50
                              ? 'bg-[#16A34A]'
                              : financialRatios.indebtednessRatio <= 75
                              ? 'bg-[#D97706]'
                              : 'bg-[#DC2626]'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(4, financialRatios.indebtednessRatio))}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-[#64748B] block">Pasivos Totales / Activos Totales</span>
                    </div>

                    <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#334155]">Carga Financiera</span>
                        <strong className="font-mono text-[#1D63ED] tabular-nums">
                          {financialRatios.financialBurdenRatio.toFixed(1)}%
                        </strong>
                      </div>
                      <div className="h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            financialRatios.financialBurdenRatio <= 30
                              ? 'bg-[#16A34A]'
                              : financialRatios.financialBurdenRatio <= 45
                              ? 'bg-[#D97706]'
                              : 'bg-[#DC2626]'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(4, financialRatios.financialBurdenRatio))}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-[#64748B] block">Cuotas Vigentes / Ingresos Mensuales</span>
                    </div>

                    <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#334155]">Cobertura de Cuota Propuesta</span>
                        <strong
                          className={`font-mono tabular-nums ${
                            paymentCapacity.remainingSurplusAfterProposedInstallment >= 0
                              ? 'text-emerald-700'
                              : 'text-[#DC2626]'
                          }`}
                        >
                          {paymentCapacity.proposedInstallment > 0
                            ? `${(paymentCapacity.availableFlow / paymentCapacity.proposedInstallment).toFixed(2)}x`
                            : `${financialRatios.debtCoverageRatio.toFixed(2)}x`}
                        </strong>
                      </div>
                      <div className="h-2 bg-[#E2E8F0] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            paymentCapacity.remainingSurplusAfterProposedInstallment >= 0
                              ? 'bg-[#16A34A]'
                              : 'bg-[#DC2626]'
                          }`}
                          style={{
                            width: `${
                              paymentCapacity.proposedInstallment > 0
                                ? Math.min(
                                    100,
                                    Math.max(
                                      6,
                                      (paymentCapacity.availableFlow / paymentCapacity.proposedInstallment) * 50
                                    )
                                  )
                                : 100
                            }%`
                          }}
                        />
                      </div>
                      <span className="text-[11px] text-[#64748B] block">
                        Cuota propuesta: S/ {formatMoney(paymentCapacity.proposedInstallment)}
                      </span>
                    </div>
                  </div>

                  {/* Obligaciones Financieras Vigentes */}
                  <div className="border border-[#E2E8F0] rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-[#072146]">
                          Deudas y Obligaciones Financieras Registradas ({obligations.length})
                        </h4>
                        <p className="text-[11px] text-[#64748B]">
                          Cada cuota mensual registrada se descuenta automáticamente del disponible mensual.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddObligation}
                        className="px-3.5 py-2 rounded-lg bg-[#EFF6FF] hover:bg-[#1D63ED] text-[#1D63ED] hover:text-white border border-[#BFDBFE] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Agregar Obligación</span>
                      </button>
                    </div>

                    {obligations.length === 0 ? (
                      <div className="py-6 text-center text-xs text-[#64748B] bg-[#F8FAFC] rounded-lg border border-dashed border-[#CBD5E1]">
                        Sin obligaciones financieras registradas. Haz clic en «Agregar Obligación» si el solicitante mantiene créditos vigentes.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {obligations.map((obl) => (
                          <div
                            key={obl.id}
                            className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-xs items-end"
                          >
                            <div className="col-span-2">
                              <label className="text-[11px] font-semibold text-[#475569] block mb-1">
                                Entidad Financiera / Acreedor
                              </label>
                              <input
                                type="text"
                                value={obl.entityName}
                                onChange={(e) => handleObligationField(obl.id, 'entityName', e.target.value)}
                                placeholder="Ej. Caja Huancayo, BCP, Proveedor"
                                className={getFieldClass(undefined, false)}
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-semibold text-[#475569] block mb-1">
                                Saldo Actual (S/)
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={obl.currentBalance === 0 ? '' : obl.currentBalance}
                                onChange={(e) =>
                                  handleObligationField(obl.id, 'currentBalance', Math.max(0, Number(e.target.value)))
                                }
                                placeholder="0.00"
                                className={getFieldClass(undefined, false, true)}
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-semibold text-[#475569] block mb-1">
                                Cuota Mensual (S/)
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={obl.monthlyInstallment === 0 ? '' : obl.monthlyInstallment}
                                onChange={(e) =>
                                  handleObligationField(
                                    obl.id,
                                    'monthlyInstallment',
                                    Math.max(0, Number(e.target.value))
                                  )
                                }
                                placeholder="0.00"
                                className={getFieldClass(undefined, false, true)}
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-semibold text-[#475569] block mb-1">Estado</label>
                              <select
                                value={obl.status}
                                onChange={(e) => handleObligationField(obl.id, 'status', e.target.value)}
                                className={getFieldClass(undefined, false)}
                              >
                                <option value="Al día">Al día</option>
                                <option value="Pendiente">Pendiente</option>
                                <option value="Vencido">Vencido</option>
                                <option value="Cancelado">Cancelado</option>
                              </select>
                            </div>
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => handleRemoveObligation(obl.id)}
                                className="p-2.5 rounded-lg text-[#DC2626] hover:bg-rose-50 border border-transparent hover:border-rose-200 cursor-pointer"
                                title="Eliminar obligación"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* PASO 7: DOCUMENTOS (+ INVENTARIO Y VISITA DE CAMPO) */}
              {step === 7 && (
                <div className="space-y-5">
                  {/* Switcher between Documentación (primary) | Inventario | Visita de Campo */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
                    <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F1F5F9] rounded-xl">
                      {[
                        { id: 'documentos', label: `Documentos del Expediente (${documentsList.length})`, icon: FolderCheck },
                        { id: 'inventario', label: `Inventario (${inventoryList.length})`, icon: Package },
                        { id: 'visita', label: 'Visita de Campo', icon: MapPin }
                      ].map((tab) => {
                        const TabIcon = tab.icon;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setStep7Section(tab.id as any)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                              step7Section === tab.id
                                ? 'bg-white text-[#072146] shadow-2xs'
                                : 'text-[#475569] hover:text-[#072146]'
                            }`}
                          >
                            <TabIcon className="w-3.5 h-3.5 text-[#1D63ED]" />
                            <span>{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {docsVerifiedOrLoaded} Cargados
                      </span>
                      <span className="text-[#CBD5E1]">·</span>
                      <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                        <Clock className="w-3.5 h-3.5" /> {docsPending} Pendientes
                      </span>
                      <span className="text-[#CBD5E1]">·</span>
                      <span className="inline-flex items-center gap-1 text-[#DC2626] font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" /> {docsObserved} Observados
                      </span>
                    </div>
                  </div>

                  {step7Section === 'documentos' && (
                    <div className="space-y-4">
                      {/* Drag & Drop Zone + Quick Requirement Form */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        <div
                          onDragOver={(e) => {
                            e.preventDefault();
                            setIsDraggingOver(true);
                          }}
                          onDragLeave={() => setIsDraggingOver(false)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setIsDraggingOver(false);
                            handleDropNewFiles(e.dataTransfer.files);
                          }}
                          onClick={() => dropInputRef.current?.click()}
                          className={`lg:col-span-7 p-5 rounded-xl border-2 border-dashed flex flex-col sm:flex-row items-center justify-center gap-4 text-center sm:text-left cursor-pointer transition-colors ${
                            isDraggingOver
                              ? 'border-[#1D63ED] bg-[#EFF6FF]'
                              : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#1D63ED] hover:bg-[#EFF6FF]/40'
                          }`}
                        >
                          <input
                            ref={dropInputRef}
                            type="file"
                            multiple
                            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"
                            onChange={(e) => {
                              handleDropNewFiles(e.target.files);
                              e.target.value = '';
                            }}
                            className="hidden"
                          />
                          <div className="w-11 h-11 rounded-xl bg-white border border-[#BFDBFE] text-[#1D63ED] flex items-center justify-center shrink-0 shadow-2xs">
                            <Upload className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-[#072146]">
                              Arrastra y suelta documentos aquí o haz clic para seleccionar archivos
                            </p>
                            <p className="text-[11px] text-[#64748B] mt-0.5">
                              Formatos admitidos: PDF, JPG, PNG, Word o Excel. Se agregarán automáticamente al listado del expediente.
                            </p>
                          </div>
                        </div>

                        <form
                          onSubmit={handleAddDocumentRequirement}
                          className="lg:col-span-5 p-4 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] space-y-2.5"
                        >
                          <span className="text-xs font-bold text-[#072146] block">
                            Agregar nuevo documento al checklist
                          </span>
                          <input
                            type="text"
                            value={newDocName}
                            onChange={(e) => setNewDocName(e.target.value)}
                            placeholder="Nombre del documento (ej. Vigencia de poder)"
                            className={getFieldClass(undefined, false)}
                          />
                          <div className="flex gap-2">
                            <select
                              value={newDocType}
                              onChange={(e) => setNewDocType(e.target.value as any)}
                              className={getFieldClass(undefined, false)}
                            >
                              <option value="DNI">DNI</option>
                              <option value="Sustento de ingresos">Sustento de ingresos</option>
                              <option value="Documentación del negocio">Documentación del negocio</option>
                              <option value="Documentación patrimonial">Documentación patrimonial</option>
                              <option value="Otros documentos">Otros documentos</option>
                            </select>
                            <button
                              type="submit"
                              className="px-3.5 py-2 rounded-lg bg-[#072146] hover:bg-[#0B2A55] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                            >
                              + Agregar
                            </button>
                          </div>
                        </form>
                      </div>

                      {/* Hidden replace input */}
                      <input
                        ref={replaceDocInputRef}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f && replacingDocId) {
                            readFileAndAttach(replacingDocId, f);
                          }
                          setReplacingDocId(null);
                          e.target.value = '';
                        }}
                        className="hidden"
                      />

                      {/* Documents Table */}
                      <div className="border border-[#E2E8F0] rounded-xl overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] text-[11px] font-semibold">
                              <th className="py-2.5 pl-4 pr-2">Nombre del Documento</th>
                              <th className="py-2.5 px-2 whitespace-nowrap">Tipo de Documento</th>
                              <th className="py-2.5 px-2 whitespace-nowrap">Estado</th>
                              <th className="py-2.5 px-2 whitespace-nowrap">Fecha de Carga</th>
                              <th className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">Acciones</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F1F5F9]">
                            {documentsList.map((doc) => {
                              const st = DOC_STATUS_STYLES[doc.status];
                              const StIcon = st.icon;
                              return (
                                <tr key={doc.id} className="hover:bg-[#F8FAFC]/70 transition-colors">
                                  <td className="py-2.5 pl-4 pr-2">
                                    <div className="flex items-center gap-2">
                                      <FileText className="w-4 h-4 text-[#1D63ED] shrink-0" />
                                      <div>
                                        <span className="font-semibold text-[#0F172A] block">{doc.name}</span>
                                        {doc.fileName ? (
                                          <span className="text-[11px] font-mono text-[#1D63ED]">
                                            {doc.fileName} ({doc.fileSize || 'Archivo'})
                                          </span>
                                        ) : (
                                          <span className="text-[11px] text-[#94A3B8]">Sin archivo adjunto</span>
                                        )}
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-2 text-[#475569] whitespace-nowrap">{doc.documentType}</td>
                                  <td className="py-2.5 px-2 whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1.5">
                                      <StIcon className="w-3.5 h-3.5 shrink-0" />
                                      <select
                                        value={doc.status}
                                        disabled={!canModifyDocs}
                                        onChange={(e) =>
                                          setDocumentsList((prev) =>
                                            prev.map((d) =>
                                              d.id === doc.id
                                                ? { ...d, status: e.target.value as DocumentVerificationStatus }
                                                : d
                                            )
                                          )
                                        }
                                        className={`px-2 py-1 rounded-md text-[11px] font-semibold border cursor-pointer outline-none ${st.badge}`}
                                      >
                                        <option value="Pendiente">Pendiente</option>
                                        <option value="Recibido">Cargado / Recibido</option>
                                        <option value="Verificado">Verificado</option>
                                        <option value="Observado">Observado</option>
                                      </select>
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-2 font-mono text-[11px] text-[#475569] whitespace-nowrap">
                                    {doc.uploadedAt || '—'}
                                  </td>
                                  <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => setPreviewDoc(doc)}
                                        className="p-1.5 rounded-lg text-[#475569] hover:text-[#1D63ED] hover:bg-[#EFF6FF] cursor-pointer"
                                        title="Visualizar documento"
                                      >
                                        <Eye className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDownloadDocument(doc)}
                                        className="p-1.5 rounded-lg text-[#475569] hover:text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                                        title="Descargar documento"
                                      >
                                        <Download className="w-4 h-4" />
                                      </button>
                                      {canModifyDocs && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setReplacingDocId(doc.id);
                                            replaceDocInputRef.current?.click();
                                          }}
                                          className="p-1.5 rounded-lg text-[#475569] hover:text-[#1D63ED] hover:bg-[#EFF6FF] cursor-pointer"
                                          title={doc.fileName ? 'Reemplazar archivo' : 'Cargar archivo'}
                                        >
                                          <RefreshCw className="w-4 h-4" />
                                        </button>
                                      )}
                                      {canModifyDocs && (
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveDocumentOrFile(doc)}
                                          className="p-1.5 rounded-lg text-[#475569] hover:text-[#DC2626] hover:bg-rose-50 cursor-pointer"
                                          title={canDeleteBaseDocs ? 'Eliminar documento' : 'Quitar archivo adjunto'}
                                        >
                                          <Trash2 className="w-4 h-4" />
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {step7Section === 'inventario' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-xs font-bold text-[#072146]">
                            Inventario Detallado del Negocio (Costo de Adquisición)
                          </h4>
                          <p className="text-[11px] text-[#64748B]">
                            Valor total calculado:{' '}
                            <strong className="font-mono text-emerald-700">
                              S/ {formatMoney(totalInventoryCalculated)}
                            </strong>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddInventory}
                          className="px-3.5 py-2 rounded-lg bg-[#EFF6FF] hover:bg-[#1D63ED] text-[#1D63ED] hover:text-white border border-[#BFDBFE] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Agregar Producto</span>
                        </button>
                      </div>

                      {inventoryList.length === 0 ? (
                        <div className="py-6 text-center text-xs text-[#64748B] bg-[#F8FAFC] rounded-xl border border-dashed border-[#CBD5E1]">
                          No hay productos registrados todavía. Puedes agregar el detalle de mercadería aquí o gestionarlo luego en el módulo de Inventario.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {inventoryList.map((inv) => (
                            <div
                              key={inv.id}
                              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]"
                            >
                              <div className="sm:col-span-5">
                                <input
                                  type="text"
                                  value={inv.productName}
                                  onChange={(e) => handleInventoryField(inv.id, 'productName', e.target.value)}
                                  placeholder="Nombre del producto"
                                  className={getFieldClass(undefined, false)}
                                />
                              </div>
                              <div className="sm:col-span-2">
                                <input
                                  type="number"
                                  min={0}
                                  value={inv.quantity === 0 ? '' : inv.quantity}
                                  onChange={(e) =>
                                    handleInventoryField(inv.id, 'quantity', Math.max(0, Number(e.target.value)))
                                  }
                                  placeholder="Cant."
                                  className={getFieldClass(undefined, false, true)}
                                />
                              </div>
                              <div className="sm:col-span-2">
                                <input
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  value={inv.unitCost === 0 ? '' : inv.unitCost}
                                  onChange={(e) =>
                                    handleInventoryField(inv.id, 'unitCost', Math.max(0, Number(e.target.value)))
                                  }
                                  placeholder="Costo U."
                                  className={getFieldClass(undefined, false, true)}
                                />
                              </div>
                              <div className="sm:col-span-2 py-2 px-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-right font-mono font-bold text-xs text-emerald-700">
                                S/ {formatMoney(inv.totalCostValue)}
                              </div>
                              <div className="sm:col-span-1 flex justify-end">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveInventory(inv.id)}
                                  className="p-2 text-[#DC2626] hover:bg-rose-50 rounded-lg cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {step7Section === 'visita' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className={labelClass}>Fecha de Visita</label>
                        <input
                          type="date"
                          value={visitVerification.visitDate}
                          onChange={(e) =>
                            setVisitVerification({ ...visitVerification, visitDate: e.target.value })
                          }
                          className={getFieldClass(undefined, false)}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Dirección Visitada</label>
                        <input
                          type="text"
                          value={visitVerification.addressVisited}
                          onChange={(e) =>
                            setVisitVerification({ ...visitVerification, addressVisited: e.target.value })
                          }
                          placeholder="Dirección constatada en campo"
                          className={getFieldClass(undefined, false)}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Persona Entrevistada</label>
                        <input
                          type="text"
                          value={visitVerification.personContacted}
                          onChange={(e) =>
                            setVisitVerification({ ...visitVerification, personContacted: e.target.value })
                          }
                          placeholder="Titular, cónyuge o encargado"
                          className={getFieldClass(undefined, false)}
                        />
                      </div>
                      <div className="md:col-span-3">
                        <label className={labelClass}>Información Contrastada en Visita</label>
                        <textarea
                          rows={2}
                          value={visitVerification.informationVerified}
                          onChange={(e) =>
                            setVisitVerification({ ...visitVerification, informationVerified: e.target.value })
                          }
                          placeholder="Detalle de constatación física de inventario, local y flujo comercial..."
                          className={getFieldClass(undefined, false)}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* PASO 8: CONCLUSIÓN Y RESUMEN FINAL */}
              {step === 8 && (
                <div className="space-y-5">
                  <div className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-start gap-2.5 text-xs text-[#1E3A8A]">
                    <ShieldCheck className="w-4 h-4 text-[#1D63ED] shrink-0 mt-0.5" />
                    <span>
                      <strong>Revisión del Asesor:</strong> Verifica los datos consolidados de los 7 pasos anteriores antes de finalizar el expediente. EVALÚA no aprueba ni rechaza créditos automáticamente.
                    </span>
                  </div>

                  {/* Consolidated Review Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
                    {/* 1. Solicitante */}
                    <div className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] space-y-1.5">
                      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-1.5">
                        <span className="font-bold text-[#072146]">01. Solicitante</span>
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="text-[#1D63ED] font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" /> Editar
                        </button>
                      </div>
                      <p className="font-semibold text-[#0F172A]">
                        {`${firstNames} ${paternalSurname} ${maternalSurname}`.trim() || 'Sin nombre'}
                      </p>
                      <p className="text-[#475569]">
                        {documentType}: <span className="font-mono">{documentNumber || '—'}</span> · {birthDate ? `${age} años` : '—'}
                      </p>
                      <p className="text-[#475569] truncate">
                        Tel: {phone || '—'} · {district || department || 'Sin distrito'}
                      </p>
                    </div>

                    {/* 2. Negocio */}
                    <div className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] space-y-1.5">
                      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-1.5">
                        <span className="font-bold text-[#072146]">02. Negocio</span>
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="text-[#1D63ED] font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" /> Editar
                        </button>
                      </div>
                      <p className="font-semibold text-[#0F172A] truncate">{businessName || 'Sin razón social'}</p>
                      <p className="text-[#475569] truncate">{activityType || sector}</p>
                      <p className="text-[#475569]">
                        Local {businessType} · Antigüedad: {operatingTimeYears}a {operatingTimeMonths}m
                      </p>
                    </div>

                    {/* 3. Crédito */}
                    <div className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] space-y-1.5">
                      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-1.5">
                        <span className="font-bold text-[#072146]">03. Solicitud de Crédito</span>
                        <button
                          type="button"
                          onClick={() => setStep(3)}
                          className="text-[#1D63ED] font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" /> Editar
                        </button>
                      </div>
                      <p className="font-bold text-[#1D63ED] font-mono tabular-nums">
                        S/ {formatMoney(requestedAmount)} · {termMonths} meses ({paymentFrequency})
                      </p>
                      <p className="text-[#475569]">
                        Cuota estimada: <strong className="font-mono">S/ {formatMoney(proposedInstallment)}</strong>
                      </p>
                      <p className="text-[#475569] truncate">{destination}: {destinationDescription || '—'}</p>
                    </div>

                    {/* 4. Ingresos y Gastos */}
                    <div className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] space-y-1.5">
                      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-1.5">
                        <span className="font-bold text-[#072146]">04. Ingresos y Gastos</span>
                        <button
                          type="button"
                          onClick={() => setStep(4)}
                          className="text-[#1D63ED] font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" /> Editar
                        </button>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#475569]">Ingresos totales:</span>
                        <strong className="font-mono text-emerald-700">S/ {formatMoney(incomeTotals.totalMonthlyIncome)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#475569]">Costos + Gastos:</span>
                        <strong className="font-mono text-[#DC2626]">S/ {formatMoney(totalMonthlyOutflows)}</strong>
                      </div>
                    </div>

                    {/* 5. Estados Financieros */}
                    <div className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] space-y-1.5">
                      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-1.5">
                        <span className="font-bold text-[#072146]">05. Estados Financieros</span>
                        <button
                          type="button"
                          onClick={() => setStep(5)}
                          className="text-[#1D63ED] font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" /> Editar
                        </button>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#475569]">Activos / Pasivos:</span>
                        <strong className="font-mono text-[#072146]">
                          {formatMoney(balanceSheet.totalAssets)} / {formatMoney(balanceSheet.totalLiabilities)}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#475569]">Patrimonio neto:</span>
                        <strong className="font-mono text-[#1D63ED]">S/ {formatMoney(balanceSheet.equity)}</strong>
                      </div>
                    </div>

                    {/* 6 & 7. Capacidad y Documentos */}
                    <div className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] space-y-1.5">
                      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-1.5">
                        <span className="font-bold text-[#072146]">06-07. Capacidad y Docs</span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setStep(6)}
                            className="text-[#1D63ED] font-semibold hover:underline cursor-pointer"
                          >
                            Capacidad
                          </button>
                          <button
                            type="button"
                            onClick={() => setStep(7)}
                            className="text-[#1D63ED] font-semibold hover:underline cursor-pointer"
                          >
                            Docs
                          </button>
                        </div>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#475569]">Saldo post-cuota:</span>
                        <strong
                          className={`font-mono ${
                            paymentCapacity.remainingSurplusAfterProposedInstallment >= 0
                              ? 'text-emerald-700'
                              : 'text-[#DC2626]'
                          }`}
                        >
                          S/ {formatMoney(paymentCapacity.remainingSurplusAfterProposedInstallment)}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#475569]">Documentación:</span>
                        <strong className="text-[#072146]">
                          {docsVerifiedOrLoaded} cargados · {docsPending} pend.
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Observaciones del Asesor */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E2E8F0]">
                    <div>
                      <label className={labelClass}>Experiencia en la Actividad y Estabilidad</label>
                      <textarea
                        rows={2}
                        value={qualitative.activityExperience}
                        onChange={(e) =>
                          setQualitative({ ...qualitative, activityExperience: e.target.value })
                        }
                        placeholder="Trayectoria del solicitante y permanencia del negocio..."
                        className={getFieldClass(undefined, false)}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Comentarios Técnicos del Asesor</label>
                      <textarea
                        rows={2}
                        value={qualitative.analystComments}
                        onChange={(e) =>
                          setQualitative({ ...qualitative, analystComments: e.target.value })
                        }
                        placeholder="Observaciones sobre ingresos, inventario o garantías..."
                        className={getFieldClass(undefined, false)}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className={labelClass}>
                        <span className="text-[#DC2626]">*</span> Conclusión Técnica del Analista / Asesor
                      </label>
                      <textarea
                        rows={3}
                        value={qualitative.analystConclusion}
                        onChange={(e) => {
                          setQualitative({ ...qualitative, analystConclusion: e.target.value });
                          if (fieldErrors.analystConclusion)
                            setFieldErrors((p) => ({ ...p, analystConclusion: '' }));
                        }}
                        placeholder="Redacta la síntesis final de la evaluación realizada para comité o seguimiento..."
                        className={getFieldClass('analystConclusion', false)}
                      />
                      {renderFieldError('analystConclusion')}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* BARRA DE ACCIONES INFERIOR */}
        <div className="px-5 py-3.5 bg-white border-t border-[#DCE5F0] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => {
              setError(null);
              setFieldErrors({});
              setStep((s) => Math.max(1, s - 1));
            }}
            className={`px-4 py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              step === 1
                ? 'border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8] cursor-not-allowed'
                : 'border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#072146] cursor-pointer'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Anterior</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={attemptClose}
              className="px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancelar</span>
            </button>

            {step < 8 ? (
              <button
                type="button"
                onClick={handleSaveAndNext}
                className="px-5 py-2.5 rounded-xl bg-[#1D63ED] hover:bg-[#1552CC] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
              >
                <span>Guardar y continuar</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleSaveAndFinish}
                className="px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isSubmitting ? 'Registrando...' : 'Finalizar expediente'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* MODAL INTERNO: VISTA PREVIA DE DOCUMENTO */}
      {previewDoc && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#072146]/60 p-4">
          <div className="w-full max-w-2xl bg-white rounded-2xl border border-[#DCE5F0] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8FAFC]">
              <div>
                <h4 className="text-sm font-bold text-[#072146]">{previewDoc.name}</h4>
                <p className="text-[11px] text-[#64748B]">
                  {previewDoc.documentType} · {previewDoc.fileName || 'Sin archivo cargado'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#072146] hover:bg-[#E2E8F0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1 flex items-center justify-center bg-[#F4F7FA]">
              {docPreviewUrls[previewDoc.id] ? (
                docPreviewUrls[previewDoc.id].mime.startsWith('image/') ? (
                  <img
                    src={docPreviewUrls[previewDoc.id].url}
                    alt={previewDoc.name}
                    className="max-h-[58vh] rounded-lg border border-[#E2E8F0] object-contain bg-white"
                  />
                ) : docPreviewUrls[previewDoc.id].mime === 'application/pdf' ? (
                  <iframe
                    src={docPreviewUrls[previewDoc.id].url}
                    title={previewDoc.name}
                    className="w-full h-[58vh] rounded-lg border border-[#E2E8F0] bg-white"
                  />
                ) : (
                  <div className="p-6 text-center bg-white rounded-xl border border-[#E2E8F0] space-y-2 text-xs">
                    <FileText className="w-10 h-10 text-[#1D63ED] mx-auto" />
                    <p className="font-bold text-[#072146]">{previewDoc.fileName}</p>
                    <p className="text-[#64748B]">Tamaño: {previewDoc.fileSize} · Cargado el {previewDoc.uploadedAt}</p>
                  </div>
                )
              ) : (
                <div className="p-6 text-center bg-white rounded-xl border border-[#E2E8F0] space-y-2 text-xs max-w-md">
                  <FileText className="w-10 h-10 text-[#64748B] mx-auto" />
                  <p className="font-bold text-[#072146]">
                    {previewDoc.fileName ? previewDoc.fileName : 'Documento pendiente de carga'}
                  </p>
                  <p className="text-[#64748B]">
                    {previewDoc.fileName
                      ? `Estado: ${previewDoc.status} · Fecha: ${previewDoc.uploadedAt || '—'}`
                      : 'Utiliza la opción «Reemplazar / Cargar archivo» o arrastra un documento para adjuntarlo.'}
                  </p>
                </div>
              )}
            </div>
            <div className="px-5 py-3 border-t border-[#E2E8F0] flex justify-end gap-2 bg-white">
              <button
                type="button"
                onClick={() => handleDownloadDocument(previewDoc)}
                className="px-4 py-2 rounded-lg bg-[#1D63ED] hover:bg-[#1552CC] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-[#334155] text-xs font-semibold hover:bg-[#F8FAFC] cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
