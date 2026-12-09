/**
 * Copyright © 2026 Петрика Јанеку (Petrika Janeku). Сите права се задржани согласно Законските акти.
 * Забранета е неовластена дистрибуција, продажба или наплата на програмот.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Check, Download, Printer, RotateCcw, Save } from 'lucide-react';
import { ComboboxInput } from './components/ComboboxInput.tsx';
import { CompanySettingsView } from './components/CompanySettingsView.tsx';
import { CompanySetupScreen } from './components/CompanySetupScreen.tsx';
import { CopyrightFooter } from './components/CopyrightNotice.tsx';
import { DirectoriesView } from './components/DirectoriesView.tsx';
import { MultiDestinationInput } from './components/MultiDestinationInput.tsx';
import { OrdersArchiveView } from './components/OrdersArchiveView.tsx';
import { TravelOrderDocument, type PrintableOrderData } from './components/TravelOrderDocument.tsx';
import type { BootstrapData, CompanySettings, OrderDraft, TravelOrder } from './types.ts';
import { exportElementToA4Pdf, getTodayIsoDate } from './utils/pdf.ts';

type ActiveView = 'builder' | 'archive' | 'directories' | 'company';

function createEmptyDraft(): OrderDraft {
  return {
    salesperson_name: '',
    destinations: [],
    pending_destination: '',
    travel_date: getTodayIsoDate(),
    purpose: '',
    mileage_km: '',
    vehicle_plate: '',
  };
}

export default function App() {
  const [data, setData] = useState<BootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeView, setActiveView] = useState<ActiveView>('builder');

  const [draft, setDraft] = useState<OrderDraft>(createEmptyDraft);
  const [savedOrder, setSavedOrder] = useState<TravelOrder | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [printTarget, setPrintTarget] = useState<PrintableOrderData | null>(null);

  const liveDocumentRef = useRef<HTMLDivElement>(null);

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      if (!res.ok) throw new Error('Failed to load');
      const json: BootstrapData = await res.json();
      setData(json);
      setLoadError('');
    } catch {
      setLoadError('Не може да се вчитаат податоците од серверот.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBootstrap();
  }, [fetchBootstrap]);

  const salespersonOptions = useMemo(
    () =>
      (data?.salespeople ?? []).map((sp) => ({
        value: sp.full_name,
        secondary: sp.order_count > 0 ? `${sp.order_count} нал.` : undefined,
      })),
    [data?.salespeople]
  );

  const vehicleOptions = useMemo(
    () =>
      (data?.vehicles ?? []).map((vh) => ({
        value: vh.plate_number,
        secondary: vh.model || (vh.order_count > 0 ? `${vh.order_count} нал.` : undefined),
      })),
    [data?.vehicles]
  );

  const destinationOptions = useMemo(
    () =>
      (data?.destinations ?? []).map((dest) => ({
        value: dest.name,
        secondary: dest.order_count > 0 ? `${dest.order_count} нал.` : undefined,
      })),
    [data?.destinations]
  );

  const effectiveDestinations = useMemo(() => {
    const list = [...draft.destinations];
    const pending = draft.pending_destination.trim();
    if (pending && !list.some((d) => d.toLowerCase() === pending.toLowerCase())) {
      list.push(pending);
    }
    return list;
  }, [draft.destinations, draft.pending_destination]);

  const activeDocumentData: PrintableOrderData = useMemo(() => {
    if (savedOrder) {
      return savedOrder;
    }
    return {
      order_number: data?.nextOrderNumber || `ПН-${new Date().getFullYear()}-0001`,
      company_name: data?.settings.company_name || '',
      company_address: data?.settings.company_address || '',
      company_city: data?.settings.company_city || '',
      tax_id: data?.settings.tax_id || '',
      responsible_person: data?.settings.responsible_person || '',
      salesperson_name: draft.salesperson_name,
      vehicle_plate: draft.vehicle_plate,
      destination_name: effectiveDestinations.join(' → '),
      travel_date: draft.travel_date,
      purpose: draft.purpose,
      mileage_km: draft.mileage_km,
    };
  }, [savedOrder, data, draft, effectiveDestinations]);

  function updateDraftField<K extends keyof OrderDraft>(field: K, value: OrderDraft[K]) {
    if (savedOrder) {
      setSavedOrder(null);
    }
    setDraft((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSaveOrder(e: FormEvent) {
    e.preventDefault();
    setFormError('');

    if (
      !draft.salesperson_name.trim() ||
      effectiveDestinations.length === 0 ||
      !draft.travel_date.trim() ||
      !draft.purpose.trim() ||
      !draft.vehicle_plate.trim()
    ) {
      setFormError('Ве молиме пополнете ги сите задолжителни полиња (вклучувајќи барем едно место на патување).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          salesperson_name: draft.salesperson_name.trim(),
          destinations: effectiveDestinations,
          travel_date: draft.travel_date,
          purpose: draft.purpose.trim(),
          mileage_km: draft.mileage_km.trim() === '' ? null : Number(draft.mileage_km),
          vehicle_plate: draft.vehicle_plate.trim().toUpperCase(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || 'Грешка при зачувување на налогот.');
        return;
      }
      setData(json.bootstrap);
      setSavedOrder(json.order);
      setDraft((prev) => ({
        ...prev,
        destinations: effectiveDestinations,
        pending_destination: '',
      }));
    } catch {
      setFormError('Не може да се воспостави врска со серверот.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetDraft() {
    setSavedOrder(null);
    setFormError('');
    setDraft(createEmptyDraft());
  }

  async function handleDownloadActivePdf() {
    if (!liveDocumentRef.current) return;
    setDownloadingPdf(true);
    try {
      await exportElementToA4Pdf(
        liveDocumentRef.current,
        `Paten_Nalog_${activeDocumentData.order_number}`
      );
    } finally {
      setDownloadingPdf(false);
    }
  }

  function triggerPrint(doc: PrintableOrderData) {
    setPrintTarget(doc);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
  }

  async function handleDeleteOrder(orderId: number) {
    const res = await fetch(`/api/orders/${orderId}`, { method: 'DELETE' });
    if (res.ok) {
      const json = await res.json();
      setData(json.bootstrap);
      if (savedOrder?.id === orderId) {
        setSavedOrder(null);
      }
    }
  }

  function handleDuplicateOrder(order: TravelOrder) {
    setSavedOrder(null);
    setFormError('');
    setDraft({
      salesperson_name: order.salesperson_name,
      destinations: order.destinations && order.destinations.length > 0
        ? order.destinations
        : [order.destination_name].filter(Boolean),
      pending_destination: '',
      travel_date: getTodayIsoDate(),
      purpose: order.purpose,
      mileage_km: order.mileage_km !== null ? String(order.mileage_km) : '',
      vehicle_plate: order.vehicle_plate,
    });
    setActiveView('builder');
  }

  function handleUseDirectoryItem(patch: {
    salesperson_name?: string;
    vehicle_plate?: string;
    destination_name?: string;
  }) {
    setSavedOrder(null);
    setFormError('');
    setDraft((prev) => {
      const nextDestinations = [...prev.destinations];
      if (
        patch.destination_name &&
        !nextDestinations.some((d) => d.toLowerCase() === patch.destination_name!.toLowerCase())
      ) {
        nextDestinations.push(patch.destination_name);
      }
      return {
        ...prev,
        salesperson_name: patch.salesperson_name ?? prev.salesperson_name,
        vehicle_plate: patch.vehicle_plate ?? prev.vehicle_plate,
        destinations: nextDestinations,
      };
    });
    setActiveView('builder');
  }

  function handleSettingsUpdated(updated: CompanySettings) {
    setData((prev) => (prev ? { ...prev, settings: updated } : prev));
  }

  async function handlePersistDestination(city: string) {
    try {
      const res = await fetch('/api/destinations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: city }),
      });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.destinations)) {
          setData((prev) => (prev ? { ...prev, destinations: json.destinations } : prev));
        }
      }
    } catch {
      // Fallback: city will also be saved when submitting the travel order
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-6">
        <div className="text-sm text-slate-500">Се вчитува апликацијата...</div>
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-md text-center space-y-4">
          <p className="text-sm text-red-700">{loadError || 'Грешка при вчитување.'}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              fetchBootstrap();
            }}
            className="h-10 px-4 rounded-lg bg-[#1E3A5F] text-white text-sm font-semibold cursor-pointer"
          >
            Обиди се повторно
          </button>
        </div>
      </div>
    );
  }

  if (!data.settings.company_name.trim()) {
    return <CompanySetupScreen onSaved={handleSettingsUpdated} />;
  }

  return (
    <>
      {/* Dedicated Print Root — renders only when printing */}
      <div className="hidden print-only-root">
        <TravelOrderDocument data={printTarget ?? activeDocumentData} />
      </div>

      {/* Main Application Chrome — hidden on print */}
      <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex flex-col no-print">
        {/* Top Bar Contract: 3 zones separated by gap-8 */}
        <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
          <div className="max-w-[1520px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Single-line brand wordmark */}
            <button
              type="button"
              onClick={() => setActiveView('builder')}
              className="text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Патни Налози
            </button>

            {/* Zone 2: Concise single-line navigation links */}
            <nav className="flex items-center gap-6 overflow-x-auto text-sm font-medium">
              <button
                type="button"
                onClick={() => setActiveView('builder')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'builder'
                    ? 'border-[#1E3A5F] text-slate-950 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-950'
                }`}
              >
                Нов налог
              </button>
              <button
                type="button"
                onClick={() => setActiveView('archive')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'archive'
                    ? 'border-[#1E3A5F] text-slate-950 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-950'
                }`}
              >
                Архива ({data.orders.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveView('directories')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'directories'
                    ? 'border-[#1E3A5F] text-slate-950 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-950'
                }`}
              >
                Регистри
              </button>
              <button
                type="button"
                onClick={() => setActiveView('company')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'company'
                    ? 'border-[#1E3A5F] text-slate-950 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-950'
                }`}
              >
                Фирма
              </button>
            </nav>

            {/* Zone 3: 1 primary action */}
            <div className="hidden sm:flex items-center shrink-0">
              {activeView === 'builder' ? (
                <button
                  type="button"
                  onClick={() => triggerPrint(activeDocumentData)}
                  className="h-9 px-4 rounded-lg bg-[#1E3A5F] hover:bg-[#162C49] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Штампај</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveView('builder')}
                  className="h-9 px-4 rounded-lg bg-[#1E3A5F] hover:bg-[#162C49] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Нов налог</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1520px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {activeView === 'builder' && (
            <div className="flex flex-col lg:flex-row items-start gap-8">
              {/* Left Column: Travel Order Form */}
              <section className="w-full lg:w-[540px] xl:w-[600px] shrink-0 bg-white border border-slate-200 rounded-xl p-6 sm:p-7">
                <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-200">
                  <div>
                    <h1 className="text-lg font-bold text-slate-900 tracking-tight">
                      Податоци за патен налог
                    </h1>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                      <span className="truncate max-w-[340px]">{data.settings.company_name}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-700">
                        {activeDocumentData.order_number}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetDraft}
                    title="Исчисти форма за нов налог"
                    className="h-8 px-2.5 rounded-md border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Нов</span>
                  </button>
                </div>

                <form onSubmit={handleSaveOrder} className="mt-5 space-y-4">
                  <ComboboxInput
                    label="Име и презиме на комерцијалист"
                    required
                    value={draft.salesperson_name}
                    onChange={(val) => updateDraftField('salesperson_name', val)}
                    options={salespersonOptions}
                    placeholder="На пр. Марко Петровски"
                    hint={salespersonOptions.length > 0 ? `${salespersonOptions.length} зачувани` : undefined}
                  />

                  <MultiDestinationInput
                    destinations={draft.destinations}
                    pendingValue={draft.pending_destination}
                    onPendingChange={(val) => updateDraftField('pending_destination', val)}
                    onChangeDestinations={(next) => updateDraftField('destinations', next)}
                    onPersistDestination={handlePersistDestination}
                    options={destinationOptions}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="order-date" className="block text-sm font-medium text-slate-800 mb-1.5">
                        Датум <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="order-date"
                        type="date"
                        required
                        value={draft.travel_date}
                        onChange={(e) => updateDraftField('travel_date', e.target.value)}
                        className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 tabular-nums focus:outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
                      />
                    </div>

                    <ComboboxInput
                      label="Регистерски број"
                      required
                      uppercase
                      value={draft.vehicle_plate}
                      onChange={(val) => updateDraftField('vehicle_plate', val)}
                      options={vehicleOptions}
                      placeholder="SK-4821-AB"
                      hint={vehicleOptions.length > 0 ? `${vehicleOptions.length} зачувани` : undefined}
                    />
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                      <label htmlFor="order-mileage" className="block text-sm font-medium text-slate-800">
                        Километража
                      </label>
                      <span className="text-xs text-slate-500">Опционално (во км)</span>
                    </div>
                    <input
                      id="order-mileage"
                      type="number"
                      min={0}
                      max={1000000}
                      step={1}
                      value={draft.mileage_km}
                      onChange={(e) => updateDraftField('mileage_km', e.target.value)}
                      placeholder="Оставете празно или внесете км"
                      className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-mono tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="order-purpose" className="block text-sm font-medium text-slate-800 mb-1.5">
                      Цел на патувањето <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      id="order-purpose"
                      required
                      rows={3}
                      value={draft.purpose}
                      onChange={(e) => updateDraftField('purpose', e.target.value)}
                      placeholder="На пр. Посета на клиенти, презентација на производи и склучување на договори."
                      className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15 resize-y"
                    />
                  </div>

                  {formError && (
                    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                      {formError}
                    </div>
                  )}

                  {savedOrder && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 font-medium">
                        <Check className="w-4 h-4 shrink-0" />
                        <span>Зачуван налог {savedOrder.order_number}</span>
                      </span>
                      <button
                        type="button"
                        onClick={handleResetDraft}
                        className="text-xs font-semibold text-emerald-900 hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Креирај следен
                      </button>
                    </div>
                  )}

                  <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 h-11 px-4 rounded-lg bg-[#1E3A5F] hover:bg-[#162C49] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Save className="w-4 h-4" />
                      <span>{submitting ? 'Се зачувува...' : 'Зачувај патен налог'}</span>
                    </button>
                  </div>
                </form>
              </section>

              {/* Right Column: Live A4 Print/PDF Preview */}
              <section className="flex-1 min-w-0 w-full space-y-4">
                <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <span className="font-semibold text-slate-900">
                      {savedOrder ? 'Зачуван документ' : 'Преглед за печатење (А4)'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-xs text-slate-700">
                      {activeDocumentData.order_number}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={downloadingPdf}
                      onClick={handleDownloadActivePdf}
                      className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{downloadingPdf ? 'Се генерира PDF...' : 'Преземи PDF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerPrint(activeDocumentData)}
                      className="h-9 px-3.5 rounded-lg bg-[#1E3A5F] hover:bg-[#162C49] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Штампај</span>
                    </button>
                  </div>
                </div>

                <TravelOrderDocument ref={liveDocumentRef} data={activeDocumentData} />
              </section>
            </div>
          )}

          {activeView === 'archive' && (
            <OrdersArchiveView
              orders={data.orders}
              onCreateNew={() => setActiveView('builder')}
              onDuplicateOrder={handleDuplicateOrder}
              onDeleteOrder={handleDeleteOrder}
              onPrintOrder={(order) => triggerPrint(order)}
            />
          )}

          {activeView === 'directories' && (
            <DirectoriesView
              salespeople={data.salespeople}
              vehicles={data.vehicles}
              destinations={data.destinations}
              onRefresh={fetchBootstrap}
              onUseInNewOrder={handleUseDirectoryItem}
            />
          )}

          {activeView === 'company' && (
            <CompanySettingsView
              settings={data.settings}
              onUpdated={handleSettingsUpdated}
            />
          )}
        </main>

        <CopyrightFooter />
      </div>
    </>
  );
}
