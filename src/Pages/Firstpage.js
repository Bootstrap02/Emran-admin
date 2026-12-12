// pages/Firstpage.js — Admin home: quick-access cards for every admin area.
// The links below are the SAME ones the header dropdowns already offer; this page just makes them easy to find.
import React, { useEffect } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import Header from '../Components/Header';
import Footer from '../Components/Footer';
import {
  FiUsers, FiCheckCircle, FiAlertCircle, FiDollarSign, FiBell, FiArrowRight,
} from 'react-icons/fi';

// Same logic the header uses to find the logged-in admin's id (some links need it in the URL).
const readAdmin = () => {
  try {
    const a = JSON.parse(localStorage.getItem('adminData') || '{}') || {};
    return { ...a, _id: a._id || a.id };
  } catch (e) {
    return {};
  }
};

const AdminHome = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const admin = JSON.parse(localStorage.getItem("adminData"));
    const adminToken = JSON.parse(localStorage.getItem("adminToken"));
    if (!admin && !adminToken) {
      navigate('/');
      return;
    }
  }, [navigate]);

  const admin = readAdmin();
  const firstName = admin.fullname ? String(admin.fullname).split(' ')[0] : '';

  const sections = [
    {
      title: 'User Management',
      icon: FiUsers,
      desc: 'Search members, manage dues, edit profiles and review activity.',
      links: [
        ['All Users', '/users'],
        ['Find a User', '/finduser'],
        ['Dues Status', '/sortdues'],
        ['Admin Activity Logs', '/admin-activity'],
        ['Data Query', '/data-query'],
        ['Birthdays', '/birthdays'],
      ],
    },
    {
      title: 'Approvals',
      icon: FiCheckCircle,
      desc: 'Review new membership sign-up requests.',
      links: [['Pending Signups', '/pending']],
    },
    {
      title: 'Dues Payment',
      icon: FiAlertCircle,
      desc: 'Check receipts and confirm members’ dues payments.',
      links: [['Confirm Payment', '/confirmpayment']],
    },
    {
      title: 'Finances',
      icon: FiDollarSign,
      desc: 'Fund requests, payment records and milestone birthdays.',
      links: [
        ['Request Funds', '/requestfunds'],
        ['Milestone Birthdays', '/milestonesbirthdays'],
        ['Payment Log', '/paymentlog'],
      ],
    },
    {
      title: 'Information Management',
      icon: FiBell,
      desc: 'Notifications, alerts, news, events and elections.',
      links: [
        ['Create Notification', `/notifications/${admin._id}`],
        ['View Notifications', '/allnotifications'],
        ['Create Alert', `/alerts/${admin._id}`],
        ['View Alerts', '/allalerts'],
        ['Create News/Event', `/newsevents/${admin._id}`],
        ['View News/Events', '/allnewsevents'],
        ['Create Election', `/elections/create/${admin._id}`],
        ['Manage Elections', '/elections/manage'],
      ],
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <Header />

      {/* Welcome */}
      <section className="bg-gradient-to-br from-navy-dark via-navy to-navy-light text-white">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-red-300">Control Center</span>
          <h1 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">
            {firstName ? `Welcome back, ${firstName}` : 'EMRAN Admin Dashboard'}
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-slate-200">
            Manage members, approvals, dues, finances, notifications, news and elections from one place.
          </p>
        </div>
      </section>

      {/* Quick access */}
      <section className="mx-auto w-full max-w-7xl flex-1 px-5 py-10 sm:px-8 sm:py-14">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {sections.map(({ title, icon: Icon, desc, links }) => (
            <div key={title} className="card-hover flex flex-col p-7">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-navy-50 text-2xl text-navy ring-1 ring-navy-100">
                <Icon />
              </div>
              <h2 className="text-xl font-bold text-navy">{title}</h2>
              <p className="mb-5 mt-1.5 text-sm leading-relaxed text-slate-600">{desc}</p>
              <ul className="divide-y divide-slate-100 border-t border-slate-100">
                {links.map(([label, path]) => (
                  <li key={label}>
                    <NavLink
                      to={path}
                      className="group flex items-center justify-between py-2.5 text-[15px] font-medium text-slate-700 transition hover:text-brand"
                    >
                      {label}
                      <FiArrowRight className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-brand" />
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AdminHome;
