"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  CalendarCheck,
  Users,
  CreditCard,
  Receipt,
  CircleParking,
  Wrench,
  X,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Zap,
  Activity,
} from "lucide-react";
import { createAdminBookingAction } from "@/app/actions/bookings";
import { createCustomerAction } from "@/app/actions/customers";
import { recordPaymentAction } from "@/app/actions/payments";
import { createInvoiceAction } from "@/app/actions/invoices";
import { createParkingRecordAction } from "@/app/actions/parking";
import { createMaintenanceAction } from "@/app/actions/maintenance";
import { formatCurrency } from "@/lib/utils";

export interface QuickActionCar {
  id: string;
  make: string;
  model: string;
  year: number;
  registrationNumber: string;
  dailyRate: number;
}

export interface QuickActionCustomer {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  drivingLicenceDetails: string | null;
}

export interface QuickActionBooking {
  id: string;
  bookingReference: string;
  customerName: string;
  customerPhone: string;
  carLabel: string;
  vehiclePlate: string;
  totalAmount: number;
  amountPaid: number;
}

export interface QuickActionParking {
  id: string;
  vehiclePlate: string;
  ownerName: string;
  vehicleModel: string;
  monthlyFee: number;
}

interface QuickActionsBarProps {
  cars: QuickActionCar[];
  customers: QuickActionCustomer[];
  bookings: QuickActionBooking[];
  parkingRecords: QuickActionParking[];
}

type ModalType =
  | null
  | "BOOKING"
  | "CUSTOMER"
  | "PAYMENT"
  | "INVOICE"
  | "PARKING"
  | "MAINTENANCE";

