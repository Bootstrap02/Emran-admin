

// src/pages/ConfirmedPayments.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiCheckCircle, FiXCircle, FiMessageSquare, FiFileText, FiExternalLink, FiX } from 'react-icons/fi';
import axios from "axios";
import useDataRefresh from '../Hooks/useDataRefresh';
import { AUTHORIZED_ACCOUNT_DUES_ADMIN_IDS } from './User';
import { notify } from '../Utils/notify';


const API = 'https://emran-backend.onrender.com/mobilcreateadmin';

// A pending request can carry a receipt (image or PDF on Cloudinary), a 6-digit code, or both.
// Older requests only have the code, so every field is optional.
const isPdfReceipt = (p) => p.receiptKind === 'pdf' || /\.pdf($|\?)/i.test(p.receiptUrl || '');
// Small Cloudinary thumbnail for images in the table; the full-size image opens in the viewer.
const thumbUrl = (url) => (url ? url.replace('/upload/', '/upload/w_160,h_160,c_fill,q_auto/') : url);

export const ConfirmedPayments = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewing, setViewing] = useState(null);   // the payment whose receipt is open in the viewer
  const navigate = useNavigate();

  // const approveCurrentPayment = 'https://emran-backend.onrender.com/mobilcreateadmin/approvepayment';
  // const approveNextPayment = 'https://emran-backend.onrender.com/mobilcreateadmin/approvenextpayment';

  // Auth check
  useEffect(() => {
    const adminData = JSON.parse(localStorage.getItem("adminData"));
    const adminToken = JSON.parse(localStorage.getItem("adminToken"));
    if (!adminData || !adminToken) {
      navigate('/');
    }
  }, [navigate]);

  // Fetch confirmed payments from super admin (cache) — re-read after every header refresh
  const loadConfirmed = () => {
    try {
      const superAdmin = JSON.parse(localStorage.getItem('admin')) || { paymentApprovals: [] };
      setPayments(superAdmin.paymentApprovals || []);
      setLoading(false);
    } catch (err) {
      setError('Failed to load confirmed payments');
      setLoading(false);
      console.error(err);
    }
  };

  useEffect(() => { loadConfirmed(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useDataRefresh(loadConfirmed);

  // Only the Super Admin, Treasurer and President may confirm / reject payments (the server enforces this too)
  const currentAdmin = (() => { try { return JSON.parse(localStorage.getItem('adminData')) || {}; } catch (e) { return {}; } })();
  const canConfirmPayments = AUTHORIZED_ACCOUNT_DUES_ADMIN_IDS.includes(String(currentAdmin._id || currentAdmin.id || ''));

  // Keep the cached request list in step with the server after a request is removed
  const dropFromCache = (userId) => {
    try {
      const cached = JSON.parse(localStorage.getItem('admin') || 'null');
      if (cached && Array.isArray(cached.paymentApprovals)) {
        cached.paymentApprovals = cached.paymentApprovals.filter(p => String(p.userId) !== String(userId));
        localStorage.setItem('admin', JSON.stringify(cached));
      }
    } catch (e) { /* best-effort */ }
  };

  // Handle payment confirmation
  const handleConfirm = async (payment) => {
    if (!window.confirm(`Confirm payment for ${payment.fullname}?`)) return;
    try {
      // payment.year === true means this is a renewal (next year dues)
      // payment.year === false/undefined means this is first-time membership payment (current year)
      const url = payment.year ? `${API}/approvenextpayment` : `${API}/approvepayment`;
      const response = await axios.put(url, { userId: payment.userId });
      notify(response.data.message || `Payment confirmed for ${payment.fullname}`);
      if (response.data.requestRemoved) {
        // Payment was already recorded (manual update) — the server deleted the request, so drop the row
        setPayments(prev => prev.filter(p => p.userId !== payment.userId));
        dropFromCache(payment.userId);
      } else {
        setPayments(prev => prev.map(p =>
          p.userId === payment.userId ? { ...p, status: 'Confirmed' } : p
        ));
        dropFromCache(payment.userId);
      }
    } catch (err) {
      const errRes = err.response;
      console.error('Confirm error:', errRes?.data || err.message);
      if (errRes?.status === 400) {
        notify(errRes.data?.message || `Payment for ${payment.fullname} was rejected or already recorded.`);
        setPayments(prev => prev.map(p =>
          p.userId === payment.userId ? { ...p, status: 'Already Recorded' } : p
        ));
      } else {
        notify(errRes?.data?.message || 'Failed to confirm payment');
      }
    }
  };

  
  // Handle payment rejection
  const handleReject = async (payment) => {
    if (!window.confirm(`Reject payment for ${payment.fullname}?`)) return;

    try {
      const response = await axios.put(
        'https://emran-backend.onrender.com/mobilcreateadmin/disapprovepayment',
        { userId: payment.userId }
      );

      notify(response.data.message || `Payment rejected for ${payment.fullname}`);

      // Remove from UI + cache
      setPayments(prev => prev.filter(p => p.userId !== payment.userId));
      dropFromCache(payment.userId);
    } catch (err) {
      console.error('Reject error:', err.response?.data || err.message);
      notify(err.response?.data?.message || 'Failed to reject payment');
    }
  };
  
  const resendWelcomeEmail = async (payment) => {
    try {
      // This sends the welcome instructions email (after signup approval)
      const response = await axios.post(`${API}/resendwelcomeemail`, { id: payment.userId || payment._id });
      notify(response.data.message || 'welcome email resent successfully!');
    } catch (err) {
      console.error('Resend welcome email error:', err.response?.data || err.message);
      notify(err.response?.data?.message || 'Failed to resend welcome email');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-2xl text-navy animate-pulse">Loading confirmed payments...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-2xl text-red-600">{error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-extrabold text-navy mb-4">
            Confirmed Payments
          </h1>
          <p className="text-xl text-gray-600">
            View and manage verified dues and subscription payments
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gradient-to-r from-navy to-navy-light text-white">
                <tr>
                  <th className="px-6 py-5 text-left text-lg font-semibold">Full Name</th>
                  <th className="px-6 py-5 text-left text-lg font-semibold">Email</th>
                  <th className="px-6 py-5 text-left text-lg font-semibold">Phone</th>
                  <th className="px-6 py-5 text-left text-lg font-semibold">Payment Proof</th>
                  <th className="px-6 py-5 text-left text-lg font-semibold">Request Time</th>
                  <th className="px-6 py-5 text-center text-lg font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-16 text-center text-gray-500 text-xl">
                      No confirmed payments yet
                    </td>
                  </tr>
                ) : (
                  payments.map(payment => (
                    <tr key={payment.userId} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-6 whitespace-nowrap font-medium text-gray-900">{payment.fullname}</td>
                      <td className="px-6 py-6 whitespace-nowrap text-gray-600">{payment.email}</td>
                      <td className="px-6 py-6 whitespace-nowrap text-gray-600">{payment.phone}</td>
                      <td className="px-6 py-6 text-gray-700 font-medium">
                        <div className="flex items-center gap-4">
                          {payment.receiptUrl && (isPdfReceipt(payment) ? (
                            <a
                              href={payment.receiptUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex flex-col items-center justify-center w-20 h-20 rounded-lg border border-gray-200 bg-gray-50 text-navy hover:bg-gray-100 transition"
                              title="Open PDF receipt"
                            >
                              <FiFileText className="text-3xl" />
                              <span className="text-xs font-semibold mt-1">View PDF</span>
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setViewing(payment)}
                              className="w-20 h-20 rounded-lg overflow-hidden border border-gray-200 hover:ring-2 hover:ring-brand transition"
                              title="View receipt"
                            >
                              <img src={thumbUrl(payment.receiptUrl)} alt={`Receipt from ${payment.fullname}`} className="w-full h-full object-cover" loading="lazy" />
                            </button>
                          ))}
                          {payment.paymentToken && (
                            <div className="whitespace-nowrap">
                              <span className="block text-xs uppercase tracking-wide text-gray-400">Code</span>
                              <span className="font-mono text-lg">{payment.paymentToken}</span>
                            </div>
                          )}
                          {!payment.receiptUrl && !payment.paymentToken && <span className="text-gray-400">—</span>}
                        </div>
                      </td>
                      <td className="px-6 py-6 whitespace-nowrap text-gray-600">
                        {new Date(payment.requestedAt).toLocaleString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                      <td className="px-6 py-6 whitespace-nowrap text-center">
                        <div className="flex justify-center gap-6">
                          {canConfirmPayments ? (
                            <>
                              <button
                                onClick={() => handleConfirm(payment)}
                                className="text-green-600 hover:text-green-800 transition transform hover:scale-125 p-2 rounded-full hover:bg-green-50"
                                title="Confirm Payment"
                              >
                                <FiCheckCircle className="text-3xl" />
                              </button>

                              <button
                                onClick={() => handleReject(payment)}
                                className="text-red-600 hover:text-red-800 transition transform hover:scale-125 p-2 rounded-full hover:bg-red-50"
                                title="Reject Payment"
                              >
                                <FiXCircle className="text-3xl" />
                              </button>
                            </>
                          ) : (
                            <span className="self-center text-xs font-semibold text-gray-400" title="Only the Super Admin, Treasurer and President can confirm payments">
                              Restricted
                            </span>
                          )}
                              <button 
                              onClick={() => resendWelcomeEmail(payment)}
                            className="text-blue-600 hover:text-blue-800 transition transform hover:scale-125 p-2 rounded-full hover:bg-blue-50" title="Send Message">
                            <FiMessageSquare className="text-3xl" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Receipt viewer: see the full receipt, then confirm or reject right here */}
      {viewing && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setViewing(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4 p-5 border-b border-gray-200">
              <div>
                <h2 className="text-xl font-bold text-navy">{viewing.fullname}</h2>
                <p className="text-sm text-gray-500">
                  {viewing.email} &middot; {viewing.phone}
                  {viewing.paymentToken ? <> &middot; Code <span className="font-mono">{viewing.paymentToken}</span></> : null}
                </p>
              </div>
              <button type="button" onClick={() => setViewing(null)} className="p-2 rounded-full hover:bg-gray-100" aria-label="Close">
                <FiX className="text-2xl" />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-gray-100 p-3">
              <img src={viewing.receiptUrl} alt={`Receipt from ${viewing.fullname}`} className="mx-auto max-w-full h-auto rounded" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 p-5 border-t border-gray-200">
              <a href={viewing.receiptUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-navy font-semibold hover:underline">
                <FiExternalLink /> Open full size
              </a>
              {canConfirmPayments ? (
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={async () => { const p = viewing; setViewing(null); await handleReject(p); }}
                    className="px-6 py-3 rounded-xl bg-red-600 text-white font-bold hover:bg-red-700 transition inline-flex items-center gap-2"
                  >
                    <FiXCircle /> Reject
                  </button>
                  <button
                    type="button"
                    onClick={async () => { const p = viewing; setViewing(null); await handleConfirm(p); }}
                    className="px-6 py-3 rounded-xl bg-green-600 text-white font-bold hover:bg-green-700 transition inline-flex items-center gap-2"
                  >
                    <FiCheckCircle /> Confirm
                  </button>
                </div>
              ) : (
                <span className="text-xs font-semibold text-gray-400">Only the Super Admin, Treasurer and President can confirm payments</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const AllPayments = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null); 
  const navigate = useNavigate();


   useEffect(() => {
    const admin= JSON.parse(localStorage.getItem("adminData"))
    const adminToken= JSON.parse(localStorage.getItem("adminToken"))
    if (!admin && !adminToken) {
      navigate('/');
      return;
    }
  }, [navigate]);
  // Payment records live on the super-admin record cached under 'admin'
  const loadAllPayments = () => {
    try {
      const cached = JSON.parse(localStorage.getItem('admin')) || JSON.parse(localStorage.getItem('adminData')) || {};
      setPayments(cached.paymentApprovals || []);
      setLoading(false);
    } catch (err) {
      setError('Failed to load payment records');
      setLoading(false);
      console.error(err);
    }
  };

  useEffect(() => { loadAllPayments(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useDataRefresh(loadAllPayments);

  // Action handlers (replace with real API calls later)
  const handleConfirm = async (paymentId) => {
    if (!window.confirm('Confirm this payment?')) return;
    try {
      // await axios.put(`/api/admin/payments/${paymentId}/confirm`);
      notify(`Payment ${paymentId} confirmed`);
      setPayments(prev =>
        prev.map(p => p._id === paymentId ? { ...p, status: 'Confirmed' } : p)
      );
    } catch (err) {
      notify('Failed to confirm payment');
    }
  };

  const handleReject = async (paymentId) => {
    if (!window.confirm('Reject this payment?')) return;
    try {
      // await axios.put(`/api/admin/payments/${paymentId}/reject`);
      notify(`Payment ${paymentId} rejected`);
      setPayments(prev =>
        prev.map(p => p._id === paymentId ? { ...p, status: 'Rejected' } : p)
      );
    } catch (err) {
      notify('Failed to reject payment');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-2xl text-navy animate-pulse">Loading payment records...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-2xl text-red-600">{error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-extrabold text-navy mb-4">
            All Processed Payments
          </h1>
          <p className="text-xl text-gray-600">
            View and manage all confirmed dues and subscription payments
          </p>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gradient-to-r from-navy to-navy-light text-white">
                <tr>
                  <th className="px-6 py-5 text-left text-lg font-semibold">Name</th>
                  <th className="px-6 py-5 text-left text-lg font-semibold">Email</th>
                  <th className="px-6 py-5 text-left text-lg font-semibold">Phone</th>
                  <th className="px-6 py-5 text-left text-lg font-semibold">Type</th>
                  <th className="px-6 py-5 text-left text-lg font-semibold">Receipt Code</th>
                  <th className="px-6 py-5 text-left text-lg font-semibold">Amount (₦)</th>
                  <th className="px-6 py-5 text-left text-lg font-semibold">Paid On</th>
                  <th className="px-6 py-5 text-center text-lg font-semibold">Status</th>
                  <th className="px-6 py-5 text-center text-lg font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="px-6 py-16 text-center text-gray-500 text-xl">
                      No payment records found
                    </td>
                  </tr>
                ) : (
                  payments.map(payment => (
                    <tr key={payment._id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-6 whitespace-nowrap font-medium text-gray-900">
                        {payment.fullname}
                      </td>
                      <td className="px-6 py-6 whitespace-nowrap text-gray-600">
                        {payment.email}
                      </td>
                      <td className="px-6 py-6 whitespace-nowrap text-gray-600">
                        {payment.phone}
                      </td>
                      <td className="px-6 py-6 whitespace-nowrap">
                        <span className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${
                          payment.paymentType === 'Subscription' 
                            ? 'bg-purple-100 text-purple-800' 
                            : 'bg-blue-100 text-blue-800'
                        }`}>
                          {payment.paymentType}
                        </span>
                      </td>
                      <td className="px-6 py-6 whitespace-nowrap font-mono text-gray-700">
                        {payment.receiptCode}
                      </td>
                      <td className="px-6 py-6 whitespace-nowrap font-bold text-gray-900">
                        ₦{payment.amount.toLocaleString()}
                      </td>
                      <td className="px-6 py-6 whitespace-nowrap text-gray-600">
                        {new Date(payment.paidDate).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                      <td className="px-6 py-6 whitespace-nowrap text-center">
                        <span className={`inline-flex px-4 py-2 rounded-full text-sm font-bold ${
                          payment.status === 'Confirmed' ? 'bg-green-100 text-green-800' :
                          payment.status === 'Refunded' ? 'bg-orange-100 text-orange-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {payment.status}
                        </span>
                      </td>
                      <td className="px-6 py-6 whitespace-nowrap text-center">
                        <div className="flex justify-center gap-6">
                          <button
                            onClick={() => handleConfirm(payment._id)}
                            className="text-green-600 hover:text-green-800 transition transform hover:scale-125 p-2 rounded-full hover:bg-green-50"
                            title="Confirm / Verify"
                          >
                            <FiCheckCircle className="text-3xl" />
                          </button>

                          <button
                            onClick={() => handleReject(payment._id)}
                            className="text-red-600 hover:text-red-800 transition transform hover:scale-125 p-2 rounded-full hover:bg-red-50"
                            title="Reject / Flag Issue"
                          >
                            <FiXCircle className="text-3xl" />
                          </button>

                          {/* <button
                            onClick={() => handleRefund(payment._id)}
                            className="text-blue-600 hover:text-blue-800 transition transform hover:scale-125 p-2 rounded-full hover:bg-blue-50"
                            title="Process Refund"
                          >
                            <FiRefreshCw className="text-3xl" />
                          </button> */}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
