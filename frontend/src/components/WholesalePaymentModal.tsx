'use client';

import React, { useState } from 'react';
import {
  X,
  CreditCard,
  QrCode,
  Building2,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Clock,
  Sparkles,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { API_BASE } from '@/lib/api';

interface WholesalePaymentModalProps {
  order: any;
  onClose: () => void;
  onSuccess: (paymentInfo: any) => void;
}

export const WholesalePaymentModal: React.FC<WholesalePaymentModalProps> = ({
  order,
  onClose,
  onSuccess,
}) => {
  const [selectedMethod, setSelectedMethod] = useState<'RAZORPAY' | 'UPI' | 'NEFT' | 'CREDIT'>('RAZORPAY');
  const [isProcessing, setIsProcessing] = useState(false);
  const [customUtr, setCustomUtr] = useState('');

  if (!order) return null;

  const totalAmount = parseFloat(
    order.totalAmount || order.quantity * (order.unitPrice || 48) * 1.12
  );
  const supplierName = order.distributorName || 'J.P.Traders (Kolhapur)';
  const RAZORPAY_KEY = 'rzp_test_T3mMnBTQRryG6e';

  const handlePay = async () => {
    setIsProcessing(true);
    try {
      let mode = selectedMethod;
      let ref = `rzp_test_${Math.floor(100000000 + Math.random() * 900000000)}`;

      if (selectedMethod === 'RAZORPAY') {
        mode = 'RAZORPAY';
        // Check if window.Razorpay is loaded
        if (typeof window !== 'undefined' && (window as any).Razorpay) {
          try {
            const rzp = new (window as any).Razorpay({
              key: RAZORPAY_KEY,
              amount: Math.round(totalAmount * 100),
              currency: 'INR',
              name: supplierName,
              description: `Wholesale Consignment Settlement #${order.orderNumber}`,
              image: 'https://cdn-icons-png.flaticon.com/512/883/883360.png',
              handler: function (response: any) {
                const paymentId = response.razorpay_payment_id || ref;
                completePayment(mode, paymentId);
              },
              prefill: {
                name: 'Apollo Care Pharmacy',
                email: 'apollo.care@medlink.io',
                contact: '+919820011223',
              },
              theme: {
                color: '#004733',
              },
            });
            rzp.open();
            setIsProcessing(false);
            return;
          } catch (e) {
            // fallback to test simulation
          }
        }
      } else if (selectedMethod === 'NEFT') {
        mode = 'NEFT_RTGS' as any;
        ref = customUtr.trim() || `UTR-HDFC-${Math.floor(10000000 + Math.random() * 90000000)}`;
      } else if (selectedMethod === 'UPI') {
        mode = 'UPI' as any;
        ref = `UPI-${Math.floor(100000 + Math.random() * 900000)}`;
      } else if (selectedMethod === 'CREDIT') {
        mode = 'CREDIT_30_DAYS' as any;
        ref = `CRD-NET30-${order.orderNumber?.replace(/[^0-9]/g, '') || Math.floor(1000 + Math.random() * 9000)}`;
      }

      await completePayment(mode, ref);
    } catch (err) {
      // Graceful offline fallback
      onSuccess({
        paymentMode: selectedMethod,
        paymentReference: `PAY-${Date.now().toString().slice(-6)}`,
        totalAmount,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const completePayment = async (mode: string, ref: string) => {
    try {
      const res = await fetch(`${API_BASE}/orders/${order.id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMode: mode,
          paymentReference: ref,
          amount: totalAmount,
        }),
      });
      const data = await res.json();
      onSuccess(data.payment || { paymentMode: mode, paymentReference: ref, totalAmount });
    } catch {
      onSuccess({ paymentMode: mode, paymentReference: ref, totalAmount });
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400 block">
                Wholesale Order Settlement
              </span>
              <h3 className="text-base font-extrabold text-white">
                Pay PO #{order.orderNumber}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Order Details Brief Box */}
        <div className="p-5 space-y-4">
          <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-[11px] text-slate-400 font-bold block uppercase">
                Supplier &amp; Consignment
              </span>
              <span className="font-extrabold text-slate-900 text-xs block">{supplierName}</span>
              <span className="text-[11px] text-slate-500 font-medium">
                {order.medicineName} · {order.quantity} units (Batch: {order.batchNumber || 'BTH-1001'})
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">
                Total Payable (incl 12% GST)
              </span>
              <span className="text-lg font-black font-mono text-[#00875a]">
                ₹{totalAmount.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Payment Method Selector Tabs */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-2">
              Select B2B Settlement Method:
            </label>
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setSelectedMethod('RAZORPAY')}
                className={`py-3 px-1.5 rounded-2xl border text-center transition cursor-pointer flex flex-col items-center gap-1.5 ${
                  selectedMethod === 'RAZORPAY'
                    ? 'border-[#004733] bg-emerald-50 text-emerald-950 font-extrabold shadow-2xs ring-1 ring-[#004733]'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600 font-medium'
                }`}
              >
                <CreditCard className="w-4 h-4 text-[#00875a]" />
                <span className="text-[11px] font-bold">Razorpay</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedMethod('UPI')}
                className={`py-3 px-1.5 rounded-2xl border text-center transition cursor-pointer flex flex-col items-center gap-1.5 ${
                  selectedMethod === 'UPI'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-extrabold shadow-2xs'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600 font-medium'
                }`}
              >
                <QrCode className="w-4 h-4 text-emerald-600" />
                <span className="text-[11px] font-bold">UPI / QR</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedMethod('NEFT')}
                className={`py-3 px-1.5 rounded-2xl border text-center transition cursor-pointer flex flex-col items-center gap-1.5 ${
                  selectedMethod === 'NEFT'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-extrabold shadow-2xs'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600 font-medium'
                }`}
              >
                <Building2 className="w-4 h-4 text-blue-600" />
                <span className="text-[11px] font-bold">NEFT / RTGS</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedMethod('CREDIT')}
                className={`py-3 px-1.5 rounded-2xl border text-center transition cursor-pointer flex flex-col items-center gap-1.5 ${
                  selectedMethod === 'CREDIT'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-extrabold shadow-2xs'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600 font-medium'
                }`}
              >
                <Clock className="w-4 h-4 text-purple-600" />
                <span className="text-[11px] font-bold">Net 30 Credit</span>
              </button>
            </div>
          </div>

          {/* Tab 0: Razorpay Payment Gateway */}
          {selectedMethod === 'RAZORPAY' && (
            <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-2xl space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-emerald-200/60">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-xs text-slate-900">Razorpay Payment Gateway</span>
                  <span className="text-[9px] bg-emerald-200 text-emerald-900 font-mono font-bold px-1.5 py-0.5 rounded">
                    TEST MODE
                  </span>
                </div>
                <span className="text-[10px] font-mono font-bold text-slate-500">
                  Key: rzp_test_T3mMnBTQRryG6e
                </span>
              </div>

              <div className="p-3 bg-white border border-emerald-100 rounded-xl space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Payee Wholesaler:</span>
                  <span className="font-extrabold text-slate-900">{supplierName}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Order Settlement:</span>
                  <span className="font-mono font-bold text-slate-800">#{order.orderNumber}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Supported Rails:</span>
                  <span className="font-bold text-[#00875a]">Cards · UPI · NetBanking · Corporate Wallets</span>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                Click below to open the Razorpay secure checkout window using test credentials. Once authorized, the distributor receives instant digital settlement.
              </p>
            </div>
          )}

          {/* Tab 1: UPI & QR */}
          {selectedMethod === 'UPI' && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-3">
              <div className="w-36 h-36 mx-auto bg-white border border-slate-300 rounded-2xl p-2.5 shadow-xs flex items-center justify-center relative">
                {/* SVG Mock QR Code */}
                <svg viewBox="0 0 100 100" className="w-full h-full text-slate-900 fill-current">
                  <path d="M0,0 h30 v30 h-30 z M5,5 v20 h20 v-20 z M10,10 h10 v10 h-10 z" />
                  <path d="M70,0 h30 v30 h-30 z M75,5 v20 h20 v-20 z M80,10 h10 v10 h-10 z" />
                  <path d="M0,70 h30 v30 h-30 z M5,75 v20 h20 v-20 z M10,80 h10 v10 h-10 z" />
                  <rect x="40" y="10" width="8" height="8" />
                  <rect x="52" y="10" width="8" height="8" />
                  <rect x="40" y="24" width="20" height="6" />
                  <rect x="10" y="40" width="15" height="6" />
                  <rect x="10" y="52" width="8" height="12" />
                  <rect x="22" y="52" width="6" height="8" />
                  <rect x="40" y="40" width="20" height="20" />
                  <rect x="70" y="40" width="8" height="15" />
                  <rect x="85" y="40" width="8" height="8" />
                  <rect x="70" y="60" width="20" height="8" />
                  <rect x="70" y="75" width="8" height="15" />
                  <rect x="85" y="75" width="8" height="8" />
                  <rect x="40" y="70" width="12" height="8" />
                  <rect x="55" y="75" width="8" height="15" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="bg-emerald-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded shadow">
                    ₹{totalAmount.toFixed(0)}
                  </span>
                </div>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">Scan with any Indian UPI App</span>
                <span className="font-mono text-xs font-bold text-slate-800 bg-white px-3 py-1 rounded-lg border border-slate-200 inline-block mt-1">
                  medlink.distributor@hdfcbank
                </span>
              </div>
              <div className="flex items-center justify-center gap-3 text-[11px] text-slate-400 font-bold">
                <span>Google Pay</span> • <span>PhonePe</span> • <span>Paytm</span> • <span>BHIM</span>
              </div>
            </div>
          )}

          {/* Tab 2: NEFT / RTGS */}
          {selectedMethod === 'NEFT' && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5 text-xs">
              <div className="flex justify-between border-b border-slate-200/80 pb-1.5">
                <span className="text-slate-500">Beneficiary Name:</span>
                <span className="font-extrabold text-slate-900">{supplierName} Pvt Ltd</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/80 pb-1.5">
                <span className="text-slate-500">Bank &amp; Branch:</span>
                <span className="font-bold text-slate-900">HDFC Bank Ltd, Mumbai Corporate</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/80 pb-1.5">
                <span className="text-slate-500">Account Number:</span>
                <span className="font-mono font-bold text-slate-900">50200088912401</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/80 pb-1.5">
                <span className="text-slate-500">IFSC Code:</span>
                <span className="font-mono font-bold text-slate-900">HDFC0000128</span>
              </div>
              <div className="pt-1">
                <label className="text-[11px] font-bold text-slate-600 block mb-1">
                  Bank UTR / Transaction Reference (Optional):
                </label>
                <input
                  type="text"
                  placeholder="e.g. UTR-HDFC-9912048"
                  value={customUtr}
                  onChange={(e) => setCustomUtr(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>
          )}

          {/* Tab 3: B2B Credit 30 Days */}
          {selectedMethod === 'CREDIT' && (
            <div className="p-4 bg-purple-50/60 border border-purple-200 rounded-2xl space-y-2 text-xs">
              <div className="flex items-center gap-2 text-purple-900 font-extrabold text-sm">
                <ShieldCheck className="w-4 h-4 text-purple-600" />
                <span>Pre-Approved Chemist Credit Line</span>
              </div>
              <p className="text-slate-600 text-[11px] leading-relaxed">
                Your pharmacy holds an active <strong>₹1,50,000 credit limit</strong> backed by Drug License <strong>DL-2024-MH-APO8821</strong>.
              </p>
              <div className="pt-2 border-t border-purple-100 flex justify-between font-mono text-[11px]">
                <span className="text-slate-500">Credit Term:</span>
                <span className="font-bold text-purple-950">Net 30 Days (0% Interest)</span>
              </div>
              <div className="flex justify-between font-mono text-[11px]">
                <span className="text-slate-500">Repayment Due Date:</span>
                <span className="font-bold text-purple-950">
                  {new Date(Date.now() + 30 * 86400000).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
          )}

          {/* Action Submit Button */}
          <button
            type="button"
            disabled={isProcessing}
            onClick={handlePay}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-2xl transition shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isProcessing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Authorizing Settlement...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  Confirm &amp; Transmit Payment (₹{totalAmount.toFixed(2)})
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