export function QuickActionsBar({
  cars,
  customers,
  bookings,
  parkingRecords,
}: QuickActionsBarProps) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [activeModal, setActiveModal] = useState<ModalType>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const openModal = (type: ModalType) => {
    setErrorMsg(null);
    setMobileMenuOpen(false);
    setActiveModal(type);
  };

  // ---------------- BOOKING STATE ----------------
  const [bkCarId, setBkCarId] = useState(cars[0]?.id || "");
  const [bkCustomerName, setBkCustomerName] = useState("");
  const [bkPhone, setBkPhone] = useState("");
  const [bkEmail, setBkEmail] = useState("");
  const [bkCnic, setBkCnic] = useState("");
  const [bkPickupLoc, setBkPickupLoc] = useState("Ramtalai Chowk, Gujrat Hub");
  const [bkReturnLoc, setBkReturnLoc] = useState("Ramtalai Chowk, Gujrat Hub");
  const [bkPickupDt, setBkPickupDt] = useState(() => new Date().toISOString().slice(0, 16));
  const [bkReturnDt, setBkReturnDt] = useState(() =>
    new Date(Date.now() + 86400000).toISOString().slice(0, 16)
  );
  const [bkNotes, setBkNotes] = useState("");

  const handleBookingCustomerPick = (cId: string) => {
    const c = customers.find((x) => x.id === cId);
    if (!c) return;
    setBkCustomerName(c.fullName);
    setBkPhone(c.phone);
    setBkEmail(c.email);
    setBkCnic(c.drivingLicenceDetails || "");
  };

  const submitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);
    const res = await createAdminBookingAction({
      carId: bkCarId,
      pickupDateTime: bkPickupDt,
      returnDateTime: bkReturnDt,
      pickupLocation: bkPickupLoc,
      returnLocation: bkReturnLoc,
      fullName: bkCustomerName,
      phone: bkPhone,
      email: bkEmail,
      nationalIdOrPassport: bkCnic,
      customerNotes: bkNotes,
    });
    setIsSubmitting(false);
    if (!res.success) {
      setErrorMsg(res.error || "Failed to create booking");
      return;
    }
    setActiveModal(null);
    showToast(`Booking ${res.bookingReference} created!`);
    router.refresh();
  };

  // ---------------- CUSTOMER STATE ----------------
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custEmail, setCustEmail] = useState("");
  const [custAddress, setCustAddress] = useState("");
  const [custCnic, setCustCnic] = useState("");
  const [custNotes, setCustNotes] = useState("");

  const submitCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);
    const res = await createCustomerAction({
      fullName: custName,
      phone: custPhone,
      email: custEmail.trim(),
      address: custAddress,
      drivingLicenceDetails: custCnic,
      internalNotes: custNotes,
    });
    setIsSubmitting(false);
    if (!res.success) {
      setErrorMsg(res.error || "Failed to add customer");
      return;
    }
    setCustName("");
    setCustPhone("");
    setCustEmail("");
    setCustAddress("");
    setCustCnic("");
    setCustNotes("");
    setActiveModal(null);
    showToast(`Customer "${custName}" added to CRM!`);
    router.refresh();
  };

  // ---------------- PAYMENT STATE ----------------
  const [payDirection, setPayDirection] = useState<"INFLOW" | "OUTFLOW">("INFLOW");
  const [payType, setPayType] = useState<any>("RENTAL");
  const [payBookingId, setPayBookingId] = useState("");
  const [payParkingId, setPayParkingId] = useState("");
  const [payAmount, setPayAmount] = useState<string>("10000");
  const [payMethod, setPayMethod] = useState<"CASH" | "BANK_TRANSFER" | "POS" | "CHEQUE">("CASH");
  const [payCustomer, setPayCustomer] = useState("");
  const [payPlate, setPayPlate] = useState("");
  const [payNotes, setPayNotes] = useState("");

  const submitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);
    const res = await recordPaymentAction({
      bookingId: payBookingId || undefined,
      parkingRecordId: payParkingId || undefined,
      direction: payDirection,
      category: payType,
      paymentType: payType,
      amount: Number(payAmount),
      paymentMethod: payMethod,
      customerName: payCustomer || undefined,
      vehiclePlate: payPlate || undefined,
      notes: payNotes || undefined,
    });
    setIsSubmitting(false);
    if (!res.success) {
      setErrorMsg(res.error || "Failed to record payment");
      return;
    }
    setActiveModal(null);
    showToast(`Payment of PKR ${Number(payAmount).toLocaleString()} recorded!`);
    router.refresh();
  };

  // ---------------- INVOICE STATE ----------------
  const [invCustomerName, setInvCustomerName] = useState("");
  const [invPhone, setInvPhone] = useState("");
  const [invCnic, setInvCnic] = useState("");
  const [invCarId, setInvCarId] = useState(cars[0]?.id || "");
  const [invMakeModel, setInvMakeModel] = useState(
    cars[0] ? `${cars[0].make} ${cars[0].model}` : ""
  );
  const [invYearPlate, setInvYearPlate] = useState(
    cars[0] ? `${cars[0].year} / ${cars[0].registrationNumber}` : ""
  );
  const [invStart, setInvStart] = useState(() => new Date().toISOString().slice(0, 16));
  const [invEnd, setInvEnd] = useState(() =>
    new Date(Date.now() + 86400000).toISOString().slice(0, 16)
  );
  const [invRate, setInvRate] = useState<string>(String(cars[0]?.dailyRate || 15000));
  const [invDays, setInvDays] = useState<string>("1");
  const [invAdvance, setInvAdvance] = useState<string>("5000");

  const handleInvCarSelect = (carId: string) => {
    setInvCarId(carId);
    const car = cars.find((c) => c.id === carId);
    if (car) {
      setInvMakeModel(`${car.make} ${car.model}`);
      setInvYearPlate(`${car.year} / ${car.registrationNumber}`);
      setInvRate(String(car.dailyRate));
    }
  };

  const submitInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);
    const res = await createInvoiceAction({
      carId: invCarId || undefined,
      customerName: invCustomerName,
      customerPhone: invPhone,
      customerCnic: invCnic,
      vehicleMakeModel: invMakeModel,
      modelYearNumber: invYearPlate,
      rentalStartDate: invStart,
      rentalEndDate: invEnd,
      rentPerDay: Number(invRate) || 0,
      numberOfDays: Number(invDays) || 1,
      advancePaid: Number(invAdvance) || 0,
    });
    setIsSubmitting(false);
    if (!res.success) {
      setErrorMsg(res.error || "Failed to generate invoice");
      return;
    }
    setActiveModal(null);
    showToast(`Proforma Invoice ${res.invoice?.invoiceNumber} created!`);
    router.refresh();
  };

  // ---------------- PARKING STATE ----------------
  const [pkPlate, setPkPlate] = useState("");
  const [pkModel, setPkModel] = useState("");
  const [pkOwner, setPkOwner] = useState("");
  const [pkPhone, setPkPhone] = useState("");
  const [pkSlot, setPkSlot] = useState("");
  const [pkFee, setPkFee] = useState("5000");
  const [pkCollectInit, setPkCollectInit] = useState(true);

  const submitParking = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);
    const res = await createParkingRecordAction({
      vehiclePlate: pkPlate,
      vehicleModel: pkModel,
      ownerName: pkOwner,
      ownerPhone: pkPhone,
      slotNumber: pkSlot,
      monthlyFee: Number(pkFee),
      initialPaymentReceived: pkCollectInit,
      paymentMethod: "CASH",
    });
    setIsSubmitting(false);
    if (!res.success) {
      setErrorMsg(res.error || "Failed to register parking");
      return;
    }
    setActiveModal(null);
    showToast(`Parking registered for ${pkPlate.toUpperCase()}!`);
    router.refresh();
  };

  // ---------------- MAINTENANCE STATE ----------------
  const [mtCarId, setMtCarId] = useState(cars[0]?.id || "");
  const [mtDesc, setMtDesc] = useState("");
  const [mtStart, setMtStart] = useState(() => new Date().toISOString().slice(0, 16));
  const [mtCost, setMtCost] = useState("5000");
  const [mtStatus, setMtStatus] = useState<"SCHEDULED" | "IN_PROGRESS" | "COMPLETED">("IN_PROGRESS");

  const submitMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);
    const res = await createMaintenanceAction({
      carId: mtCarId,
      startDateTime: mtStart,
      description: mtDesc,
      cost: mtCost ? Number(mtCost) : undefined,
      status: mtStatus,
    });
    setIsSubmitting(false);
    if (!res.success) {
      setErrorMsg(res.error || "Failed to schedule maintenance");
      return;
    }
    setActiveModal(null);
    showToast("Service / Maintenance scheduled!");
    router.refresh();
  };

  const shortcuts = [
    {
      id: "BOOKING" as const,
      label: "Booking",
      icon: CalendarCheck,
      color: "bg-brand-600 hover:bg-brand-700 text-white border-brand-600",
    },
    {
      id: "CUSTOMER" as const,
      label: "Customer",
      icon: Users,
      color: "bg-white hover:bg-slate-50 text-slate-700 border-slate-200",
    },
    {
      id: "PAYMENT" as const,
      label: "Payment",
      icon: CreditCard,
      color: "bg-white hover:bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      id: "INVOICE" as const,
      label: "Invoice",
      icon: Receipt,
      color: "bg-white hover:bg-blue-50 text-blue-700 border-blue-200",
    },
    {
      id: "PARKING" as const,
      label: "Parking",
      icon: CircleParking,
      color: "bg-white hover:bg-purple-50 text-purple-700 border-purple-200",
    },
    {
      id: "MAINTENANCE" as const,
      label: "Service",
      icon: Wrench,
      color: "bg-white hover:bg-amber-50 text-amber-700 border-amber-200",
    },
  ];

  const secondaryShortcuts = shortcuts.filter((s) => s.id !== "BOOKING");

  return (
    <>
      <div className="flex items-center gap-2">
        {/* Primary Quick Booking Button */}
        <button
          type="button"
          onClick={() => openModal("BOOKING")}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm transition whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <CalendarCheck className="w-3.5 h-3.5 hidden sm:block" />
          <span>Booking</span>
        </button>

        {/* Quick Actions Dropdown (Remaining Actions in Popup) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-sm transition whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden sm:inline">Quick Actions</span>
            <span className="sm:hidden">Actions</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {mobileMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setMobileMenuOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl border border-slate-200 shadow-xl py-2 z-50">
                <div className="px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-100 mb-1">
                  Quick Actions
                </div>
                {secondaryShortcuts.map((s) => {
                  const Icon = s.icon;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => openModal(s.id)}
                      className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 transition"
                    >
                      <span className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-brand-600 shrink-0">
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span>+ New {s.label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Square Activity Log Button */}
        <Link
          href="/admin/activity"
          title="Activity Log"
          aria-label="Activity Log"
          className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-brand-200 text-slate-600 hover:text-brand-700 flex items-center justify-center shadow-sm transition shrink-0"
        >
          <Activity className="w-4 h-4" />
        </Link>
      </div>

      {mounted &&
        createPortal(
          <>
            {/* Success Toast */}
            {toastMsg && (
              <div className="fixed bottom-5 right-5 z-[70] bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-2.5 text-xs font-bold animate-in fade-in slide-in-from-bottom-4">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{toastMsg}</span>
              </div>
            )}

      {/* ===================================================================== */}
      {/* QUICK MODAL: NEW BOOKING                                              */}
      {/* ===================================================================== */}
      {activeModal === "BOOKING" && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="shrink-0 px-6 py-4 flex items-center justify-between border-b border-slate-100">
              <div className="flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-brand-600" />
                <h3 className="text-base font-black text-slate-900">Quick New Booking</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
              {errorMsg && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
              <form onSubmit={submitBooking} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Select Vehicle *</label>
                  <select
                    required
                    value={bkCarId}
                    onChange={(e) => setBkCarId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2.5 bg-white font-semibold"
                  >
                    {cars.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.make} {c.model} ({c.registrationNumber}) — {formatCurrency(c.dailyRate)}/day
                      </option>
                    ))}
                  </select>
                </div>

                {customers.length > 0 && (
                  <div>
                    <label className="block font-bold text-slate-500 mb-1">
                      Prefill Existing Customer (Optional)
                    </label>
                    <select
                      defaultValue=""
                      onChange={(e) => handleBookingCustomerPick(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 p-2.5 bg-slate-50"
                    >
                      <option value="">-- Enter new or select existing --</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.fullName} ({c.phone})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Customer Name *</label>
                    <input
                      type="text"
                      required
                      value={bkCustomerName}
                      onChange={(e) => setBkCustomerName(e.target.value)}
                      placeholder="Full name"
                      className="w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Phone *</label>
                    <input
                      type="text"
                      required
                      value={bkPhone}
                      onChange={(e) => setBkPhone(e.target.value)}
                      placeholder="0300 1234567"
                      className="w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Pickup Date & Time *</label>
                    <input
                      type="datetime-local"
                      required
                      value={bkPickupDt}
                      onChange={(e) => setBkPickupDt(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Return Date & Time *</label>
                    <input
                      type="datetime-local"
                      required
                      value={bkReturnDt}
                      onChange={(e) => setBkReturnDt(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Pickup Location</label>
                    <input
                      type="text"
                      value={bkPickupLoc}
                      onChange={(e) => setBkPickupLoc(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">CNIC / Passport</label>
                    <input
                      type="text"
                      value={bkCnic}
                      onChange={(e) => setBkCnic(e.target.value)}
                      placeholder="34201-XXXXXXX-X"
                      className="w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Notes</label>
                  <input
                    type="text"
                    value={bkNotes}
                    onChange={(e) => setBkNotes(e.target.value)}
                    placeholder="Driver, destination, or special notes..."
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold flex items-center gap-2"
                  >
                    {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Create Booking</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* QUICK MODAL: ADD CUSTOMER                                             */}
      {/* ===================================================================== */}
      {activeModal === "CUSTOMER" && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="shrink-0 px-6 py-4 flex items-center justify-between border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-black text-slate-900">Quick Add Customer</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
              {errorMsg && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold">
                  {errorMsg}
                </div>
              )}
              <form onSubmit={submitCustomer} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                    placeholder="e.g. Chaudhry Bilal"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone / WhatsApp *</label>
                  <input
                    type="text"
                    required
                    value={custPhone}
                    onChange={(e) => setCustPhone(e.target.value)}
                    placeholder="0300 1234567"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={custEmail}
                    onChange={(e) => setCustEmail(e.target.value)}
                    placeholder="Optional (auto-generated if blank)"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">CNIC / License #</label>
                  <input
                    type="text"
                    value={custCnic}
                    onChange={(e) => setCustCnic(e.target.value)}
                    placeholder="34201-XXXXXXX-X"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Address / City</label>
                  <input
                    type="text"
                    value={custAddress}
                    onChange={(e) => setCustAddress(e.target.value)}
                    placeholder="Gujrat, Punjab"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-black text-white font-bold flex items-center gap-2"
                  >
                    {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Save Customer</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* QUICK MODAL: RECORD PAYMENT                                           */}
      {/* ===================================================================== */}
      {activeModal === "PAYMENT" && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="shrink-0 px-6 py-4 flex items-center justify-between border-b border-slate-100">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-black text-slate-900">Quick Record Payment</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
              {errorMsg && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold">
                  {errorMsg}
                </div>
              )}
              <form onSubmit={submitPayment} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setPayDirection("INFLOW");
                      setPayType("RENTAL");
                    }}
                    className={`py-2 font-bold rounded-lg transition ${
                      payDirection === "INFLOW" ? "bg-emerald-600 text-white" : "text-slate-600"
                    }`}
                  >
                    Cash Inflow (Income)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPayDirection("OUTFLOW");
                      setPayType("MAINTENANCE_OIL");
                    }}
                    className={`py-2 font-bold rounded-lg transition ${
                      payDirection === "OUTFLOW" ? "bg-red-600 text-white" : "text-slate-600"
                    }`}
                  >
                    Cash Outflow (Expense)
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Category</label>
                    <select
                      value={payType}
                      onChange={(e) => setPayType(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 p-2.5 bg-white font-semibold"
                    >
                      {payDirection === "INFLOW" ? (
                        <>
                          <option value="RENTAL">Car Rental Payment</option>
                          <option value="PARKING_FEE">Monthly Parking Fee</option>
                          <option value="DEPOSIT">Security Deposit</option>
                          <option value="DAMAGE_CHARGE">Damage Recovery</option>
                          <option value="OTHER">Other Income</option>
                        </>
                      ) : (
                        <>
                          <option value="MAINTENANCE_OIL">Mobil Oil & Service</option>
                          <option value="REFUND">Deposit Refund</option>
                          <option value="FUEL">Fuel / Petrol</option>
                          <option value="SALARY">Salary / Allowance</option>
                          <option value="EXPENSE">Business Expense</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Method</label>
                    <select
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value as any)}
                      className="w-full rounded-xl border border-slate-200 p-2.5 bg-white font-semibold"
                    >
                      <option value="CASH">Cash</option>
                      <option value="BANK_TRANSFER">Bank Transfer</option>
                      <option value="POS">POS / Card</option>
                      <option value="CHEQUE">Cheque</option>
                    </select>
                  </div>
                </div>

                {payType === "RENTAL" && bookings.length > 0 && (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Link Booking (Optional)</label>
                    <select
                      value={payBookingId}
                      onChange={(e) => {
                        setPayBookingId(e.target.value);
                        const b = bookings.find((x) => x.id === e.target.value);
                        if (b) {
                          setPayCustomer(b.customerName);
                          setPayPlate(b.vehiclePlate);
                          const due = b.totalAmount - b.amountPaid;
                          if (due > 0) setPayAmount(String(due));
                        }
                      }}
                      className="w-full rounded-xl border border-slate-200 p-2.5 bg-white"
                    >
                      <option value="">-- Standalone Payment --</option>
                      {bookings.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.bookingReference} — {b.customerName} (Due: PKR{" "}
                          {Math.max(0, b.totalAmount - b.amountPaid).toLocaleString()})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {payType === "PARKING_FEE" && parkingRecords.length > 0 && (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Link Parking Vehicle</label>
                    <select
                      value={payParkingId}
                      onChange={(e) => {
                        setPayParkingId(e.target.value);
                        const pr = parkingRecords.find((x) => x.id === e.target.value);
                        if (pr) {
                          setPayCustomer(pr.ownerName);
                          setPayPlate(pr.vehiclePlate);
                          setPayAmount(String(pr.monthlyFee));
                        }
                      }}
                      className="w-full rounded-xl border border-slate-200 p-2.5 bg-white"
                    >
                      <option value="">-- Select Parking Vehicle --</option>
                      {parkingRecords.map((pr) => (
                        <option key={pr.id} value={pr.id}>
                          {pr.vehiclePlate} — {pr.ownerName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Amount (PKR) *</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 p-2.5 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Party / Customer</label>
                    <input
                      type="text"
                      value={payCustomer}
                      onChange={(e) => setPayCustomer(e.target.value)}
                      placeholder="Customer / Payee name"
                      className="w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Notes / Remarks</label>
                  <input
                    type="text"
                    value={payNotes}
                    onChange={(e) => setPayNotes(e.target.value)}
                    placeholder="Payment remarks..."
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-2"
                  >
                    {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Save Transaction</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* QUICK MODAL: NEW PROFORMA INVOICE                                     */}
      {/* ===================================================================== */}
      {activeModal === "INVOICE" && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="shrink-0 px-6 py-4 flex items-center justify-between border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-black text-slate-900">Quick Proforma Invoice</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
              {errorMsg && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold">
                  {errorMsg}
                </div>
              )}
              <form onSubmit={submitInvoice} className="space-y-3.5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Customer Name *</label>
                    <input
                      type="text"
                      required
                      value={invCustomerName}
                      onChange={(e) => setInvCustomerName(e.target.value)}
                      placeholder="Customer full name"
                      className="w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Phone *</label>
                    <input
                      type="text"
                      required
                      value={invPhone}
                      onChange={(e) => setInvPhone(e.target.value)}
                      placeholder="0300 1234567"
                      className="w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fleet Vehicle</label>
                  <select
                    value={invCarId}
                    onChange={(e) => handleInvCarSelect(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2.5 bg-white font-semibold"
                  >
                    {cars.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.make} {c.model} ({c.year} / {c.registrationNumber})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Start Date *</label>
                    <input
                      type="datetime-local"
                      required
                      value={invStart}
                      onChange={(e) => setInvStart(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">End Date *</label>
                    <input
                      type="datetime-local"
                      required
                      value={invEnd}
                      onChange={(e) => setInvEnd(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Rate/Day (PKR)</label>
                    <input
                      type="number"
                      required
                      value={invRate}
                      onChange={(e) => setInvRate(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 p-2.5 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Days</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={invDays}
                      onChange={(e) => setInvDays(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 p-2.5 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Advance (PKR)</label>
                    <input
                      type="number"
                      value={invAdvance}
                      onChange={(e) => setInvAdvance(e.target.value)}
                      className="w-full rounded-xl border border-emerald-300 p-2.5 font-bold text-emerald-700"
                    />
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                  <span className="font-bold text-slate-600">Estimated Total / Balance Due:</span>
                  <span className="font-black text-slate-900">
                    {formatCurrency((Number(invRate) || 0) * (Number(invDays) || 1))} /{" "}
                    <span className="text-amber-700">
                      Due{" "}
                      {formatCurrency(
                        Math.max(
                          0,
                          (Number(invRate) || 0) * (Number(invDays) || 1) - (Number(invAdvance) || 0)
                        )
                      )}
                    </span>
                  </span>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold flex items-center gap-2"
                  >
                    {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Generate Invoice</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* QUICK MODAL: REGISTER PARKING                                         */}
      {/* ===================================================================== */}
      {activeModal === "PARKING" && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="shrink-0 px-6 py-4 flex items-center justify-between border-b border-slate-100">
              <div className="flex items-center gap-2">
                <CircleParking className="w-5 h-5 text-purple-600" />
                <h3 className="text-base font-black text-slate-900">Quick Register Parking</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
              {errorMsg && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold">
                  {errorMsg}
                </div>
              )}
              <form onSubmit={submitParking} className="space-y-3.5 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Plate # *</label>
                    <input
                      type="text"
                      required
                      value={pkPlate}
                      onChange={(e) => setPkPlate(e.target.value)}
                      placeholder="GJT-24-1188"
                      className="w-full rounded-xl border border-slate-200 p-2.5 uppercase font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Vehicle Model *</label>
                    <input
                      type="text"
                      required
                      value={pkModel}
                      onChange={(e) => setPkModel(e.target.value)}
                      placeholder="Honda Civic White"
                      className="w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Owner Name *</label>
                    <input
                      type="text"
                      required
                      value={pkOwner}
                      onChange={(e) => setPkOwner(e.target.value)}
                      placeholder="Owner full name"
                      className="w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Owner Phone *</label>
                    <input
                      type="text"
                      required
                      value={pkPhone}
                      onChange={(e) => setPkPhone(e.target.value)}
                      placeholder="0300 1234567"
                      className="w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Slot / Bay</label>
                    <input
                      type="text"
                      value={pkSlot}
                      onChange={(e) => setPkSlot(e.target.value)}
                      placeholder="Bay P-04"
                      className="w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Monthly Fee (PKR) *</label>
                    <input
                      type="number"
                      required
                      min="1000"
                      value={pkFee}
                      onChange={(e) => setPkFee(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 p-2.5 font-bold"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2.5 p-3 bg-emerald-50 border border-emerald-200 rounded-xl cursor-pointer font-bold text-emerald-900">
                  <input
                    type="checkbox"
                    checked={pkCollectInit}
                    onChange={(e) => setPkCollectInit(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600"
                  />
                  <span>Collect 1st month fee now into Ledger</span>
                </label>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-2"
                  >
                    {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Register Parking</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* QUICK MODAL: SCHEDULE MAINTENANCE                                     */}
      {/* ===================================================================== */}
      {activeModal === "MAINTENANCE" && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="shrink-0 px-6 py-4 flex items-center justify-between border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Wrench className="w-5 h-5 text-amber-600" />
                <h3 className="text-base font-black text-slate-900">Quick Schedule Service</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
              {errorMsg && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold">
                  {errorMsg}
                </div>
              )}
              <form onSubmit={submitMaintenance} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Vehicle *</label>
                  <select
                    required
                    value={mtCarId}
                    onChange={(e) => setMtCarId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-2.5 bg-white font-semibold"
                  >
                    {cars.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.make} {c.model} ({c.registrationNumber})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Service Description *</label>
                  <input
                    type="text"
                    required
                    value={mtDesc}
                    onChange={(e) => setMtDesc(e.target.value)}
                    placeholder="e.g. Mobil Oil Change + Brake Pad Check"
                    className="w-full rounded-xl border border-slate-200 p-2.5"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Start Date *</label>
                    <input
                      type="datetime-local"
                      required
                      value={mtStart}
                      onChange={(e) => setMtStart(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 p-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Est. Cost (PKR)</label>
                    <input
                      type="number"
                      value={mtCost}
                      onChange={(e) => setMtCost(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 p-2.5 font-bold"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={mtStatus}
                    onChange={(e) => setMtStatus(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 p-2.5 bg-white font-semibold"
                  >
                    <option value="IN_PROGRESS">In Progress (Workshop Now)</option>
                    <option value="SCHEDULED">Scheduled (Upcoming)</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center gap-2"
                  >
                    {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Save Service</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
          </>,
          document.body
        )}
    </>
  );
}
